
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const result = await api("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setMessage(result.message);
    } catch (err) {
      setError(err.message || "Unable to send reset email.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account-page">
      <div className="account-card">
        <span className="account-eyebrow">ACCOUNT RECOVERY</span>
        <h1>Forgot your password?</h1>
        <p className="account-description">
          Enter your registered email address. If an account exists,
          we'll send you a secure password reset link.
        </p>

        <form onSubmit={submit} className="account-form">
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          {message && <p className="account-success">{message}</p>}
          {error && <p className="account-error">{error}</p>}

          <button className="account-submit" disabled={busy}>
            {busy ? "Sending..." : "Send reset link →"}
          </button>
        </form>

        <p className="account-switch">
          Remembered your password? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}
