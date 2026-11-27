import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  completePasswordReset,
  getCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  requestPasswordReset,
} from "../services/authService.js";
import { hasAccounts, loginAdmin } from "../services/adminService.js";

/* =====================================================================
   LoginPage.jsx  –  LaundryGo Unified Login  (auto role detection)

   Role is detected from what the user types — no selector needed:

     email.staff      →  Staff    (redirects to /staff/dashboard)
     ST-001.staff     →  Staff    (redirects to /staff/dashboard)
     email.owner      →  Owner    (redirects to /admin/dashboard)
     OW-001.owner     →  Owner    (redirects to /admin/dashboard)
     email@...        →  Customer (redirects to /dashboard)
     09XXXXXXXXX      →  Customer (redirects to /dashboard)

   The staff/owner suffix selects the login flow and is stripped before
   authentication. adminService matches work email or generated staff ID.
   ===================================================================== */

/* ── Regex helpers ── */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;
const STAFF_ID_RE = /^(ST|OW)-\d+$/i;

/**
 * Normalize identifier for the auth service call.
 * Emails are lowercased; phone digits are stripped of formatting.
 */
function normalizeIdentifier(raw) {
  const v = raw.trim();
  if (v.includes("@")) return v.toLowerCase();
  const digits = v.replace(/[\s()-]/g, "");
  if (digits.startsWith("+63")) return "0" + digits.slice(3);
  return digits || v.toLowerCase();
}

/** Validation — role-aware */
function validateForm(raw, password, role) {
  const e = {};
  const v = raw.trim();

  if (!v) {
    e.identifier = "Enter your email, phone number, or staff ID.";
  } else if (role === "customer") {
    const norm = normalizeIdentifier(v);
    if (!EMAIL_RE.test(norm) && !PHONE_RE.test(norm))
      e.identifier = "Enter a valid email or phone number (09XXXXXXXXX).";
  } else {
    // Staff and owner: accept any email OR a staff ID like ST-001 / OW-001
    const bare = normalizeIdentifier(v);
    if (!EMAIL_RE.test(bare) && !STAFF_ID_RE.test(bare))
      e.identifier = "Enter your work email (e.g. earl@laundry.staff) or staff ID (ST-001).";
  }

  if (!password) e.password = "Enter your password.";
  return e;
}

/* =====================================================================
   Component
   ===================================================================== */
export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  const [form,         setForm]         = useState({ identifier: "", password: "" });
  const [role,         setRole]         = useState("customer"); // "customer" | "staff" | "owner"
  const [remember,     setRemember]     = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched,      setTouched]      = useState({});
  const [submitted,    setSubmitted]    = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [notice,       setNotice]       = useState(null);
  const [heroFailed,   setHeroFailed]   = useState(false);
  const [user,         setUser]         = useState(null);
  const [hasAdminAccounts] = useState(() => hasAccounts());

  /* Password-reset flow (customers only) */
  const [forgotStep,  setForgotStep]  = useState(null);
  const [resetForm,   setResetForm]   = useState({
    identifier: "", channel: "email", code: "", password: "", confirm: "",
  });
  const [resetErrors, setResetErrors] = useState({});

  const isStaff    = role === "staff";
  const isOwner    = role === "owner";
  const isCustomer = role === "customer";

  /* Check whether customer is already logged in */
  useEffect(() => {
    let active = true;
    getCurrentCustomer()
      .then((acct) => { if (active && acct) setUser(acct); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const errors  = useMemo(() => validateForm(form.identifier, form.password, role), [form, role]);
  const showErr = (field) => (touched[field] || submitted) && errors[field];
  const blur    = (field) => () => setTouched((t) => ({ ...t, [field]: true }));
  const set     = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setNotice(null);
  };

  /* ── Login ── */
  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice(null);
    if (Object.keys(errors).length) return;

    const id   = normalizeIdentifier(form.identifier);

    setLoading(true);
    try {
      if (role === "customer") {
        const account  = await loginCustomer(id, form.password, remember);
        const customer = { ...account, id: String(account.id) };
        setUser(customer);
        if (onLogin) onLogin(customer);
        navigate("/dashboard");
      } else {
        // Staff / Owner — use adminService (localStorage-backed)
        const result = await loginAdmin(id, form.password, remember);
        if (!result.ok) {
          setNotice({ type: "error", text: result.error || "Wrong username or password." });
        } else {
          // owner → admin dashboard, staff → staff workspace
          const accountRole = result.account?.role;
          const dest = accountRole === "owner" ? "/admin/dashboard" : "/staff/dashboard";
          navigate(dest);
        }
      }
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Login failed. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  /* ── Customer logout ── */
  async function handleLogout() {
    setLoading(true);
    try {
      await logoutCustomer();
      setUser(null);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  /* ── Password reset (customers only) ── */
  function startPasswordReset() {
    setResetForm({ identifier: form.identifier, channel: "email", code: "", password: "", confirm: "" });
    setResetErrors({});
    setForgotStep("request");
    setNotice(null);
  }

  const setReset = (field) => (e) => {
    setResetForm((f) => ({ ...f, [field]: e.target.value }));
    setResetErrors((f) => ({ ...f, [field]: "" }));
    setNotice(null);
  };

  async function sendResetCode(e) {
    e.preventDefault();
    const id   = normalizeIdentifier(resetForm.identifier);
    const errs = {};
    if (!EMAIL_RE.test(id) && !PHONE_RE.test(id))
      errs.identifier = "Enter a valid email or Philippine mobile number.";
    else if (resetForm.channel === "email" && !EMAIL_RE.test(id))
      errs.identifier = "Enter the email on your account.";
    else if (resetForm.channel === "sms" && !PHONE_RE.test(id))
      errs.identifier = "Enter the mobile number on your account.";
    if (Object.keys(errs).length) { setResetErrors(errs); return; }

    setLoading(true);
    try {
      const result = await requestPasswordReset(id, resetForm.channel);
      setForgotStep("verify");
      setNotice({ type: "success", text: result.message });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function doReset(e) {
    e.preventDefault();
    const errs = {};
    if (!/^\d{6}$/.test(resetForm.code))
      errs.code = "Enter the 6-digit code.";
    if (resetForm.password.length < 8
      || !/[a-z]/.test(resetForm.password)
      || !/[A-Z]/.test(resetForm.password)
      || !/\d/.test(resetForm.password))
      errs.password = "Use at least 8 characters with upper case, lower case and a number.";
    if (resetForm.confirm !== resetForm.password)
      errs.confirm = "Passwords do not match.";
    if (Object.keys(errs).length) { setResetErrors(errs); return; }

    setLoading(true);
    try {
      const result = await completePasswordReset(
        normalizeIdentifier(resetForm.identifier),
        resetForm.channel,
        resetForm.code,
        resetForm.password,
      );
      setForgotStep(null);
      setForm((f) => ({ ...f, identifier: resetForm.identifier, password: "" }));
      setNotice({ type: "success", text: result.message });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  /* ── Dynamic UI text based on selected role ── */
  const roleBadge = isStaff
    ? { label: "Staff account", color: "#1b8a9f", bg: "#dff4f8" }
    : isOwner
    ? { label: "Owner account", color: "#7c3aed", bg: "#ece6ff" }
    : null;

  const identifierPlaceholder = isStaff
    ? "Work email or ST-001"
    : isOwner
    ? "Work email or OW-001"
    : "Email or 09XXXXXXXXX";

  const subtitleText = forgotStep === "request"
    ? "Choose where to receive your verification code."
    : forgotStep === "verify"
    ? `Enter the code sent by ${resetForm.channel === "email" ? "email" : "SMS"} and set a new password.`
    : isStaff
    ? "Sign in with your staff credentials."
    : isOwner
    ? "Sign in with your owner credentials."
    : "Sign in to manage your laundry.";

  /* ── Render ── */
  return (
    <div className="lg-login">
      <style>{css}</style>

      <div className="lg-shell">
        {/* Hero banner */}
        <div className="lg-hero">
          {!heroFailed && (
            <img
              className="lg-hero-photo"
              src="/images/login-hero.jpg"
              alt=""
              onError={() => setHeroFailed(true)}
            />
          )}
          {BUBBLES.map((b, i) => (
            <span key={i} className="lg-bubble"
              style={{ left: b.left, top: b.top, width: b.size, height: b.size }} />
          ))}
          <div className="lg-hero-text">
            <div className="lg-hero-brand">LAUNDRYGO</div>
            <h1 className="lg-hero-title">Fresh Clothes.<br />Easy Tracking.</h1>
          </div>
          <svg className="lg-wave" viewBox="0 0 370 30" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 18C60 0 120 34 190 18S320 4 370 20V30H0Z" />
          </svg>
        </div>

        {/* Logo */}
        <div className="lg-logo-card"><LogoIcon /></div>

        {/* Already logged in */}
        {user ? (
          <div className="lg-card welcome">
            <p className="welcome-name">
              Welcome back, <strong>{user.name?.split(" ")[0]}</strong>!
            </p>
            {notice && (
              <div className={"notice " + notice.type} role="alert">{notice.text}</div>
            )}
            <button type="button" className="btn" style={{ marginTop: 14 }}
              onClick={() => navigate("/dashboard")}>
              Go to dashboard
            </button>
            <button type="button" className="btn-ghost" onClick={handleLogout} disabled={loading}>
              {loading ? "Please wait…" : "Sign out"}
            </button>
          </div>
        ) : (
          <>
            <h2 className="lg-title">
              {forgotStep ? "Reset your password" : "Welcome to LaundryGo"}
            </h2>
            <p className="lg-subtitle">{subtitleText}</p>

            {/* Password reset flow */}
            {forgotStep ? (
              <form onSubmit={forgotStep === "request" ? sendResetCode : doReset} noValidate>
                <div className="lg-card">
                  {notice && (
                    <div className={"notice " + notice.type} role="alert">{notice.text}</div>
                  )}
                  {forgotStep === "request" ? (
                    <>
                      <Field
                        id="reset-id" icon={<MailIcon />} error={resetErrors.identifier}
                        type="text" placeholder="Email or phone number" autoComplete="username"
                        value={resetForm.identifier} onChange={setReset("identifier")}
                      />
                      <fieldset className="reset-channel">
                        <legend>Send code by</legend>
                        <label className="reset-option">
                          <input type="radio" name="rc" value="email"
                            checked={resetForm.channel === "email"} onChange={setReset("channel")} />
                          Email
                        </label>
                        <label className="reset-option">
                          <input type="radio" name="rc" value="sms"
                            checked={resetForm.channel === "sms"} onChange={setReset("channel")} />
                          SMS
                        </label>
                      </fieldset>
                    </>
                  ) : (
                    <>
                      <Field id="reset-code" icon={<LockIcon />} error={resetErrors.code}
                        type="text" inputMode="numeric" autoComplete="one-time-code"
                        placeholder="6-digit code" maxLength={6}
                        value={resetForm.code} onChange={setReset("code")} />
                      <Field id="reset-pw" icon={<LockIcon />} error={resetErrors.password}
                        type="password" autoComplete="new-password" placeholder="New password" maxLength={64}
                        value={resetForm.password} onChange={setReset("password")} />
                      <Field id="reset-confirm" icon={<LockIcon />} error={resetErrors.confirm}
                        type="password" autoComplete="new-password" placeholder="Confirm new password" maxLength={64}
                        value={resetForm.confirm} onChange={setReset("confirm")} />
                    </>
                  )}
                </div>
                <button className="btn" type="submit" disabled={loading}>
                  {loading ? "Please wait…"
                    : forgotStep === "request" ? "Send code" : "Reset password"}
                </button>
                <p className="switch">
                  <button type="button" className="link"
                    onClick={() => { setForgotStep(null); setNotice(null); }}>
                    Back to sign in
                  </button>
                </p>
              </form>
            ) : (
              /* Normal login form */
              <form onSubmit={handleSubmit} noValidate>
                <div className="lg-card">
                  {notice && (
                    <div className={"notice " + notice.type} role="alert">{notice.text}</div>
                  )}

                  {/* Role selector tabs */}
                  <div className="role-tabs" role="group" aria-label="Sign in as">
                    {[
                      { key: "customer", label: "Customer" },
                      { key: "staff",    label: "Staff"    },
                      { key: "owner",    label: "Owner"    },
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        className={"role-tab" + (role === key ? " active" : "")}
                        onClick={() => {
                          setRole(key);
                          setForm(f => ({ ...f, identifier: "" }));
                          setTouched({});
                          setSubmitted(false);
                          setNotice(null);
                        }}
                      >
                        {key === "owner" && <ShieldIcon />}
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Identifier field */}
                  <div className="field">
                    <div className="field-label-row">
                      <label htmlFor="identifier" className="field-label">
                        {isCustomer ? "Email or phone number" : "Work email or staff ID"}
                      </label>
                      {roleBadge && (
                        <span
                          className="role-badge"
                          style={{ color: roleBadge.color, background: roleBadge.bg }}
                        >
                          {(isStaff || isOwner) && <ShieldIcon />}
                          {roleBadge.label}
                        </span>
                      )}
                    </div>
                    <div className={"input-wrap" + (showErr("identifier") ? " has-error" : "")}>
                      <span className="input-icon">
                        {isCustomer ? <MailIcon /> : <UserIcon />}
                      </span>
                      <input
                        id="identifier"
                        type="text"
                        inputMode={isCustomer ? "email" : "text"}
                        autoCapitalize="none"
                        autoComplete="username"
                        spellCheck={false}
                        placeholder={identifierPlaceholder}
                        maxLength={100}
                        value={form.identifier}
                        onChange={set("identifier")}
                        onBlur={blur("identifier")}
                        aria-invalid={!!showErr("identifier")}
                        aria-describedby={showErr("identifier") ? "id-err" : "id-hint"}
                      />
                    </div>
                    {showErr("identifier") ? (
                      <p className="error-text" id="id-err" role="alert">
                        {errors.identifier}
                      </p>
                    ) : (
                      <p className="field-hint" id="id-hint">
                        {isCustomer
                          ? "Use the email or phone number you registered with."
                          : isStaff
                          ? "Enter your work email (e.g. earl@laundry.staff) or staff ID."
                          : "Enter your owner email (e.g. earl@laundry.owner) or staff ID."}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <Field
                    id="password"
                    icon={<LockIcon />}
                    label="Password"
                    error={showErr("password")}
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    autoComplete="current-password"
                    maxLength={64}
                    value={form.password}
                    onChange={set("password")}
                    onBlur={blur("password")}
                    right={
                      <button type="button" className="eye"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((s) => !s)}>
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    }
                  />

                  {/* Remember me + forgot */}
                  <div className="row">
                    <label className="check">
                      <input type="checkbox" checked={remember}
                        onChange={(e) => setRemember(e.target.checked)} />
                      Remember me
                    </label>
                    {isCustomer && (
                      <button type="button" className="link" onClick={startPasswordReset}>
                        Forgot password?
                      </button>
                    )}
                  </div>
                </div>

                <button className="btn" type="submit" disabled={loading}>
                  {loading ? "Signing in…" : "Sign in"}
                </button>

                {/* Social login — customers only */}
                {isCustomer && (
                  <>
                    <div className="or">OR</div>
                    <div className="social">
                      {[
                        { name: "Google",   icon: <GoogleIcon /> },
                        { name: "Facebook", icon: <FacebookIcon /> },
                        { name: "Apple",    icon: <AppleIcon /> },
                      ].map(({ name, icon }) => (
                        <button key={name} type="button" aria-label={"Continue with " + name}
                          onClick={() => setNotice({ type: "info", text: name + " sign-in is not available yet." })}>
                          {icon}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Register link — customers only */}
                {isCustomer && (
                  <p className="switch">
                    Don't have an account?{" "}
                    <button type="button" className="link" onClick={() => navigate("/register")}>
                      Sign up
                    </button>
                  </p>
                )}
                {!hasAdminAccounts && (
                  <p className="switch">
                    First time setting up staff/admin?{" "}
                    <button type="button" className="link" onClick={() => navigate("/admin/users")}>
                      Set up owner account
                    </button>
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   Sub-components
   ===================================================================== */

function Field({ id, icon, label, error, right, ...inputProps }) {
  return (
    <div className="field">
      {label && <label htmlFor={id} className="field-label">{label}</label>}
      <div className={"input-wrap" + (error ? " has-error" : "")}>
        {icon && <span className="input-icon">{icon}</span>}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-err" : undefined}
          {...inputProps}
        />
        {right}
      </div>
      {error && (
        <p className="error-text" id={id + "-err"} role="alert">{error}</p>
      )}
    </div>
  );
}

/* =====================================================================
   Constants
   ===================================================================== */

const BUBBLES = [
  { left: "6%",  top: "16%", size: 16 },
  { left: "40%", top: "8%",  size: 30 },
  { left: "5%",  top: "76%", size: 26 },
  { left: "20%", top: "88%", size: 14 },
  { left: "36%", top: "78%", size: 32 },
];

/* =====================================================================
   Icons
   ===================================================================== */

const SVG = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
};

const UserIcon     = () => <svg {...SVG}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>;
const MailIcon     = () => <svg {...SVG}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>;
const LockIcon     = () => <svg {...SVG}><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>;
const EyeIcon      = () => <svg {...SVG}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
const EyeOffIcon   = () => <svg {...SVG}><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1" /><path d="M9.9 9.9a3 3 0 004.2 4.2" /></svg>;
const ShieldIcon   = () => <svg {...SVG} width="13" height="13" style={{flexShrink:0}}><path d="M12 2l8 3v6c0 5-8 10-8 10S4 16 4 11V5l8-3z" /></svg>;
const GoogleIcon   = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);
const FacebookIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#1877F2" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/>
  </svg>
);
const AppleIcon    = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#000" d="M16.37 12.63c-.03-2.55 2.08-3.78 2.18-3.84-1.19-1.74-3.04-1.98-3.7-2-1.57-.16-3.07.93-3.87.93-.8 0-2.03-.91-3.34-.89-1.72.03-3.3 1-4.18 2.54-1.78 3.09-.46 7.66 1.28 10.17.85 1.23 1.86 2.6 3.19 2.55 1.28-.05 1.76-.83 3.31-.83 1.54 0 1.98.83 3.33.8 1.38-.02 2.25-1.25 3.09-2.48.97-1.42 1.37-2.8 1.4-2.87-.03-.01-2.68-1.03-2.71-4.08zM13.83 4.9c.7-.85 1.18-2.03 1.05-3.2-1.01.04-2.24.67-2.97 1.52-.65.75-1.22 1.95-1.07 3.1 1.13.09 2.28-.57 2.99-1.42z"/>
  </svg>
);
const LogoIcon     = () => (
  <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="lgLg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4fc7da"/>
        <stop offset="1" stopColor="#1b8a9f"/>
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="16" stroke="url(#lgLg)" strokeWidth="2.6"/>
    <circle cx="20" cy="20" r="9"  stroke="url(#lgLg)" strokeWidth="2.6"/>
    <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgLg)" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f"/>
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f"/>
  </svg>
);

/* =====================================================================
   CSS
   ===================================================================== */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-login, .lg-login * { box-sizing: border-box; }
.lg-login h1, .lg-login h2, .lg-login p { margin: 0; }
.lg-login button { font-family: inherit; cursor: pointer; }

.lg-login {
  --teal:      #36b4c8;
  --teal-dark: #1b8a9f;
  --teal-text: #2394a8;
  --navy:      #0d1b4a;
  --muted:     #8a9bb5;
  --bg:        #e6f8fb;
  --field:     #f1fbfd;
  --line:      #d4eff5;
  --danger:    #d93a4a;

  min-height: 100vh;
  background: #dff3f7;
  display: flex;
  justify-content: center;
  font-family: "Inter", sans-serif;
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}

.lg-shell {
  width: 100%;
  max-width: 430px;
  min-height: 100vh;
  background: var(--bg);
  overflow: hidden;
  padding-bottom: 32px;
}

@media (min-width: 600px) {
  .lg-login  { align-items: center; padding: 32px 0; }
  .lg-shell  { min-height: 0; border-radius: 32px; box-shadow: 0 24px 60px rgba(13,27,74,.18); }
}

/* ── Hero ── */
.lg-hero {
  position: relative;
  height: 215px;
  background: linear-gradient(135deg, #1f98ad 0%, #35b4c8 100%);
  overflow: hidden;
}
.lg-hero-photo {
  position: absolute; right: 0; top: 0; width: 64%; height: 100%;
  object-fit: cover; object-position: center top;
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 40%);
  mask-image: linear-gradient(to right, transparent 0, #000 40%);
}
.lg-hero-text  { position: absolute; left: 22px; top: 54px; color: #fff; }
.lg-hero-brand { font-size: 10px; font-weight: 600; letter-spacing: .18em; opacity: .9; }
.lg-hero-title { margin-top: 8px; font-size: 25px; line-height: 1.15; font-weight: 800; }
.lg-bubble {
  position: absolute; border-radius: 50%;
  border: 1.5px solid rgba(255,255,255,.55);
  background: rgba(255,255,255,.18);
}
.lg-wave {
  position: absolute; left: 0; bottom: -1px;
  width: 100%; height: 30px; display: block; fill: var(--bg);
}

/* ── Logo ── */
.lg-logo-card {
  width: 56px; height: 56px; margin: 22px auto 0;
  border-radius: 16px; background: #fff;
  display: grid; place-items: center;
  box-shadow: 0 6px 18px rgba(13,27,74,.08);
}

/* ── Titles ── */
.lg-title    { margin-top: 18px; text-align: center; font-size: 22px; font-weight: 800; letter-spacing: -.01em; }
.lg-subtitle { margin-top: 7px; text-align: center; font-size: 13px; color: var(--muted); padding: 0 20px; }

/* ── Form card ── */
.lg-card {
  margin: 20px 16px 0;
  background: #fff;
  border-radius: 24px;
  padding: 18px;
  box-shadow: 0 10px 30px rgba(13,27,74,.06);
}
.lg-card .field + .field { margin-top: 12px; }
.welcome      { text-align: center; }
.welcome-name { font-size: 16px; }

/* ── Field ── */
.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.field-label {
  font-size: 11.5px;
  font-weight: 700;
  color: #52627f;
}
.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .02em;
  transition: background .2s ease, color .2s ease;
}
.role-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
  background: #f1f5f9;
  border-radius: 10px;
  padding: 4px;
}
.role-tab {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px 4px;
  border: none;
  border-radius: 7px;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: background .15s, color .15s, box-shadow .15s;
}
.role-tab.active {
  background: #fff;
  color: #1b8a9f;
  box-shadow: 0 1px 4px rgba(0,0,0,.1);
}
.role-tab svg { width: 13px; height: 13px; }
.field-hint {
  margin: 5px 2px 0;
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.4;
}

.input-wrap {
  position: relative; display: flex; align-items: center; height: 52px;
  background: var(--field); border: 1.5px solid var(--line); border-radius: 16px;
  transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
}
.input-wrap:focus-within {
  border-color: var(--teal); background: #fff;
  box-shadow: 0 0 0 4px rgba(54,180,200,.15);
}
.input-wrap.has-error { border-color: var(--danger); }
.input-wrap.has-error:focus-within { box-shadow: 0 0 0 4px rgba(217,58,74,.12); }
.input-icon {
  position: absolute; left: 14px;
  display: grid; color: #9bb3c2; pointer-events: none;
}
.input-wrap input {
  flex: 1; width: 100%; height: 100%; border: 0; outline: none; background: transparent;
  padding: 0 46px 0 44px; font: inherit; font-size: 14.5px;
  color: var(--navy); border-radius: 16px;
}
.input-wrap input::placeholder { color: #8da3b8; }
.eye {
  position: absolute; right: 8px; width: 36px; height: 36px;
  border: 0; background: none; color: #8da3b8;
  display: grid; place-items: center; cursor: pointer;
}
.eye:hover { color: var(--teal-dark); }
.error-text {
  margin: 6px 2px 0; font-size: 12px; color: var(--danger);
  display: flex; align-items: center; gap: 3px;
}
.error-text::before { content: "⚠"; font-size: 11px; }

/* ── Remember + forgot row ── */
.row {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 12px; gap: 10px; flex-wrap: wrap;
}
.check {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 12px; color: #52627f; cursor: pointer;
}
.check input {
  appearance: none; -webkit-appearance: none;
  width: 18px; height: 18px; margin: 0;
  border: 1.5px solid var(--line); border-radius: 5px; background: #fff;
  display: grid; place-items: center; cursor: pointer;
  transition: background .15s, border-color .15s;
}
.check input:checked { background: var(--teal); border-color: var(--teal); }
.check input:checked::after {
  content: ""; width: 4px; height: 8px; margin-top: -2px;
  border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg);
}

/* ── Buttons ── */
.btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: calc(100% - 32px); margin: 16px 16px 0;
  height: 50px; border: 0; border-radius: 16px;
  background: var(--teal); color: #fff; font: inherit;
  font-size: 15px; font-weight: 700; letter-spacing: .03em;
  cursor: pointer; box-shadow: 0 10px 22px rgba(54,180,200,.35);
  transition: transform .15s ease, box-shadow .15s ease, opacity .15s ease;
}
.btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 14px 26px rgba(54,180,200,.42);
}
.btn:disabled { opacity: .65; cursor: not-allowed; }

.btn-ghost {
  display: block; width: calc(100% - 32px); margin: 10px 16px 0;
  height: 42px; border: 1.5px solid var(--line); border-radius: 14px;
  background: #fff; color: var(--navy); font: inherit;
  font-size: 13.5px; font-weight: 600; cursor: pointer;
  transition: border-color .15s ease;
}
.btn-ghost:hover { border-color: var(--teal); }
.btn-ghost:disabled { opacity: .6; cursor: not-allowed; }

/* ── OR divider ── */
.or {
  margin: 18px 16px 0; text-align: center;
  font-size: 11.5px; font-weight: 700; color: var(--muted); letter-spacing: .08em;
  position: relative;
}
.or::before, .or::after {
  content: ""; position: absolute; top: 50%;
  width: calc(50% - 24px); height: 1px; background: var(--line);
}
.or::before { left: 0; }
.or::after  { right: 0; }

/* ── Social ── */
.social {
  display: flex; justify-content: center; gap: 12px; margin: 14px 16px 0;
}
.social button {
  width: 52px; height: 52px; border-radius: 14px;
  border: 1.5px solid var(--line); background: #fff;
  display: grid; place-items: center; cursor: pointer;
  transition: border-color .15s ease, transform .15s ease;
}
.social button:hover { border-color: var(--teal); transform: translateY(-1px); }

/* ── Switch / notices ── */
.switch {
  margin: 14px 16px 0; text-align: center;
  font-size: 13px; color: var(--muted);
}
.link {
  background: none; border: 0; padding: 0 2px; font: inherit;
  font-weight: 700; color: var(--teal-text); cursor: pointer;
}
.link:hover { text-decoration: underline; }

.notice {
  margin-bottom: 14px; padding: 11px 14px;
  border-radius: 12px; font-size: 13px; line-height: 1.4;
}
.notice.error   { background: #fdecee; color: #b3283a; }
.notice.success { background: #e3f7ee; color: #1b7a50; }
.notice.info    { background: #e8f4fb; color: #1d5f86; }

/* ── Password reset ── */
.reset-channel {
  display: flex; gap: 18px; margin-top: 14px; padding: 0; border: 0;
}
.reset-channel legend {
  margin-bottom: 8px; font-size: 12px;
  font-weight: 700; color: #52627f;
}
.reset-option {
  display: flex; align-items: center; gap: 7px;
  font-size: 13px; color: #52627f; cursor: pointer;
}
.reset-option input { accent-color: var(--teal); }
`;
