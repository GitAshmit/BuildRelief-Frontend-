import React, { useState } from "react";

export default function AuthModal({
  isOpen,
  onClose,
  onAuthenticate,
  isSubmitting,
  authError
}) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");

    if (!email.trim()) {
      setLocalError("Please enter your email address.");
      return;
    }
    if (password.length < 8) {
      setLocalError("Password must be at least 8 characters long.");
      return;
    }

    await onAuthenticate(mode, email.trim(), password);
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="section-header">
          <div>
            <h2 className="section-title">
              {mode === "login" ? "Log in to BriefReady" : "Create an Account"}
            </h2>
            <p className="section-subtitle">
              Save projects, manage drafts, and run delivery checks.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {(localError || authError) && (
          <div className="alert-error" style={{ marginBottom: "12px" }}>
            <span>{localError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password (minimum 8 characters)
            </label>
            <input
              id="auth-password"
              type="password"
              className="input"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              marginTop: "14px"
            }}
          >
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setLocalError("");
                setMode(mode === "login" ? "register" : "login");
              }}
              disabled={isSubmitting}
            >
              {mode === "login"
                ? "Need an account? Register"
                : "Already have an account? Login"}
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Please wait..."
                : mode === "login"
                ? "Login"
                : "Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
