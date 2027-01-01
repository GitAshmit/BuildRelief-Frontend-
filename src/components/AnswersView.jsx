import React, { useState } from "react";

export default function AnswersView({
  points,
  answers,
  checklist,
  resolvingPointId,
  onResolvePoint,
  onUpdateKeptAnswer,
  onEditChecklistItem
}) {
  const [draftInputs, setDraftInputs] = useState({});

  const unresolvedPoints = (points || []).filter(
    (p) => p.label === "Unclear" || p.label === "Missing"
  );

  const resolvedPoints = (points || []).filter(
    (p) => p.label === "Confirmed" && answers && answers[p.id]
  );

  function getDraftValue(pointId) {
    if (pointId in draftInputs) return draftInputs[pointId];
    return answers?.[pointId] || "";
  }

  function handleDraftChange(pointId, value) {
    setDraftInputs((prev) => ({ ...prev, [pointId]: value }));
  }

  async function handleSubmitAnswer(point) {
    const answerText = getDraftValue(point.id).trim();
    if (!answerText || resolvingPointId) return;
    await onResolvePoint(point, answerText);
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">Client Answers &amp; Resolution</h2>
          <p className="section-subtitle">
            Enter the client's response for each Unclear or Missing point to
            confirm it and generate an editable "Done when" deliverable line.
          </p>
        </div>
      </div>

      {unresolvedPoints.length === 0 ? (
        <div className="empty-state" style={{ marginBottom: "16px" }}>
          All points are currently Confirmed.
        </div>
      ) : (
        unresolvedPoints.map((pt) => {
          const isResolving = resolvingPointId === pt.id;
          const badgeClass =
            pt.label === "Unclear" ? "badge-unclear" : "badge-missing";
          const currentInput = getDraftValue(pt.id);

          return (
            <div key={pt.id} className="answer-card">
              <div className="point-card-top">
                <span className="badge badge-area">{pt.area}</span>
                <span className={`badge ${badgeClass}`}>{pt.label}</span>
              </div>

              <p className="point-statement">{pt.statement}</p>
              {pt.quote && (
                <blockquote className="point-quote">"{pt.quote}"</blockquote>
              )}
              {pt.note && <p className="point-note">Note: {pt.note}</p>}

              <div className="answer-controls">
                <input
                  type="text"
                  className="input"
                  placeholder="Enter client's answer..."
                  value={currentInput}
                  onChange={(e) => handleDraftChange(pt.id, e.target.value)}
                  disabled={isResolving}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSubmitAnswer(pt)}
                  disabled={!currentInput.trim() || Boolean(resolvingPointId)}
                >
                  {isResolving ? "Resolving..." : "Resolve"}
                </button>
              </div>
            </div>
          );
        })
      )}

      {resolvedPoints.length > 0 && (
        <div style={{ marginTop: "20px" }}>
          <h3 className="section-title" style={{ marginBottom: "10px" }}>
            Resolved Answers &amp; Checklist Lines
          </h3>
          {resolvedPoints.map((pt) => {
            const linkedCheck = (checklist || []).find(
              (c) => c.pointId === pt.id
            );

            return (
              <div key={pt.id} className="resolved-card">
                <div className="point-card-top">
                  <span className="badge badge-area">{pt.area}</span>
                  <span className="badge badge-confirmed">Confirmed</span>
                </div>

                <p className="point-statement" style={{ marginBottom: "8px" }}>
                  {pt.statement}
                </p>

                <div className="form-group">
                  <label className="form-label">Client Answer (editable)</label>
                  <input
                    type="text"
                    className="input"
                    value={answers[pt.id] || ""}
                    onChange={(e) => onUpdateKeptAnswer(pt.id, e.target.value)}
                  />
                </div>

                {linkedCheck && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      Added Checklist Line ("Done when" — editable)
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={linkedCheck.text}
                      onChange={(e) =>
                        onEditChecklistItem(linkedCheck.id, e.target.value)
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
