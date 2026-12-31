
import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";

export default function ResetPassword() {
  const { token } = useParams();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const result = await api(`/auth/reset-password/${token}`, {
        method: "POST",
        body: { password },
      });
      setMessage(result.message);
    } catch (err) {
      setError(err.message || "Unable to reset password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account-page">
      <div className="account-card">
        <span className="account-eyebrow">NEW PASSWORD</span>
        <h1>Reset your password.</h1>
        <p className="account-description">
          Choose a new password for your Shoppy account.
        </p>

        <form onSubmit={submit} className="account-form">
          <label>
            New password
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <label>
            Confirm new password
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Enter password again"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>

          {message && <p className="account-success">{message}</p>}
          {error && <p className="account-error">{error}</p>}

          {!message && (
            <button className="account-submit" disabled={busy}>
              {busy ? "Updating..." : "Reset password →"}
            </button>
          )}
        </form>

        <p className="account-switch">
          <Link to="/login">Return to sign in</Link>
        </p>
      </div>
    </section>
  );
}
