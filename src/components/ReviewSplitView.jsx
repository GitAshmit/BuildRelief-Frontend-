import React, { useEffect, useRef } from "react";
import { buildHighlightedSegments } from "../utils/briefHelpers.js";

const GROUPS = ["Confirmed", "Unclear", "Missing"];

export default function ReviewSplitView({
  requestText,
  points,
  selectedPointId,
  onSelectPoint
}) {
  const sourceContainerRef = useRef(null);
  const segments = buildHighlightedSegments(requestText, points);

  useEffect(() => {
    if (!selectedPointId || !sourceContainerRef.current) return;
    const activeMark = sourceContainerRef.current.querySelector(
      ".quote-mark.selected"
    );
    if (activeMark) {
      activeMark.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedPointId]);

  const selectedPoint = (points || []).find((p) => p.id === selectedPointId);

  return (
    <div className="split-grid">
      {/* Left: Original request with start/end quote highlights */}
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Original Request</h2>
            <p className="section-subtitle">
              Click any highlighted phrase or requirement card on the right to
              inspect its exact source wording.
            </p>
          </div>
        </div>

        {selectedPoint && selectedPoint.label === "Missing" && (
          <div className="alert-info" style={{ marginBottom: "10px" }}>
            Selected item ({selectedPoint.area}) is marked Missing — no quote
            exists in the original text.
          </div>
        )}

        <div className="source-box" ref={sourceContainerRef}>
          {segments.map((seg) => {
            if (seg.type === "text") {
              return <span key={seg.key}>{seg.text}</span>;
            }

            const isSelected = seg.points.some(
              (p) => p.id === selectedPointId
            );
            const hasUnclear = seg.points.some((p) => p.label === "Unclear");
            const toneClass = hasUnclear ? "unclear" : "confirmed";

            return (
              <mark
                key={seg.key}
                role="button"
                tabIndex={0}
                className={`quote-mark ${toneClass}${
                  isSelected ? " selected" : ""
                }`}
                onClick={() => onSelectPoint(seg.points[0].id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPoint(seg.points[0].id);
                  }
                }}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>
      </section>

      {/* Right: Points grouped Confirmed / Unclear / Missing */}
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Extracted Points</h2>
            <p className="section-subtitle">
              Grouped strictly into Confirmed, Unclear, and Missing items.
            </p>
          </div>
        </div>

        <div className="points-column">
          {GROUPS.map((label) => {
            const items = (points || []).filter((p) => p.label === label);
            const badgeClass =
              label === "Confirmed"
                ? "badge-confirmed"
                : label === "Unclear"
                ? "badge-unclear"
                : "badge-missing";

            return (
              <div key={label}>
                <h3 className="point-group-title">
                  <span className={`badge ${badgeClass}`}>{label}</span>
                  <span>({items.length})</span>
                </h3>

                {items.length === 0 ? (
                  <p className="section-subtitle">No {label.toLowerCase()} items.</p>
                ) : (
                  <div className="point-list">
                    {items.map((pt) => {
                      const isSelected = pt.id === selectedPointId;
                      return (
                        <div
                          key={pt.id}
                          role="button"
                          tabIndex={0}
                          className={`point-card${isSelected ? " selected" : ""}`}
                          onClick={() => onSelectPoint(pt.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectPoint(pt.id);
                            }
                          }}
                        >
                          <div className="point-card-top">
                            <span className="badge badge-area">{pt.area}</span>
                            <span className={`badge ${badgeClass}`}>
                              {pt.label}
                            </span>
                          </div>
                          <p className="point-statement">{pt.statement}</p>
                          {pt.quote && (
                            <blockquote className="point-quote">
                              "{pt.quote}"
                            </blockquote>
                          )}
                          {pt.note && (
                            <p className="point-note">Note: {pt.note}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
