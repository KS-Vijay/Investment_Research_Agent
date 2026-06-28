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

import { graph } from "./lib/agent/graph";

const companies = ["Tesla", "Nvidia", "Stripe", "Apple", "Substack"];

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log("Starting test runs for companies...");
  for (let i = 0; i < companies.length; i++) {
    const company = companies[i];
    console.log(`\n========================================`);
    console.log(`Running research agent for: ${company}`);
    console.log(`========================================`);
    try {
      const start = Date.now();
      const result = await graph.invoke({ companyName: company });
      const duration = ((Date.now() - start) / 1000).toFixed(2);
      console.log(`Completed in ${duration}s`);
      
      const formattedResult = {
        companyName: result.companyName || company,
        tickerSymbol: result.tickerSymbol,
        decision: result.decision?.verdict,
        confidence: result.decision?.confidence,
        reasoning: result.decision?.reasoning,
        risks: result.decision?.keyRisks,
        businessSummary: result.analysis?.businessSummary,
        sources: result.rawResearch?.sources || [],
      };
      
      console.log("Result:");
      console.log(JSON.stringify(formattedResult, null, 2));
      
      // Save output file
      const filename = `run_${company.toLowerCase()}.json`;
      fs.writeFileSync(path.join(process.cwd(), filename), JSON.stringify(formattedResult, null, 2));
      console.log(`Saved output to ${filename}`);
    } catch (error) {
      console.error(`Failed to run research for ${company}:`, error);
    }

    // Wait 35s between companies to avoid Gemini free-tier per-minute rate limits
    if (i < companies.length - 1) {
      console.log(`\n⏳ Waiting 35 seconds before next company to respect rate limits...`);
      await sleep(35000);
    }
  }
  console.log("\n✅ All test runs completed!");
}

run();
