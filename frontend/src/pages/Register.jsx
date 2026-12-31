
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useToast } from "../context/ToastContext";

export default function Register() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState("register");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    otp: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const register = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result = await api("/auth/register", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          password: form.password,
        },
      });

      setStep("verify");
      showToast(result.message || "Verification OTP sent to your email.");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result = await api("/auth/verify-email", {
        method: "POST",
        body: {
          email: form.email,
          otp: form.otp,
        },
      });

      showToast(result.message || "Email verified successfully.");
      navigate("/login");
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setBusy(true);

    try {
      const result = await api("/auth/resend-otp", {
        method: "POST",
        body: { email: form.email },
      });

      showToast(result.message || "A new OTP has been sent.");
    } catch (err) {
      setError(err.message || "Unable to resend OTP.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account-page">
      <div className="account-card">
        <span className="account-eyebrow">
          {step === "register" ? "JOIN SHOPPY" : "EMAIL VERIFICATION"}
        </span>

        <h1>
          {step === "register" ? "Create your account." : "Verify your email."}
        </h1>

        <p className="account-description">
          {step === "register"
            ? "Create an account to enjoy a smoother shopping experience."
            : `Enter the six-digit verification code sent to ${form.email}.`}
        </p>

        {step === "register" ? (
          <form onSubmit={register} className="account-form">
            <label>
              Full name
              <input
                required
                placeholder="Your full name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </label>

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
                minLength={6}
                autoComplete="new-password"
                placeholder="Create a password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </label>

            {error && <p className="account-error">{error}</p>}

            <button className="account-submit" disabled={busy}>
              {busy ? "Creating account..." : "Create account →"}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} className="account-form">
            <label>
              Six-digit OTP
              <input
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="Enter your OTP"
                value={form.otp}
                onChange={(e) =>
                  setForm({
                    ...form,
                    otp: e.target.value.replace(/\D/g, "").slice(0, 6),
                  })
                }
              />
            </label>

            {error && <p className="account-error">{error}</p>}

            <button className="account-submit" disabled={busy}>
              {busy ? "Verifying..." : "Verify email →"}
            </button>

            <button
              type="button"
              className="resend-button"
              disabled={busy}
              onClick={resend}
            >
              Resend OTP
            </button>
          </form>
        )}

        <p className="account-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}
