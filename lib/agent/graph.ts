import { StateGraph, START, END } from "@langchain/langgraph";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import * as fs from "fs";
import * as path from "path";

// Manually load .env.local to override process.env variables (since system env takes precedence)
try {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath)) {
    const envContent = fs.readFileSync(envLocalPath, "utf-8");
    for (const line of envContent.split(/\r?\n/)) {
      const trimmedLine = line.trim();
      if (trimmedLine && !trimmedLine.startsWith("#")) {
        const [key, ...valParts] = trimmedLine.split("=");
        if (key) {
          const val = valParts.join("=").trim();
          process.env[key.trim()] = val;
        }
      }
    }
  }
  if (process.env.GEMINI_API_KEY) {
    process.env.GOOGLE_API_KEY = process.env.GEMINI_API_KEY;
  }
} catch (error) {
  console.error("Failed to load env variables from .env.local manually:", error);
}
import {
  AgentStateAnnotation,
  CompanyTickerSchema,
  AnalysisSchema,
  DecisionSchema
} from "./state";
import { tavilySearch } from "./tools";
import {
  RESOLVE_TICKER_PROMPT,
  ANALYZE_COMPANY_PROMPT,
  DECIDE_INVESTMENT_PROMPT
} from "./prompts";

/**
 * Node 1: resolveCompany
 * Reads: state.companyName
 * Writes: state.tickerSymbol
 * Why: Standardizes the company input and attempts to resolve a stock ticker for public markets.
 */
async function resolveCompany(state: typeof AgentStateAnnotation.State) {
  const companyName = state.companyName?.trim() || "";
  if (!companyName) {
    return { tickerSymbol: null };
  }

  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    temperature: 0,
  });

  const structuredModel = model.withStructuredOutput(CompanyTickerSchema);
  const prompt = RESOLVE_TICKER_PROMPT.replace("{companyName}", companyName);

  try {
    const result = await structuredModel.invoke(prompt);
    return { tickerSymbol: result?.tickerSymbol || null };
  } catch (error) {
    console.error("resolveCompany node failed:", error);
    return { tickerSymbol: null };
  }
}

/**
 * Node 2: gatherResearch
 * Reads: state.companyName, state.tickerSymbol
 * Writes: state.rawResearch
 * Why: Collects general news and financial performance search results in parallel to provide data for the analysis step.
 */
async function gatherResearch(state: typeof AgentStateAnnotation.State) {
  const name = state.companyName;
  const ticker = state.tickerSymbol ? ` (${state.tickerSymbol})` : "";
  const companyQuery = `${name}${ticker}`;

  const queryA = `"${companyQuery}" company overview business model recent news`;
  const queryB = `"${companyQuery}" financial performance revenue profit 2025 2026`;

  // Fetch from Tavily in parallel
  const [newsResults, financialResults] = await Promise.all([
    tavilySearch(queryA),
    tavilySearch(queryB)
  ]);

  const newsSnippets = newsResults.map(r => `${r.title}: ${r.snippet}`);
  const financialSnippets = financialResults.map(r => `${r.title}: ${r.snippet}`);
  
  // Extract and de-duplicate unique URLs
  const allUrls = [...newsResults.map(r => r.url), ...financialResults.map(r => r.url)];
  const sources = Array.from(new Set(allUrls)).filter(url => url !== "");

  return {
    rawResearch: {
      newsSnippets,
      financialSnippets,
      sources
    }
  };
}

/**
 * Node 3: analyze
 * Reads: state.companyName, state.rawResearch
 * Writes: state.analysis
 * Why: Uses an LLM to synthesize and structure raw search results into an analytical summary.
 */
async function analyze(state: typeof AgentStateAnnotation.State) {
  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    temperature: 0,
  });

  const structuredModel = model.withStructuredOutput(AnalysisSchema);
  
  const newsText = state.rawResearch?.newsSnippets?.length 
    ? state.rawResearch.newsSnippets.join("\n\n") 
    : "No general news/overview results found.";
  
  const financialText = state.rawResearch?.financialSnippets?.length 
    ? state.rawResearch.financialSnippets.join("\n\n")
    : "No financial results found.";

  const prompt = ANALYZE_COMPANY_PROMPT
    .replace("{companyName}", state.companyName)
    .replace("{newsSnippets}", newsText)
    .replace("{financialSnippets}", financialText);

  try {
    const analysis = await structuredModel.invoke(prompt);
    return { analysis };
  } catch (error) {
    console.error("analyze node failed, returning fallback:", error);
    return {
      analysis: {
        businessSummary: `Fallback summary for ${state.companyName}. Analysis failed due to LLM error.`,
        financialHealth: "Unknown. Analysis failed.",
        growthSignals: ["Analysis process failed"],
        risks: ["Analysis process failed"],
        competitivePosition: "Unknown."
      }
    };
  }
}

/**
 * Node 4: decide
 * Reads: state.companyName, state.analysis
 * Writes: state.decision
 * Why: Evaluates the synthesized analysis to issue a final Invest/Pass verdict with confidence and reasons.
 */
async function decide(state: typeof AgentStateAnnotation.State) {
  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    temperature: 0.1,
  });

  const structuredModel = model.withStructuredOutput(DecisionSchema);

  const prompt = DECIDE_INVESTMENT_PROMPT
    .replace("{companyName}", state.companyName)
    .replace("{businessSummary}", state.analysis?.businessSummary || "Unknown")
    .replace("{financialHealth}", state.analysis?.financialHealth || "Unknown")
    .replace("{growthSignals}", (state.analysis?.growthSignals || []).map(s => `- ${s}`).join("\n"))
    .replace("{risks}", (state.analysis?.risks || []).map(r => `- ${r}`).join("\n"))
    .replace("{competitivePosition}", state.analysis?.competitivePosition || "Unknown");

  try {
    const decision = await structuredModel.invoke(prompt);
    return { decision };
  } catch (error) {
    console.error("decide node failed, returning fallback:", error);
    return {
      decision: {
        verdict: "Pass" as const,
        confidence: 0,
        reasoning: ["Investment process encountered an error during decision phase."],
        keyRisks: ["System/LLM execution failure."]
      }
    };
  }
}

// Instantiate the linear state graph
const workflow = new StateGraph(AgentStateAnnotation)
  .addNode("resolveCompany", resolveCompany)
  .addNode("gatherResearch", gatherResearch)
  .addNode("analyze", analyze)
  .addNode("decide", decide)
  .addEdge(START, "resolveCompany")
  .addEdge("resolveCompany", "gatherResearch")
  .addEdge("gatherResearch", "analyze")
  .addEdge("analyze", "decide")
  .addEdge("decide", END);

// Compile and export the graph
export const graph = workflow.compile();
