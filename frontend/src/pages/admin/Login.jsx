import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/admin.css";
import { loginAdmin, validateLogin } from "../../services/adminService";

/* =====================================================================
   Login.jsx  –  LaundryGo Admin Login
   Uses admin.css for styling. No inline <style> blocks.
   Features: field-level validation, show/hide password,
   loading state, server error display.
   ===================================================================== */

export default function AdminLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ identifier: "", password: "", remember: false });
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  // Validate on every keystroke; show errors only after field is touched or submit pressed
  const errors = useMemo(() => validateLogin(form), [form]);
  const show = (field) => (touched[field] || submitted) && errors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setServerError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const result = await loginAdmin(form.identifier, form.password, form.remember, "owner");
      if (!result.ok) {
        setServerError(result.error || "Login failed. Please try again.");
      } else {
        navigate("/admin/dashboard");
      }
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ad">
      <div className="ad-login-screen">
        {/* Brand hero */}
        <div className="ad-login-hero">
          <div className="ad-login-logo" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke="#2a9fc2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="24" cy="24" r="16" />
              <circle cx="24" cy="25" r="8" />
              <path d="M17 25c2-3 5-3 7 0s5 3 7 0" />
              <path d="M14 11h.01M19 11h.01" />
            </svg>
          </div>
          <h1 className="ad-login-name">LaundryGo</h1>
          <p className="ad-login-role">Owner &amp; Admin Portal</p>
        </div>

        {/* Login card */}
        <div className="ad-login-card" aria-labelledby="login-title">
          <h2 id="login-title" className="ad-login-title">Welcome back</h2>
          <p className="ad-login-sub">Sign in with your owner account.</p>

          {serverError && (
            <div className="ad-notice error" role="alert" style={{ marginBottom: 12 }}>
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Identifier */}
            <div className="ad-field">
              <label htmlFor="lg-identifier">Work email or staff ID</label>
              <div className="ad-login-input-wrap">
                <svg className="ad-login-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
                <input
                  id="lg-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="email@example.com or ST-001"
                  value={form.identifier}
                  onChange={set("identifier")}
                  onBlur={blur("identifier")}
                  className={show("identifier") ? "has-error" : undefined}
                  aria-invalid={show("identifier") ? true : undefined}
                  aria-describedby={show("identifier") ? "lg-id-err" : undefined}
                  disabled={loading}
                />
              </div>
              {show("identifier") && (
                <p className="ad-error" id="lg-id-err" role="alert">{errors.identifier}</p>
              )}
            </div>

            {/* Password */}
            <div className="ad-field" style={{ marginTop: 14 }}>
              <label htmlFor="lg-password">Password</label>
              <div className="ad-login-input-wrap">
                <svg className="ad-login-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2.5" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
                <input
                  id="lg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={set("password")}
                  onBlur={blur("password")}
                  className={show("password") ? "has-error" : undefined}
                  aria-invalid={show("password") ? true : undefined}
                  aria-describedby={show("password") ? "lg-pw-err" : undefined}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="ad-pw-eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {showPassword ? (
                      <>
                        <path d="M17.9 17.9A9.9 9.9 0 0 1 12 19C5.6 19 2 12 2 12A18 18 0 0 1 6.1 6.1M9.9 4.2A9 9 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.4 3.6M15 15a3 3 0 0 1-4.24-4.24" />
                        <path d="M3 3l18 18" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
              {show("password") && (
                <p className="ad-error" id="lg-pw-err" role="alert">{errors.password}</p>
              )}
            </div>

            {/* Remember + Forgot */}
            <div className="ad-login-row" style={{ marginTop: 14 }}>
              <label className="ad-login-check">
                <input
                  type="checkbox"
                  checked={form.remember}
                  onChange={(e) => setForm((f) => ({ ...f, remember: e.target.checked }))}
                />
                <span>Remember this device</span>
              </label>
              <a href="/admin/forgot-password" className="ad-login-forgot">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              className="ad-login-submit"
              disabled={loading}
            >
              {loading ? (
                "Signing in…"
              ) : (
                <>
                  <span>Sign in</span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
