import React, { useState } from "react";
import {
  formatBriefPlainText,
  makeLocalId
} from "../utils/briefHelpers.js";

export default function EditableBriefView({
  brief,
  checklist,
  onChangeBrief,
  onResetBriefFromConfirmed,
  onChangeChecklist
}) {
  const [newItemText, setNewItemText] = useState("");
  const [copied, setCopied] = useState(false);

  const sections = brief?.sections || [];

  function handleSectionChange(sectionId, nextText) {
    const updatedSections = sections.map((sec) =>
      sec.id === sectionId
        ? { ...sec, text: nextText, userEdited: true }
        : sec
    );
    onChangeBrief({
      ...brief,
      sections: updatedSections
    });
  }

  function handleNotesChange(nextNotes) {
    onChangeBrief({
      ...brief,
      additionalNotes: nextNotes
    });
  }

  function handleToggleCheck(itemId) {
    onChangeChecklist(
      checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      )
    );
  }

  function handleEditCheckText(itemId, nextText) {
    onChangeChecklist(
      checklist.map((item) =>
        item.id === itemId ? { ...item, text: nextText } : item
      )
    );
  }

  function handleDeleteCheck(itemId) {
    onChangeChecklist(checklist.filter((item) => item.id !== itemId));
  }

  function handleAddCheck(e) {
    e.preventDefault();
    if (!newItemText.trim()) return;
    onChangeChecklist([
      ...checklist,
      {
        id: makeLocalId("chk"),
        text: newItemText.trim(),
        done: false
      }
    ]);
    setNewItemText("");
  }

  async function handleCopyBrief() {
    const text = formatBriefPlainText(brief, checklist);
    try {
      await navigator.clipboard.writeText(text);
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
          <h2 className="section-title">Editable Project Brief</h2>
          <p className="section-subtitle">
            Built strictly from Confirmed points and resolved client answers.
            Unconfirmed areas stay marked as "To be confirmed".
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onResetBriefFromConfirmed}
          >
            Rebuild from Confirmed
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleCopyBrief}
          >
            {copied ? "Copied brief!" : "Copy brief"}
          </button>
        </div>
      </div>

      <div className="brief-grid">
        {/* Left: Brief Sections */}
        <div>
          {sections.map((sec) => {
            const isTbc =
              !sec.text ||
              sec.text.trim().toLowerCase() === "to be confirmed";

            return (
              <div key={sec.id} className="brief-section-item">
                <div className="brief-section-header">
                  <span className="brief-area-label">{sec.area}</span>
                  {isTbc && <span className="tbc-pill">To be confirmed</span>}
                </div>
                <textarea
                  className="textarea"
                  rows={3}
                  value={sec.text}
                  onChange={(e) => handleSectionChange(sec.id, e.target.value)}
                />
              </div>
            );
          })}

          <div className="brief-section-item">
            <div className="brief-section-header">
              <span className="brief-area-label">Additional Brief Notes</span>
            </div>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Optional confirmed constraints or sign-off notes..."
              value={brief?.additionalNotes || ""}
              onChange={(e) => handleNotesChange(e.target.value)}
            />
          </div>
        </div>

        {/* Right: Editable Deliverables Checklist */}
        <div>
          <h3 className="section-title" style={{ marginBottom: "8px" }}>
            Deliverables Checklist
          </h3>
          <p className="section-subtitle" style={{ marginBottom: "12px" }}>
            Edit deliverable lines, check off progress, or add resolved
            acceptance items.
          </p>

          {checklist.length === 0 ? (
            <div className="empty-state">
              No deliverables yet. Resolve Unclear/Missing points or add items
              below.
            </div>
          ) : (
            checklist.map((item) => (
              <div
                key={item.id}
                className={`checklist-row${item.done ? " done" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(item.done)}
                  onChange={() => handleToggleCheck(item.id)}
                  aria-label="Mark deliverable completed"
                />
                <input
                  type="text"
                  className="input"
                  value={item.text}
                  onChange={(e) => handleEditCheckText(item.id, e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleDeleteCheck(item.id)}
                  aria-label="Remove deliverable"
                >
                  Remove
                </button>
              </div>
            ))
          )}

          <form className="add-row" onSubmit={handleAddCheck}>
            <input
              type="text"
              className="input"
              placeholder="Add deliverable item..."
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
            />
            <button type="submit" className="btn">
              Add
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
