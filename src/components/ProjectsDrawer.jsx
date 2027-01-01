import React, { useState } from "react";

export default function ProjectsDrawer({
  isOpen,
  isLoggedIn,
  projects,
  currentProjectId,
  currentProjectTitle,
  isLoadingProjects,
  projectError,
  onClose,
  onOpenAuth,
  onCreateNewSave,
  onOverwriteSave,
  onOpenProject,
  onRenameProject,
  onDeleteProject
}) {
  const [newTitle, setNewTitle] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState("");

  if (!isOpen) return null;

  async function handleSaveNew(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onCreateNewSave(newTitle.trim());
    setNewTitle("");
  }

  async function handleConfirmRename(projectId) {
    if (!renameDraft.trim()) return;
    await onRenameProject(projectId, renameDraft.trim());
    setRenamingId(null);
    setRenameDraft("");
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="drawer-box" onClick={(e) => e.stopPropagation()}>
        <div className="section-header">
          <div>
            <h2 className="section-title">My Projects</h2>
            <p className="section-subtitle">
              Save the current brief workspace or open, rename, and delete saved
              projects.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {!isLoggedIn ? (
          <div className="empty-state">
            <p style={{ marginTop: 0 }}>
              Log in or register to save and manage projects.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
            >
              Login / Register
            </button>
          </div>
        ) : (
          <>
            {projectError && (
              <div className="alert-error" style={{ marginBottom: "12px" }}>
                <span>{projectError}</span>
              </div>
            )}

            {/* Save Current Workspace */}
            <div
              className="brief-section-item"
              style={{ marginBottom: "16px" }}
            >
              <div className="brief-section-header">
                <span className="brief-area-label">Save Current Workspace</span>
                {currentProjectId && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onOverwriteSave}
                    disabled={isLoadingProjects}
                  >
                    Save "{currentProjectTitle}"
                  </button>
                )}
              </div>

              <form className="add-row" onSubmit={handleSaveNew}>
                <input
                  type="text"
                  className="input"
                  placeholder="New project title..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  disabled={isLoadingProjects}
                />
                <button
                  type="submit"
                  className="btn"
                  disabled={!newTitle.trim() || isLoadingProjects}
                >
                  Save as New
                </button>
              </form>
            </div>

            {/* Saved Projects List */}
            {isLoadingProjects && (
              <div className="loading-bar" style={{ marginBottom: "10px" }}>
                <span className="spinner" />
                Updating projects...
              </div>
            )}

            {projects.length === 0 && !isLoadingProjects ? (
              <div className="empty-state">No saved projects yet.</div>
            ) : (
              projects.map((proj) => {
                const isActive = proj.id === currentProjectId;
                const isRenaming = renamingId === proj.id;

                return (
                  <div key={proj.id} className="project-row">
                    <div className="project-info">
                      {isRenaming ? (
                        <div className="add-row" style={{ marginTop: 0 }}>
                          <input
                            type="text"
                            className="input"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleConfirmRename(proj.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setRenamingId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="project-title">
                            {proj.title}{" "}
                            {isActive && (
                              <span className="badge badge-confirmed">Open</span>
                            )}
                          </p>
                          <p className="project-date">
                            Updated: {proj.updated_at}
                          </p>
                        </>
                      )}
                    </div>

                    {!isRenaming && (
                      <div className="project-row-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onOpenProject(proj.id)}
                          disabled={isLoadingProjects}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setRenamingId(proj.id);
                            setRenameDraft(proj.title);
                          }}
                          disabled={isLoadingProjects}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            if (window.confirm(`Delete "${proj.title}"?`)) onDeleteProject(proj.id);
                          }}
                          disabled={isLoadingProjects}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}
