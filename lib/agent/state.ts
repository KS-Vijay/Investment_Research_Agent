import { Annotation } from "@langchain/langgraph";
import { z } from "zod";

/**
 * Interface representing the state of the investment research agent.
 */
export interface AgentState {
  companyName: string;
  tickerSymbol: string | null;
  rawResearch: {
    newsSnippets: string[];
    financialSnippets: string[];
    sources: string[];
  };
  analysis: {
    businessSummary: string;
    financialHealth: string;
    growthSignals: string[];
    risks: string[];
    competitivePosition: string;
  };
  decision: {
    verdict: "Invest" | "Pass";
    confidence: number; // 0-100
    reasoning: string[];
    keyRisks: string[];
  };
}

/**
 * Annotation definition for the LangGraph state.
 * Defines the channels and their types.
 */
export const AgentStateAnnotation = Annotation.Root({
  companyName: Annotation<string>(),
  tickerSymbol: Annotation<string | null>(),
  rawResearch: Annotation<{
    newsSnippets: string[];
    financialSnippets: string[];
    sources: string[];
  }>(),
  analysis: Annotation<{
    businessSummary: string;
    financialHealth: string;
    growthSignals: string[];
    risks: string[];
    competitivePosition: string;
  }>(),
  decision: Annotation<{
    verdict: "Invest" | "Pass";
    confidence: number;
    reasoning: string[];
    keyRisks: string[];
  }>()
});

/**
 * Zod schema for Node 1 (resolveCompany) structured output.
 */
export const CompanyTickerSchema = z.object({
  tickerSymbol: z.string().nullable().describe("The stock ticker symbol of the company, or null if it cannot be resolved or is not publicly traded.")
});

/**
 * Zod schema for Node 3 (analyze) structured output.
 */
export const AnalysisSchema = z.object({
  businessSummary: z.string().describe("A summary of the company's business model and operations."),
  financialHealth: z.string().describe("An evaluation of the company's financial health, revenue, and profitability."),
  growthSignals: z.array(z.string()).describe("Key positive signals or growth drivers (3-5 items)."),
  risks: z.array(z.string()).describe("Key risks, headwinds, or concerns (3-5 items)."),
  competitivePosition: z.string().describe("Assessment of the company's competitive advantage or moat.")
});

/**
 * Zod schema for Node 4 (decide) structured output.
 */
export const DecisionSchema = z.object({
  verdict: z.enum(["Invest", "Pass"]).describe("The final investment recommendation: 'Invest' or 'Pass'."),
  confidence: z.number().min(0).max(100).describe("Confidence score from 0 to 100 based on research and financials."),
  reasoning: z.array(z.string()).describe("Bulleted list of 3-5 key reasons supporting the decision."),
  keyRisks: z.array(z.string()).describe("Bulleted list of 2-4 primary risks associated with the decision.")
});
