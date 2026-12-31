
import React, { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const { login } = useContext(AuthContext);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const user = await api("/auth/login", {
        method: "POST",
        body: form,
      });

      login(user);
      showToast(`Welcome back, ${user.name}!`);
      navigate("/");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account-page">
      <div className="account-card">
        <span className="account-eyebrow">WELCOME BACK</span>
        <h1>Sign in to Shoppy.</h1>
        <p className="account-description">
          Sign in to manage your orders and continue shopping.
        </p>

        <form onSubmit={submit} className="account-form">
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
          </label>

          <div className="forgot-password-row">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          {error && <p className="account-error">{error}</p>}

          <button className="account-submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in →"}
          </button>
        </form>

        <p className="account-switch">
          New to Shoppy? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </section>
  );
}
