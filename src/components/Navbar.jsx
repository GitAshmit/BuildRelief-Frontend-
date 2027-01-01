import React from "react";

export default function Navbar({
  userEmail,
  isLoggedIn,
  currentProjectTitle,
  isSavingProject,
  onOpenProjects,
  onQuickSave,
  onOpenAuth,
  onLogout
}) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <h1 className="brand-title">BriefReady</h1>
          {currentProjectTitle ? (
            <span className="project-pill">
              Project: {currentProjectTitle}
            </span>
          ) : (
            <span className="badge badge-area">Draft (Unsaved)</span>
          )}
        </div>

        <div className="nav-actions">
          {isLoggedIn && currentProjectTitle && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onQuickSave}
              disabled={isSavingProject}
            >
              {isSavingProject ? "Saving..." : "Save"}
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            onClick={onOpenProjects}
          >
            My Projects
          </button>

          {isLoggedIn ? (
            <>
              <span className="user-email">{userEmail}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={onLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenAuth}
            >
              Login / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
