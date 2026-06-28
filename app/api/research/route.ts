import { NextRequest, NextResponse } from "next/server";
import { graph } from "@/lib/agent/graph";

/**
 * POST /api/research
 * Accepts { companyName: string } and runs the LangGraph research agent.
 */
export async function POST(req: NextRequest) {
  try {
    // Safely parse JSON body
    const body = await req.json().catch(() => ({}));
    const { companyName } = body;

    // Validate body
    if (!companyName || typeof companyName !== "string" || !companyName.trim()) {
      return NextResponse.json(
        { error: "Company name is required and must be a valid non-empty string." },
        { status: 400 }
      );
    }

    const trimmedName = companyName.trim();

    // Run the research agent graph
    const result = await graph.invoke({
      companyName: trimmedName,
    });

    // Check if graph executed successfully and produced the required sections
    if (!result || !result.decision || !result.analysis) {
      throw new Error("Agent graph completed execution but missing required decision or analysis data.");
    }

    // Return the response mapping exact fields to the API contract
    return NextResponse.json({
      companyName: result.companyName || trimmedName,
      tickerSymbol: result.tickerSymbol,
      decision: result.decision.verdict,
      confidence: result.decision.confidence,
      reasoning: result.decision.reasoning,
      risks: result.decision.keyRisks,
      businessSummary: result.analysis.businessSummary,
      sources: result.rawResearch?.sources || [],
    });
  } catch (error) {
    console.error("API Error in /api/research route:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while analyzing the company. Please try again." },
      { status: 500 }
    );
  }
}
