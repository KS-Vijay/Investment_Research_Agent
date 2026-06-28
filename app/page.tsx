"use client";

import React, { useState, useEffect } from "react";
import DecisionCard from "@/components/DecisionCard";

const LOADING_MESSAGES = [
  "Resolving stock ticker...",
  "Gathering recent news and overview...",
  "Fetching financial performance metrics...",
  "Analyzing growth signals...",
  "Extracting company risks and headwinds...",
  "Evaluating competitive market position...",
  "Synthesizing final investment decision...",
  "Making the call..."
];

interface ResearchResult {
  companyName: string;
  tickerSymbol: string | null;
  decision: "Invest" | "Pass";
  confidence: number;
  reasoning: string[];
  risks: string[];
  businessSummary: string;
  sources: string[];
}

export default function Home() {
  const [companyName, setCompanyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cycle cosmetic loading messages when loading is active
  useEffect(() => {
    if (!isLoading) return;
    setLoadingMsgIndex(0);
    const interval = setInterval(() => {
      setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;

    setIsLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to complete research process.");
      }

      setResult(data);
    } catch (err: any) {
      console.error("Research request failed:", err);
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="container">
      <header className="app-header">
        <h1 className="app-title">DueDiligence AI</h1>
        <p className="app-subtitle">Investment Research Agent</p>
      </header>

      <section className="search-card">
        <form onSubmit={handleResearch} className="search-form">
          <div className="input-group">
            <input
              id="company-input"
              type="text"
              placeholder="e.g. Nvidia, Tesla, Stripe..."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={isLoading}
              required
              className="search-input"
              aria-label="Company name"
            />
            <button
              id="research-btn"
              type="submit"
              disabled={isLoading || !companyName.trim()}
              className="search-button"
            >
              {isLoading ? "Researching..." : "Research"}
            </button>
          </div>
        </form>

        {isLoading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p className="loading-text">{LOADING_MESSAGES[loadingMsgIndex]}</p>
          </div>
        )}

        {error && (
          <div className="error-state" role="alert">
            <span className="error-icon">⚠️</span>
            <p className="error-text">{error}</p>
          </div>
        )}
      </section>

      {result && !isLoading && (
        <section className="result-section">
          <DecisionCard data={result} />
        </section>
      )}
    </main>
  );
}
