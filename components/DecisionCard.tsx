"use client";

import React, { useState } from "react";

interface DecisionCardProps {
  data: {
    companyName: string;
    tickerSymbol: string | null;
    decision: "Invest" | "Pass";
    confidence: number;
    reasoning: string[];
    risks: string[];
    businessSummary: string;
    sources: string[];
  };
}

/**
 * Renders the final research results and recommendation badge.
 */
export default function DecisionCard({ data }: DecisionCardProps) {
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const {
    companyName,
    tickerSymbol,
    decision,
    confidence,
    reasoning,
    risks,
    businessSummary,
    sources,
  } = data;

  const isInvest = decision === "Invest";

  return (
    <div className="decision-card">
      <div className="decision-header">
        <div className="header-info">
          <h2 className="company-title">
            {companyName}
            <span className="ticker-badge">
              {tickerSymbol ? tickerSymbol : "Ticker not found"}
            </span>
          </h2>
          <p className="summary-text">{businessSummary}</p>
        </div>
        <div className="verdict-container">
          <span className={`verdict-badge ${isInvest ? "badge-invest" : "badge-pass"}`}>
            {decision}
          </span>
          <div className="confidence-meter">
            <div className="confidence-metrics">
              <span className="confidence-label">Confidence</span>
              <span className="confidence-value">{confidence}%</span>
            </div>
            <div className="progress-bar-bg">
              <div
                className={`progress-bar-fill ${isInvest ? "fill-invest" : "fill-pass"}`}
                style={{ width: `${confidence}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="decision-content">
        <div className="decision-section">
          <h3>Key Investment Thesis</h3>
          <ul className="bullet-list thesis-list">
            {reasoning.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="decision-section">
          <h3>Key Risks & Headwinds</h3>
          <ul className="bullet-list risks-list">
            {risks.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {sources && sources.length > 0 && (
        <div className="sources-container">
          <button
            onClick={() => setSourcesOpen(!sourcesOpen)}
            className="sources-toggle-btn"
            aria-expanded={sourcesOpen}
          >
            <span>Research Sources ({sources.length})</span>
            <span className={`arrow-icon ${sourcesOpen ? "open" : ""}`}>▼</span>
          </button>
          
          {sourcesOpen && (
            <ul className="sources-list">
              {sources.map((url, idx) => (
                <li key={idx}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="source-link">
                    {url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
