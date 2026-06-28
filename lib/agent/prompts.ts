/**
 * Prompt templates for the investment research agent.
 */

export const RESOLVE_TICKER_PROMPT = `You are a financial assistant whose sole task is to resolve the given company name to its public stock ticker symbol.
Use the most recognized stock exchange (e.g., NYSE, NASDAQ) if multiple exist.
If the company is private, not publicly traded, or you are not confident about the ticker, return null.

Company Name to resolve: {companyName}
`;

export const ANALYZE_COMPANY_PROMPT = `You are an expert financial analyst. Analyze the provided search results for the company "{companyName}" and extract structured insights.

Company Name: {companyName}

Search Results - General Overview & News:
{newsSnippets}

Search Results - Financials & Performance:
{financialSnippets}

Instructions:
1. Provide a concise business summary outlining the business model and what the company does.
2. Provide an objective assessment of the company's financial health, mentioning revenue, profit/losses, and recent performance metrics if available in the snippets.
3. List 3 to 5 growth signals or positive drivers.
4. List 3 to 5 risks, headwinds, or warning signs.
5. Provide a summary of the company's competitive position (moat, market share, competitors).
`;

export const DECIDE_INVESTMENT_PROMPT = `You are a principal investment officer making a high-level recommendation (Invest or Pass) on a company based on an analyst's report.

Company Name: {companyName}

Analyst's Analysis Report:
- Business Summary: {businessSummary}
- Financial Health: {financialHealth}
- Growth Signals:
{growthSignals}
- Identified Risks:
{risks}
- Competitive Position: {competitivePosition}

Instructions:
1. Output a verdict: 'Invest' (favorable outlook) or 'Pass' (unfavorable outlook/excessive risks).
2. Assign a confidence score from 0 to 100 based on the quality of data and strength of signals.
3. Provide 3 to 5 bullet points of reasoning justifying your verdict.
4. Highlight 2 to 4 key risks that must be monitored.
`;
