import { useState } from "react";

/* ===================== JSX ===================== */

export default function OwnerLogin({ onSubmit }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit({ identifier, password, remember });
  };

  return (
    <>
      <style>{css}</style>

      <main className="lg-screen">
        {/* Brand header */}
        <header className="lg-hero">
          <div className="lg-logo" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke="#2a9fc2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="24" cy="24" r="16" />
              <circle cx="24" cy="25" r="8" />
              <path d="M17 25c2-3 5-3 7 0s5 3 7 0" />
              <path d="M14 11h.01M19 11h.01" />
            </svg>
          </div>
          <h1 className="lg-name">LaundryGo</h1>
          <p className="lg-role">Owner &amp; Admin Portal</p>
        </header>

        {/* Login card */}
        <section className="lg-card" aria-labelledby="lg-title">
          <h2 id="lg-title" className="lg-title">Welcome back</h2>
          <p className="lg-sub">Sign in with your owner account.</p>

          <form className="lg-form" onSubmit={handleSubmit}>
            <div className="lg-field">
              <label htmlFor="lg-identifier">Work email or owner ID</label>
              <div className="lg-input">
                <svg className="lg-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
                <input
                  id="lg-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter email or owner ID"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="lg-field">
              <label htmlFor="lg-password">Password</label>
              <div className="lg-input">
                <svg className="lg-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2.5" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                <input
                  id="lg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="lg-eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPassword && <path d="M3 3l18 18" />}
                  </svg>
                </button>
              </div>
            </div>

            <div className="lg-row">
              <label className="lg-check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Remember this device</span>
              </label>
              <a href="/forgot-password" className="lg-link">Forgot password?</a>
            </div>

            <button type="submit" className="lg-submit">
              <span>Sign in</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </section>
      </main>
    </>
  );
}

/* ===================== CSS ===================== */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-screen {
  --lg-teal: #33b5c9;
  --lg-teal-dark: #1f9bb0;
  --lg-hero: #dbf4f8;
  --lg-bg: #eef9fb;
  --lg-field: #f3fcfe;
  --lg-border: #bfe6ee;
  --lg-ink: #14212b;
  --lg-muted: #6a7b86;
  --lg-focus: rgba(51, 181, 201, 0.3);

  width: 100%;
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
  background: var(--lg-bg);
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  color: var(--lg-ink);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.lg-screen *,
.lg-screen *::before,
.lg-screen *::after {
  box-sizing: border-box;
}

/* Hero */
.lg-hero {
  background: var(--lg-hero);
  padding: 48px 24px 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.lg-logo {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 16px rgba(31, 155, 176, 0.18);
}

.lg-name {
  margin: 16px 0 2px;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--lg-teal-dark);
}

.lg-role {
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  color: var(--lg-teal);
}

/* Card */
.lg-card {
  flex: 1;
  margin: -32px 16px 24px;
  padding: 24px 20px 32px;
  background: #fff;
  border: 1px solid #dff1f5;
  border-radius: 24px;
  box-shadow: 0 10px 28px rgba(31, 155, 176, 0.14);
}

.lg-title {
  margin: 0 0 4px;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.lg-sub {
  margin: 0 0 22px;
  font-size: 13px;
  color: var(--lg-muted);
}

/* Form */
.lg-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.lg-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lg-field label {
  font-size: 12px;
  font-weight: 700;
}

.lg-input {
  position: relative;
  display: flex;
  align-items: center;
}

.lg-icon {
  position: absolute;
  left: 14px;
  color: var(--lg-teal);
  pointer-events: none;
}

.lg-input input {
  width: 100%;
  height: 48px;
  padding: 0 44px 0 42px;
  font: inherit;
  font-size: 14px;
  color: var(--lg-ink);
  background: var(--lg-field);
  border: 1px solid var(--lg-border);
  border-radius: 14px;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.lg-input input::placeholder {
  color: #8fa5ae;
}

.lg-input input:focus {
  outline: none;
  border-color: var(--lg-teal);
  box-shadow: 0 0 0 3px var(--lg-focus);
}

.lg-eye {
  position: absolute;
  right: 6px;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  color: var(--lg-teal);
  background: none;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}

.lg-eye:focus-visible,
.lg-link:focus-visible,
.lg-submit:focus-visible {
  outline: 3px solid var(--lg-focus);
  outline-offset: 2px;
}

/* Remember / forgot */
.lg-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.lg-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  cursor: pointer;
}

.lg-check input {
  appearance: none;
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  margin: 0;
  background: #fff;
  border: 1.5px solid var(--lg-border);
  border-radius: 5px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.lg-check input:checked {
  background: var(--lg-teal);
  border-color: var(--lg-teal);
}

.lg-check input:checked::after {
  content: "";
  width: 4px;
  height: 8px;
  margin-top: -2px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.lg-check input:focus-visible {
  outline: 3px solid var(--lg-focus);
  outline-offset: 2px;
}

.lg-link {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--lg-teal-dark);
  text-decoration: none;
}

.lg-link:hover {
  text-decoration: underline;
}

/* Submit */
.lg-submit {
  height: 50px;
  margin-top: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #fff;
  background: var(--lg-teal);
  border: 0;
  border-radius: 14px;
  box-shadow: 0 10px 20px rgba(51, 181, 201, 0.35);
  cursor: pointer;
  transition: background 0.15s, transform 0.05s;
}

.lg-submit:hover {
  background: var(--lg-teal-dark);
}

.lg-submit:active {
  transform: translateY(1px);
}

@media (min-width: 481px) {
  .lg-screen {
    margin-top: 24px;
    margin-bottom: 24px;
    min-height: 0;
    border-radius: 24px;
    overflow: hidden;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lg-screen * {
    transition: none !important;
  }
}
`;