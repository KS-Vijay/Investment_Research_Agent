# AI Investment Research Agent

## Live Link - [DueDiligenceAI](https://duediligenceagent.vercel.app)

## 1. Overview

A web application where a user types a company name, clicks **Research**, and an AI agent investigates that company and returns an **Invest / Pass** recommendation with a confidence score, reasoning, key risks, and source URLs. It is built with Next.js, LangGraph.js, and Google Gemini as the LLM.

---

## 2. How to Run It

```bash
# 1. Clone the repository
git clone <repo-url>
cd <dir>

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.local.example .env.local
# Fill in your API keys in .env.local

# 4. Start the dev server
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

| Variable | Where to get it |
|---|---|
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/) → Get API Key |
| `TAVILY_API_KEY` | [Tavily](https://tavily.com/) → Sign up for a free API key |

---

## 3. How It Works

The app runs a **4-node linear LangGraph pipeline** on every research request:

```
START → resolveCompany → gatherResearch → analyze → decide → END
```

### Node 1: `resolveCompany`
Takes the raw company name string from the user, trims/normalizes it, and makes a single short LLM call to resolve the best-guess stock ticker symbol (e.g. `"Tesla"` → `"TSLA"`). Returns `null` if the company is private or the LLM isn't confident. Downstream nodes handle a missing ticker gracefully.

### Node 2: `gatherResearch`
Runs **two Tavily searches in parallel** using `Promise.all`:
- Query A: company overview, business model, and recent news
- Query B: financial performance, revenue, and profit data for 2025–2026

Extracts `title + snippet + url` from the top results and populates `rawResearch`. If Tavily returns nothing, it stores empty arrays — it never throws.

### Node 3: `analyze`
Makes **one LLM call with structured output** (enforced via `.withStructuredOutput()` + Zod schema). Feeds in the company name and all collected snippets. Asks the model to extract: `businessSummary`, `financialHealth`, `growthSignals`, `risks`, and `competitivePosition`. This is a pure summarization/extraction step — no decision is made here.

### Node 4: `decide`
Makes **one LLM call with structured output**. Feeds in the company name and the structured `analysis` object from Node 3 (not the raw research). Asks the model for: `verdict` (`"Invest"` or `"Pass"`), `confidence` (0–100), `reasoning` (3–5 bullet points), and `keyRisks` (2–4 bullet points). This is the graph's terminal node — its output is returned to the API caller.

---

## 4. Key Decisions & Trade-offs

**Why Next.js for both frontend and backend?**
Next.js co-locates the single API route (`/api/research`) and the single frontend page in one project with zero extra infrastructure. For a take-home of this scope, spinning up a separate backend server would add complexity with no benefit.

**Why Tavily instead of a dedicated financial API?**
Tavily provides general web search results that include financial news, earnings reports, and analyst coverage — good enough to demonstrate the agent architecture without requiring a paid financial-data subscription (Alpha Vantage, FMP, etc.). This is a deliberate trade-off noted in the "What I'd Improve" section.

**Why a 4-node linear graph instead of a more complex multi-agent setup?**
The assignment requires a defensible, interviewable codebase. Each node has a single, clearly-stated job that can be explained in two sentences. A looping or self-correcting agent would be harder to reason about and would exceed the ~500–700 line budget.

**Why no streaming?**
SSE/WebSocket streaming would require significant plumbing on both the server and client sides. The prompt explicitly allows a cosmetic client-side loading message instead, which provides equivalent UX for this demo without the complexity.

---

## 5. Example Runs

All outputs below are from real agent runs using live Tavily search + Gemini 2.5 Flash.

### Tesla (TSLA)
```json
{
  "companyName": "Tesla",
  "tickerSymbol": "TSLA",
  "decision": "Invest",
  "confidence": 75,
  "reasoning": [
    "Return to year-over-year revenue and EPS growth in Q1 2026, signaling a potential turnaround after a challenging 2025.",
    "Strong growth in the energy generation and storage segment, diversifying revenue streams beyond just electric vehicles.",
    "Significant potential from new ventures like Robotaxis and unsupervised Full Self-Driving (FSD), which could unlock substantial future revenue.",
    "Robust cash position of $44.1B provides financial stability and flexibility for future investments.",
    "Pioneering competitive position in EVs and energy solutions, with an integrated ecosystem and technological leadership."
  ],
  "risks": [
    "Recent significant declines in automotive revenue, vehicle deliveries, and GAAP net income in 2025, indicating core business challenges.",
    "Intensifying competitive pressures in the global EV market, potentially impacting market share and profitability.",
    "Reliance on the successful execution and adoption of speculative new ventures like Robotaxis and FSD for future growth.",
    "Potential impact of discontinuing Model S and X production on product portfolio diversity."
  ],
  "businessSummary": "Tesla designs, develops, manufactures, and sells electric vehicles (EVs) and energy generation and storage systems. Its business model integrates vehicle sales, servicing, and charging infrastructure, and is expanding into new areas like a rental model and autonomous driving (FSD/Robotaxis).",
  "sources": [
    "https://www.cnbc.com/2026/01/28/tesla-tsla-2025-q4-earnings.html",
    "https://electrek.co/2026/04/22/tesla-tsla-q1-2026-financial-results",
    "https://assets-ir.tesla.com/tesla-contents/IR/TSLA-Q1-2026-Update.pdf"
  ]
}
```

### Nvidia (NVDA)
```json
{
  "companyName": "Nvidia",
  "tickerSymbol": "NVDA",
  "decision": "Invest",
  "confidence": 92,
  "reasoning": [
    "Nvidia holds a leading global position in high-end GPUs, which are critical for the rapidly expanding AI market.",
    "The company demonstrates strong financial health with robust revenue growth, profitability, and a healthy cash position.",
    "Positive forward outlook and management guidance indicate sustained performance and continued market leadership.",
    "Its pivotal role in powering Artificial Intelligence applications creates a strong market moat."
  ],
  "risks": [
    "Concerns over rising memory costs could impact profitability.",
    "High valuations and potential for an AI-driven tech bubble could lead to market volatility and corrections.",
    "A general market retreat for semiconductor stocks could negatively affect Nvidia's share price."
  ],
  "businessSummary": "NVIDIA Corporation is a semiconductor company that designs and manufactures computer graphics processors, chipsets, and related multimedia software. It is a leading global manufacturer of GPUs, playing a pivotal role in the AI sector.",
  "sources": [
    "http://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026",
    "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2026",
    "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2026"
  ]
}
```

### Stripe (Private)
```json
{
  "companyName": "Stripe",
  "tickerSymbol": null,
  "decision": "Invest",
  "confidence": 88,
  "reasoning": [
    "Stripe demonstrates strong financial health with consistent revenue growth and a return to profitability in 2024.",
    "The company has evolved beyond payment processing into a comprehensive financial operations platform.",
    "Stripe maintains robust competitive position with a substantial market share driven by its integrated suite of services.",
    "Strategic focus on the AI economy and flexible pricing positions Stripe for continued innovation.",
    "Significant positive valuation momentum reflects strong market confidence in its future prospects."
  ],
  "risks": [
    "Intense competition in payment processing and broader fintech sectors could lead to pricing pressure.",
    "Exposure to evolving regulatory requirements across its numerous operating countries presents ongoing challenges.",
    "Reliance on economic health of client businesses makes Stripe susceptible to economic downturns.",
    "Inherent technological risks, including data security threats, must be actively managed."
  ],
  "businessSummary": "Stripe is a financial technology company providing a flexible platform for online and in-person payment processing, catering to businesses of all sizes. It offers a comprehensive suite beyond core payments: billing, invoicing, treasury, lending-as-a-service (Capital), and startup incorporation (Atlas).",
  "sources": [
    "https://stripe.com/newsroom/news/stripe-2025-update",
    "https://sacra.com/c/stripe",
    "https://www.pminsights.com/insights/stripe-valuation-up-158-from-last-round-series-i-as-revenue-grows-28"
  ]
}
```

### Apple (AAPL)
```json
{
  "companyName": "Apple",
  "tickerSymbol": "AAPL",
  "decision": "Invest",
  "confidence": 75,
  "reasoning": [
    "Apple demonstrates strong financial health with record Q1 2026 sales and net income driven by robust product demand.",
    "The 'iPhone 17 Supercycle' is generating staggering demand, including a 38% surge in Greater China.",
    "Strategic integration of 'Apple Intelligence' via collaboration with Google positions Apple at the AI forefront.",
    "The high-margin Services segment continues strong growth, providing a stable recurring revenue stream."
  ],
  "risks": [
    "Significant regulatory challenges, including DOJ antitrust lawsuit and EU Digital Markets Act investigations.",
    "Stock valuation at ~34x P/E, nearly 46% above its 10-year historical average, suggests limited upside.",
    "Rising costs of memory chips and 3nm supply constraints could lead to margin compression."
  ],
  "businessSummary": "Apple Inc. designs, manufactures, and markets consumer electronics globally, including iPhone, Mac, iPad, and wearables. The company also sells a variety of related services forming a significant and growing part of its business model.",
  "sources": [
    "https://www.apple.com/newsroom/2026/01/apple-reports-first-quarter-results",
    "https://www.apple.com/newsroom/2026/04/apple-reports-second-quarter-results",
    "https://www.apple.com/newsroom/pdfs/fy2026-q1/FY26_Q1_Consolidated_Financial_Statements.pdf"
  ]
}
```

### Substack (Private — sparse data test)
```json
{
  "companyName": "Substack",
  "tickerSymbol": null,
  "decision": "Invest",
  "confidence": 85,
  "reasoning": [
    "Substack demonstrates strong financial growth with consistent increases in annualized revenue and a rapidly expanding paid subscriber base.",
    "The company has achieved significant investor confidence, evidenced by a $1.1B valuation and a $100M Series C funding round.",
    "Effective internal growth mechanisms like recommendations and the internal feed contribute significantly to paid conversions.",
    "Expansion beyond newsletters into podcasts and video content broadens market reach and growth potential."
  ],
  "risks": [
    "Defection of high-revenue creators to competing platforms due to Substack's 10% platform fee.",
    "Heavy reliance on a small number of top earners for a significant portion of GMV.",
    "Intense competition from alternative publishing platforms offering more attractive terms.",
    "Pressure to reduce platform fees or introduce more monetization features to retain top talent."
  ],
  "businessSummary": "Substack is an online platform providing publishing, payment, analytics, and design infrastructure for independent writers, podcasters, and video creators. Its core model enables creators to build and monetize their audience directly through subscription-based content.",
  "sources": [
    "https://research.contrary.com/company/substack",
    "https://sacra.com/c/substack",
    "https://www.nytimes.com/2025/07/17/business/substack-fundraising-social-network.html"
  ]
}
```

> **Note on sparse data**: Substack is private with limited financial disclosure. The agent still produced a reasonable output with moderate-to-high confidence because Tavily returned useful third-party coverage (Sacra, Contrary Research). This demonstrates the agent's graceful degradation — it doesn't refuse to answer just because ticker resolution fails.

---

## 6. What I Would Improve With More Time

1. **Real financial-data API**: Integrate a dedicated source like Alpha Vantage or Financial Modeling Prep for structured balance sheet, income statement, and cash flow data. Currently, all financial insight comes from Tavily web search snippets, which are noisier and less precise than structured API data.

2. **Real streaming progress**: Replace the cosmetic client-side loading messages with true SSE (Server-Sent Events) progress reporting from the LangGraph graph. Each node completing would emit a progress event, giving the user live visibility into exactly what the agent is doing.

3. **Ticker validation**: Validate resolved tickers against a real exchange list (e.g. NYSE/NASDAQ symbol list) before using them in search queries, to avoid false positives.

4. **Query caching**: Cache Tavily search results for a short TTL (e.g. 1 hour) to avoid redundant searches for the same company in rapid succession and reduce API costs.

5. **Structured financial fallback**: When Tavily returns no financial snippets, automatically fall back to querying a free financial summary endpoint rather than proceeding with an empty data set.
