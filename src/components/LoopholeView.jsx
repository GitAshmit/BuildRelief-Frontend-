import React, { useState } from "react";

export default function LoopholeView({
  loopholes,
  isTestingLoopholes,
  onTestBrief
}) {
  const [copiedIdx, setCopiedIdx] = useState(null);

  async function handleCopyQuestion(text, idx) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      setCopiedIdx(null);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">Scope Loophole Stress-Test</h2>
          <p className="section-subtitle">
            Simulate what a literal or minimal build could get away with under
            the current requirements. These findings stay separate and are never
            added to your brief.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onTestBrief}
          disabled={isTestingLoopholes}
        >
          {isTestingLoopholes ? "Testing..." : "Test this brief"}
        </button>
      </div>

      {isTestingLoopholes && (
        <div className="loading-bar" style={{ marginBottom: "12px" }}>
          <span className="spinner" />
          Checking for specification loopholes...
        </div>
      )}

      {Array.isArray(loopholes) && loopholes.length > 0 && (
        <div>
          <h3 className="loophole-heading">Hypothetical lazy build</h3>
          {loopholes.map((item, idx) => (
            <div key={idx} className="loophole-card">
              <p className="loophole-field">
                <strong>What it delivers:</strong> {item.delivers}
              </p>
              <p className="loophole-field">
                <strong>Why it passes the current wording:</strong> {item.why}
              </p>
              <p className="loophole-field">
                <strong>Question to close this gap:</strong> {item.question}
              </p>
              {item.question && (
                <div style={{ marginTop: "8px" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleCopyQuestion(item.question, idx)}
                  >
                    {copiedIdx === idx ? "Copied!" : "Copy question"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {Array.isArray(loopholes) && loopholes.length === 0 && !isTestingLoopholes && (
        <div className="empty-state">
          Click "Test this brief" to inspect potential loopholes under
          "Hypothetical lazy build".
        </div>
      )}
    </section>
  );
}
