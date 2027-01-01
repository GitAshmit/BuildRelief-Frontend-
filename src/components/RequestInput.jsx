import React from "react";

const MAX_CHARS = 4000;

export default function RequestInput({
  requestText,
  onChangeRequest,
  onAnalyze,
  isAnalyzing,
  hasAnalysis
}) {
  const remaining = MAX_CHARS - requestText.length;

  function handleSubmit(e) {
    e.preventDefault();
    if (!requestText.trim() || isAnalyzing) return;
    onAnalyze();
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">Client Project Request</h2>
          <p className="section-subtitle">
            Paste the raw email or chat message below to separate confirmed facts
            from unclear wording and missing decisions.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <textarea
          className="textarea"
          rows={hasAnalysis ? 4 : 7}
          maxLength={MAX_CHARS}
          placeholder="Paste client request here (e.g. Build a modern website quickly...)"
          value={requestText}
          onChange={(e) => onChangeRequest(e.target.value.slice(0, MAX_CHARS))}
          disabled={isAnalyzing}
        />

        <p className="privacy-note">
          Remove names, phone numbers and confidential details before analysing.
        </p>

        <div className="input-footer">
          <span className="char-count">
            {requestText.length} / {MAX_CHARS} characters ({remaining} left)
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {isAnalyzing && (
              <span className="loading-bar">
                <span className="spinner" />
                Analysing request...
              </span>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!requestText.trim() || isAnalyzing}
            >
              {isAnalyzing ? "Analysing..." : "Analyse"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
