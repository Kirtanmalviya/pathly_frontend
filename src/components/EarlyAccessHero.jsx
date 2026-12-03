import { useId, useState } from "react";
import Robot from "./Robot.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Logo() {
  return (
    <svg className="brand-logo" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#4f46e5" />
      <path
        d="M12 33 C 16 14, 26 38, 34 15"
        fill="none"
        stroke="#fff"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="33" r="4" fill="#fff" />
      <circle cx="35" cy="14" r="4.5" fill="#fff" />
    </svg>
  );
}

// onSubmit(email) must return a promise. Resolve = success, throw = error message shown to the user.
export default function EarlyAccessHero({ onSubmit }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState("");
  const inputId = useId();

  async function handleSubmit(e) {
    e.preventDefault();
    if (status === "loading" || status === "success") return;

    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setStatus("error");
      setError("Please enter a valid email address.");
      return;
    }

    setStatus("loading");
    setError("");
    try {
      await onSubmit(value);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err?.message || "Something went wrong. Please try again.");
    }

    setEmail("");
  }

  const buttonLabel = {
    idle: "Join early access",
    error: "Join early access",
    loading: "Joining...",
    success: "You're on the list \u2713",
  }[status];

  return (
    <main className="hero">
      <div className="hero-copy">
        <div className="brand">
          <Logo />
          <span>Pathly</span>
        </div>

        <h1>
          Your next role,
          <br />
          <span className="accent">found for you.</span>
        </h1>
        <p className="sub">Join the early-access list.</p>

        <form className="signup" onSubmit={handleSubmit} noValidate>
          <label className="sr-only" htmlFor={inputId}>
            Email address
          </label>
          <input
            id={inputId}
            className="email-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            disabled={status === "loading" || status === "success"}
            aria-invalid={status === "error"}
            aria-describedby={`${inputId}-msg`}
          />
          <button
            className={`join-btn ${status === "success" ? "is-success" : ""}`}
            type="submit"
            disabled={status === "loading"}
          >
            {buttonLabel}
          </button>
        </form>

        <p
          id={`${inputId}-msg`}
          className="form-msg"
          role="status"
          aria-live="polite"
        >
          {status === "error" ? error : ""}
        </p>
      </div>

      <Robot className="robot-wrap" />
    </main>
  );
}
