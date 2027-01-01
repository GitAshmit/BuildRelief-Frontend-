import React, { useState } from "react";
import { formatSelectedQuestionsPlainText } from "../utils/briefHelpers.js";

export default function QuestionsView({
  questions,
  points,
  onChangeQuestions
}) {
  const [copied, setCopied] = useState(false);

  const sortedQuestions = [...(questions || [])].sort(
    (a, b) => Number(a.priority || 999) - Number(b.priority || 999)
  );

  const pointMap = new Map((points || []).map((p) => [p.id, p]));
  const selectedCount = sortedQuestions.filter((q) => q.selected).length;

  function handleToggle(id) {
    onChangeQuestions(
      questions.map((q) =>
        q.id === id ? { ...q, selected: !q.selected } : q
      )
    );
  }

  function handleTextChange(id, nextText) {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, text: nextText } : q))
    );
  }

  function handleSelectAll(checked) {
    onChangeQuestions(questions.map((q) => ({ ...q, selected: checked })));
  }

  async function handleCopySelected() {
    const formatted = formatSelectedQuestionsPlainText(sortedQuestions);
    if (!formatted) return;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">Client Questions (By Priority)</h2>
          <p className="section-subtitle">
            Priority 1 is most important. Edit wording or select the questions
            you want to send to the client.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => handleSelectAll(true)}
            disabled={sortedQuestions.length === 0}
          >
            Select all
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => handleSelectAll(false)}
            disabled={sortedQuestions.length === 0}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleCopySelected}
            disabled={selectedCount === 0}
          >
            {copied
              ? "Copied selected!"
              : `Copy selected (${selectedCount})`}
          </button>
        </div>
      </div>

      {sortedQuestions.length === 0 ? (
        <div className="empty-state">
          No client questions generated for this request.
        </div>
      ) : (
        sortedQuestions.map((q) => {
          const linkedPoint = q.point_id ? pointMap.get(q.point_id) : null;
          return (
            <div key={q.id} className="question-row">
              <input
                type="checkbox"
                checked={Boolean(q.selected)}
                onChange={() => handleToggle(q.id)}
                aria-label="Select question"
              />
              <div style={{ flex: 1 }}>
                <div className="question-meta">
                  <span className="priority-tag">Priority {q.priority}</span>
                  {linkedPoint && (
                    <span className="badge badge-area">
                      {linkedPoint.area} ({linkedPoint.label})
                    </span>
                  )}
                </div>
                <textarea
                  className="textarea"
                  rows={2}
                  value={q.text}
                  onChange={(e) => handleTextChange(q.id, e.target.value)}
                />
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
