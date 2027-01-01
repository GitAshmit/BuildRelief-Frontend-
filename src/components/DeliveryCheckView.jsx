import React, { useState } from "react";

const STATUS_OPTIONS = ["Shown", "Not shown", "Client to decide"];

async function shrinkImage(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function DeliveryCheckView({
  isLoggedIn,
  currentProjectId,
  checklist,
  delivery,
  isCheckingDelivery,
  onOpenAuth,
  onOpenProjects,
  onChangeDelivery,
  onRunDeliveryCheck
}) {
  const [customItem, setCustomItem] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");

  // Build effective items list from checklist + any custom delivery items
  const baseItems = (checklist || []).map((c) => c.text).filter(Boolean);
  const itemsToCheck =
    Array.isArray(delivery?.items) && delivery.items.length > 0
      ? delivery.items
      : baseItems;

  const notes = delivery?.notes || "";
  const images = Array.isArray(delivery?.images) ? delivery.images : [];
  const results = Array.isArray(delivery?.results) ? delivery.results : [];

  function handleSyncChecklistItems() {
    onChangeDelivery({
      ...delivery,
      items: baseItems
    });
  }

  function handleAddCustomItem(e) {
    e.preventDefault();
    if (!customItem.trim()) return;
    onChangeDelivery({
      ...delivery,
      items: [...itemsToCheck, customItem.trim()]
    });
    setCustomItem("");
  }

  function handleRemoveItem(index) {
    onChangeDelivery({
      ...delivery,
      items: itemsToCheck.filter((_, idx) => idx !== index)
    });
  }

  async function handleImageSelect(e) {
    setUploadNotice("");
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const slotsLeft = 3 - images.length;
    if (slotsLeft <= 0) {
      setUploadNotice("Maximum 3 screenshots allowed.");
      return;
    }

    const chosen = files.slice(0, slotsLeft);
    if (files.length > slotsLeft) {
      setUploadNotice("Only up to 3 screenshots are allowed; extra files skipped.");
    }

    try {
      const dataUrls = await Promise.all(chosen.map(shrinkImage));
      onChangeDelivery({
        ...delivery,
        images: [...images, ...dataUrls].slice(0, 3)
      });
    } catch (err) {
      setUploadNotice(err.message || "Could not read selected image.");
    }
  }

  function handleRemoveImage(idx) {
    setUploadNotice("");
    onChangeDelivery({
      ...delivery,
      images: images.filter((_, i) => i !== idx)
    });
  }

  function handleOverrideStatus(rowIndex, nextStatus) {
    const nextResults = results.map((row, idx) =>
      idx === rowIndex ? { ...row, status: nextStatus } : row
    );
    onChangeDelivery({
      ...delivery,
      results: nextResults
    });
  }

  if (!isLoggedIn || !currentProjectId) {
    return (
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Delivery Check</h2>
            <p className="section-subtitle">
              Verify completed deliverables against checklist items, notes, and
              up to 3 screenshots for a saved project.
            </p>
          </div>
        </div>

        <div className="empty-state">
          <p style={{ marginTop: 0 }}>
            {!isLoggedIn
              ? "Please log in and save this project before running a delivery check."
              : "Please save this project in My Projects before running a delivery check."}
          </p>
          {!isLoggedIn ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onOpenAuth}
            >
              Login / Register
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onOpenProjects}
            >
              Save Project
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">Delivery Check</h2>
          <p className="section-subtitle">
            Check deliverable items against delivery notes and up to 3
            screenshots, then override any status if needed.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onRunDeliveryCheck(itemsToCheck, notes, images)}
          disabled={itemsToCheck.length === 0 || isCheckingDelivery}
        >
          {isCheckingDelivery ? "Checking delivery..." : "Run Delivery Check"}
        </button>
      </div>

      <div className="brief-grid">
        {/* Left: Checklist Items to Verify */}
        <div>
          <div className="brief-section-header">
            <span className="brief-area-label">
              Checklist Items to Verify ({itemsToCheck.length})
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleSyncChecklistItems}
            >
              Sync from Deliverables
            </button>
          </div>

          {itemsToCheck.length === 0 ? (
            <div className="empty-state">
              No checklist items to verify. Add an item below or sync from the
              Deliverables Checklist.
            </div>
          ) : (
            itemsToCheck.map((itemText, idx) => (
              <div key={idx} className="checklist-row">
                <input
                  type="text"
                  className="input"
                  value={itemText}
                  onChange={(e) => {
                    const updated = itemsToCheck.map((val, i) =>
                      i === idx ? e.target.value : val
                    );
                    onChangeDelivery({ ...delivery, items: updated });
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleRemoveItem(idx)}
                >
                  Remove
                </button>
              </div>
            ))
          )}

          <form className="add-row" onSubmit={handleAddCustomItem}>
            <input
              type="text"
              className="input"
              placeholder="Add item to verify..."
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
            />
            <button type="submit" className="btn">
              Add
            </button>
          </form>
        </div>

        {/* Right: Notes & Screenshots */}
        <div>
          <div className="form-group">
            <label className="form-label" htmlFor="delivery-notes">
              Delivery Notes
            </label>
            <textarea
              id="delivery-notes"
              className="textarea"
              rows={3}
              placeholder="Describe what was delivered, staging notes, or key behaviors shown..."
              value={notes}
              onChange={(e) =>
                onChangeDelivery({ ...delivery, notes: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="delivery-screenshots">
              Screenshots (max 3) — {images.length} / 3 attached
            </label>
            <input
              id="delivery-screenshots"
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageSelect}
              disabled={images.length >= 3}
            />
            {uploadNotice && (
              <p className="point-note" style={{ color: "var(--unclear-text)" }}>
                {uploadNotice}
              </p>
            )}

            {images.length > 0 && (
              <div className="screenshots-grid">
                {images.map((src, idx) => (
                  <div key={idx} className="screenshot-thumb">
                    <img src={src} alt={`Screenshot ${idx + 1}`} />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleRemoveImage(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results Table */}
      {results.length > 0 && (
        <div className="results-table-wrap">
          <h3 className="section-title" style={{ marginBottom: "8px" }}>
            Verification Results
          </h3>
          <table className="results-table">
            <thead>
              <tr>
                <th>Item</th>
                <th style={{ width: "200px" }}>Status (Override)</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.item}</td>
                  <td>
                    <select
                      className="select"
                      value={row.status}
                      onChange={(e) =>
                        handleOverrideStatus(idx, e.target.value)
                      }
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{row.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
