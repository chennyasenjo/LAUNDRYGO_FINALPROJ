import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  completePasswordReset,
  getCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  requestPasswordReset,
} from "../../services/authService.js";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [form, setForm] = useState({ name: "", identifier: "", password: "", confirm: "" });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);
  const [user, setUser] = useState(null);
  const [forgotStep, setForgotStep] = useState(null);
  const [resetForm, setResetForm] = useState({
    identifier: "",
    channel: "email",
    code: "",
    password: "",
    confirm: "",
  });
  const [resetErrors, setResetErrors] = useState({});

  useEffect(() => {
    let active = true;
    getCurrentCustomer()
      .then((account) => {
        if (active) setUser(account);
      })
      .catch((error) => {
        if (active) setNotice({ type: "error", text: error.message });
      });
    return () => {
      active = false;
    };
  }, []);

  const errors = useMemo(() => validate(mode, form), [mode, form]);
  const showError = (field) => (touched[field] || submitted) && errors[field];

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setNotice(null);
  };
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  function switchMode(next) {
    setMode(next);
    setForm({ name: "", identifier: "", password: "", confirm: "" });
    setTouched({});
    setSubmitted(false);
    setNotice(null);
    setShowPassword(false);
  }

  /* ---------- Authenticate against the customer API ---------- */
  async function login() {
    const id = normalizeId(form.identifier);
    const account = await loginCustomer(id, form.password, remember);
    const customer = { ...account, id: String(account.id) };
    setUser(customer);
    if (onLogin) onLogin(customer);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice(null);

    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await login();
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  function startPasswordReset() {
    setResetForm({
      identifier: form.identifier,
      channel: "email",
      code: "",
      password: "",
      confirm: "",
    });
    setResetErrors({});
    setForgotStep("request");
    setNotice(null);
  }

  const updateReset = (field) => (event) => {
    setResetForm((current) => ({ ...current, [field]: event.target.value }));
    setResetErrors((current) => ({ ...current, [field]: "" }));
    setNotice(null);
  };

  async function sendResetCode(event) {
    event.preventDefault();
    const identifier = normalizeId(resetForm.identifier);
    const isEmail = EMAIL_RE.test(identifier);
    const isPhone = PHONE_RE.test(identifier);
    const errors = {};
    if (!isEmail && !isPhone) errors.identifier = "Enter a valid email address or Philippine mobile number.";
    else if (resetForm.channel === "email" && !isEmail) errors.identifier = "Enter the email address on your account.";
    else if (resetForm.channel === "sms" && !isPhone) errors.identifier = "Enter the mobile number on your account.";
    if (Object.keys(errors).length) {
      setResetErrors(errors);
      return;
    }

    setLoading(true);
    setNotice(null);
    try {
      const result = await requestPasswordReset(identifier, resetForm.channel);
      setForgotStep("verify");
      setNotice({ type: "success", text: result.message });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    const errors = {};
    if (!/^\d{6}$/.test(resetForm.code)) errors.code = "Enter the 6-digit code.";
    if (resetForm.password.length < 8
      || !/[a-z]/.test(resetForm.password)
      || !/[A-Z]/.test(resetForm.password)
      || !/\d/.test(resetForm.password)) {
      errors.password = "Use at least 8 characters with upper case, lower case and a number.";
    }
    if (resetForm.confirm !== resetForm.password) errors.confirm = "Passwords do not match.";
    if (Object.keys(errors).length) {
      setResetErrors(errors);
      return;
    }

    setLoading(true);
    setNotice(null);
    try {
      const result = await completePasswordReset(
        normalizeId(resetForm.identifier),
        resetForm.channel,
        resetForm.code,
        resetForm.password,
      );
      setForgotStep(null);
      setForm({ name: "", identifier: resetForm.identifier, password: "", confirm: "" });
      setResetForm({ identifier: "", channel: "email", code: "", password: "", confirm: "" });
      setNotice({ type: "success", text: result.message });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    setLoading(true);
    try {
      await logoutCustomer();
      setUser(null);
      setForgotStep(null);
      switchMode("login");
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  const isSignup = mode === "signup";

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
          {bubbles.map((b, i) => (
            <span
              key={i}
              className="lg-bubble"
              style={{ left: b.left, top: b.top, width: b.size, height: b.size }}
            />
          ))}
          <div className="lg-hero-text">
            <div className="lg-hero-brand">LAUNDRYGO</div>
            <h1 className="lg-hero-title">
              Fresh Clothes.
              <br />
              Easy Tracking.
            </h1>
          </div>
          <svg className="lg-wave" viewBox="0 0 370 30" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 18C60 0 120 34 190 18S320 4 370 20V30H0Z" />
          </svg>
        </div>

        {/* Logo */}
        <div className="lg-logo-card">
          <LogoIcon />
        </div>

        {user ? (
          /* ---------- Logged in view ---------- */
          <div className="welcome">
            <h2>Welcome back, {user.name.split(" ")[0]}!</h2>
            <p>You are logged in as {user.id}.</p>
            {notice && <div className={"notice " + notice.type} role="alert">{notice.text}</div>}
            <button type="button" className="btn" style={{ width: "100%", margin: "20px 0 0" }} onClick={logout}>
              Log out
            </button>
          </div>
        ) : (
          <>
            <h2 className="lg-title">
              {forgotStep ? "Reset your password" : isSignup ? "Create your account" : "Welcome to LaundryGo"}
            </h2>
            <p className="lg-subtitle">
              {forgotStep === "request"
                ? "Choose where to receive your verification code."
                : forgotStep === "verify"
                  ? `Enter the code sent by ${resetForm.channel === "email" ? "email" : "SMS"} and choose a new password.`
                  : isSignup
                ? "Sign up to start booking your laundry."
                : "Sign in to manage your laundry with ease."}
            </p>

            {forgotStep ? (
              <form onSubmit={forgotStep === "request" ? sendResetCode : resetPassword} noValidate>
                <div className="lg-card">
                  {notice && <div className={"notice " + notice.type} role="alert">{notice.text}</div>}
                  {forgotStep === "request" ? (
                    <>
                      <Field
                        id="reset-identifier"
                        icon={<MailIcon />}
                        error={resetErrors.identifier}
                        type="text"
                        placeholder="Email or phone number"
                        aria-label="Email or phone number"
                        autoComplete="username"
                        value={resetForm.identifier}
                        onChange={updateReset("identifier")}
                      />
                      <fieldset className="reset-channel">
                        <legend>Send verification code by</legend>
                        <label className="reset-option">
                          <input
                            type="radio"
                            name="reset-channel"
                            value="email"
                            checked={resetForm.channel === "email"}
                            onChange={updateReset("channel")}
                          />
                          Email
                        </label>
                        <label className="reset-option">
                          <input
                            type="radio"
                            name="reset-channel"
                            value="sms"
                            checked={resetForm.channel === "sms"}
                            onChange={updateReset("channel")}
                          />
                          SMS
                        </label>
                      </fieldset>
                    </>
                  ) : (
                    <>
                      <p className="reset-destination">
                        Verification method: {resetForm.channel === "email" ? "Email" : "SMS"}
                      </p>
                      <Field
                        id="reset-code"
                        icon={<LockIcon />}
                        error={resetErrors.code}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="6-digit verification code"
                        aria-label="6-digit verification code"
                        maxLength={6}
                        value={resetForm.code}
                        onChange={updateReset("code")}
                      />
                      <Field
                        id="reset-password"
                        icon={<LockIcon />}
                        error={resetErrors.password}
                        type="password"
                        autoComplete="new-password"
                        placeholder="New password"
                        aria-label="New password"
                        maxLength={64}
                        value={resetForm.password}
                        onChange={updateReset("password")}
                      />
                      <Field
                        id="reset-confirm"
                        icon={<LockIcon />}
                        error={resetErrors.confirm}
                        type="password"
                        autoComplete="new-password"
                        placeholder="Confirm new password"
                        aria-label="Confirm new password"
                        maxLength={64}
                        value={resetForm.confirm}
                        onChange={updateReset("confirm")}
                      />
                    </>
                  )}
                </div>
                <button className="btn" type="submit" disabled={loading}>
                  {loading ? "Please wait..." : forgotStep === "request" ? "Send verification code" : "Reset password"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="lg-card">
                  {notice && (
                    <div className={"notice " + notice.type} role="alert">
                      {notice.text}
                    </div>
                  )}

                {isSignup && (
                  <Field
                    id="name"
                    icon={<UserIcon />}
                    error={showError("name")}
                    type="text"
                    placeholder="Full name"
                    aria-label="Full name"
                    autoComplete="name"
                    maxLength={60}
                    value={form.name}
                    onChange={update("name")}
                    onBlur={blur("name")}
                  />
                )}

                <Field
                  id="identifier"
                  icon={<MailIcon />}
                  error={showError("identifier")}
                  type="text"
                  inputMode="email"
                  autoCapitalize="none"
                  placeholder="Email or phone number"
                  aria-label="Email or phone number"
                  autoComplete="username"
                  maxLength={100}
                  value={form.identifier}
                  onChange={update("identifier")}
                  onBlur={blur("identifier")}
                />

                <Field
                  id="password"
                  icon={<LockIcon />}
                  error={showError("password")}
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  aria-label="Password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  maxLength={64}
                  value={form.password}
                  onChange={update("password")}
                  onBlur={blur("password")}
                  right={
                    <button
                      type="button"
                      className="eye"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  }
                />

                {isSignup && (
                  <>
                    <Field
                      id="confirm"
                      icon={<LockIcon />}
                      error={showError("confirm")}
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      aria-label="Confirm password"
                      autoComplete="new-password"
                      maxLength={64}
                      value={form.confirm}
                      onChange={update("confirm")}
                      onBlur={blur("confirm")}
                    />
                    <p className="hint">
                      Use at least 8 characters with upper case, lower case and a number.
                    </p>
                  </>
                )}

                {!isSignup && (
                  <div className="row">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      className="link"
                      onClick={startPasswordReset}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>

              <button className="btn" type="submit" disabled={loading}>
                {loading ? "Please wait..." : isSignup ? "Sign up" : "Log in"}
              </button>
              </form>
            )}

            {/* ---------- Social buttons ---------- */}
            {!isSignup && !forgotStep && (
              <>
                <div className="or">OR</div>
                <div className="social">
                  {[
                    { name: "Google", icon: <GoogleIcon /> },
                    { name: "Facebook", icon: <FacebookIcon /> },
                    { name: "Apple", icon: <AppleIcon /> },
                  ].map(({ name, icon }) => (
                    <button
                      key={name}
                      type="button"
                      aria-label={"Continue with " + name}
                      onClick={() =>
                        setNotice({ type: "info", text: name + " sign-in is not available yet." })
                      }
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* ---------- Switch between log in and sign up ---------- */}
            <p className="switch">
              {forgotStep ? "Remembered your password?" : isSignup ? "Already have an account?" : "Don't have an account?"}
              <button
                type="button"
                className="link"
                onClick={() => {
                  if (forgotStep) {
                    setForgotStep(null);
                    setNotice(null);
                  } else {
                    isSignup ? switchMode("login") : navigate("/register");
                  }
                }}
              >
                {forgotStep ? "Back to sign in" : isSignup ? "Log in" : "Sign up"}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Small JSX pieces ---------- */

function Field({ id, icon, error, right, ...inputProps }) {
  return (
    <div className="field">
      <div className={"input-wrap" + (error ? " has-error" : "")}>
        <span className="input-icon">{icon}</span>
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          {...inputProps}
        />
        {right}
      </div>
      {error && (
        <p className="error-text" id={id + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}

// Position and size of the bubbles in the banner
const bubbles = [
  { left: "6%", top: "16%", size: 16 },
  { left: "40%", top: "8%", size: 30 },
  { left: "5%", top: "76%", size: 26 },
  { left: "20%", top: "88%", size: 14 },
  { left: "36%", top: "78%", size: 32 },
];

/* ---------- Icons ---------- */

const stroke = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const UserIcon = () => (
  <svg {...stroke}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </svg>
);
const MailIcon = () => (
  <svg {...stroke}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </svg>
);
const LockIcon = () => (
  <svg {...stroke}>
    <rect x="4" y="11" width="16" height="10" rx="3" />
    <path d="M8 11V8a4 4 0 018 0v3" />
  </svg>
);
const EyeIcon = () => (
  <svg {...stroke}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOffIcon = () => (
  <svg {...stroke}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1" />
    <path d="M9.9 9.9a3 3 0 004.2 4.2" />
  </svg>
);
const GoogleIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);
const FacebookIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#1877F2" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
  </svg>
);
const AppleIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#000" d="M16.37 12.63c-.03-2.55 2.08-3.78 2.18-3.84-1.19-1.74-3.04-1.98-3.7-2-1.57-.16-3.07.93-3.87.93-.8 0-2.03-.91-3.34-.89-1.72.03-3.3 1-4.18 2.54-1.78 3.09-.46 7.66 1.28 10.17.85 1.23 1.86 2.6 3.19 2.55 1.28-.05 1.76-.83 3.31-.83 1.54 0 1.98.83 3.33.8 1.38-.02 2.25-1.25 3.09-2.48.97-1.42 1.37-2.8 1.4-2.87-.03-.01-2.68-1.03-2.71-4.08zM13.83 4.9c.7-.85 1.18-2.03 1.05-3.2-1.01.04-2.24.67-2.97 1.52-.65.75-1.22 1.95-1.07 3.1 1.13.09 2.28-.57 2.99-1.42z" />
  </svg>
);
const LogoIcon = () => (
  <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="lgLogo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4fc7da" />
        <stop offset="1" stopColor="#1b8a9f" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="16" stroke="url(#lgLogo)" strokeWidth="2.6" />
    <circle cx="20" cy="20" r="9" stroke="url(#lgLogo)" strokeWidth="2.6" />
    <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgLogo)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f" />
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f" />
  </svg>
);

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC  (checks, hashing, saving)        ║
   ╚═══════════════════════════════════════════════════╝ */

/* ---------- Settings ---------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;

/* ---------- Validation ---------- */

// Emails are lower case. Phone numbers lose spaces and dashes,
// and +639XXXXXXXXX becomes 09XXXXXXXXX.
function normalizeId(value) {
  const v = value.trim();
  if (v.includes("@")) return v.toLowerCase();
  const digits = v.replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? "0" + digits.slice(3) : digits;
}

function isValidId(value) {
  const id = normalizeId(value);
  return EMAIL_RE.test(id) || PHONE_RE.test(id);
}

function validate(mode, f) {
  const e = {};

  if (mode === "signup") {
    const name = f.name.trim();
    if (name.length < 2) e.name = "Please enter your full name.";
    else if (!/^[\p{L}\s.'-]+$/u.test(name))
      e.name = "Use letters, spaces, . ' or - only.";
  }

  if (!f.identifier.trim()) e.identifier = "Enter your email or phone number.";
  else if (!isValidId(f.identifier))
    e.identifier = "Enter a valid email or phone number (09XXXXXXXXX).";

  if (!f.password) e.password = "Enter your password.";
  else if (f.password.length < 8)
    e.password = "Password must be at least 8 characters.";
  else if (
    mode === "signup" &&
    !(/[a-z]/.test(f.password) && /[A-Z]/.test(f.password) && /\d/.test(f.password))
  )
    e.password = "Use upper case, lower case and a number.";

  if (mode === "signup") {
    if (!f.confirm) e.confirm = "Confirm your password.";
    else if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  }

  return e;
}

/* ---------- Password hashing (PBKDF2 + random salt) ----------
   The plain password is never saved. Only the salt and the
   hash are saved. */

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — CSS  (how it looks)                     ║
   ║  All rules are scoped to .lg-login                ║
   ╚═══════════════════════════════════════════════════╝ */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-login, .lg-login * { box-sizing: border-box; }
.lg-login h1, .lg-login h2, .lg-login p { margin: 0; }

.lg-login {
  --teal: #36b4c8;
  --teal-dark: #1b8a9f;
  --teal-text: #2394a8;
  --navy: #0d1b4a;
  --muted: #8a9bb5;
  --bg: #e6f8fb;
  --field: #f1fbfd;
  --line: #d4eff5;
  --danger: #d93a4a;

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
  padding-bottom: 28px;
}

@media (min-width: 600px) {
  .lg-login { align-items: center; padding: 32px 0; }
  .lg-shell { min-height: 0; border-radius: 32px; box-shadow: 0 24px 60px rgba(13, 27, 74, 0.18); }
}

/* ---------- Hero banner ---------- */
.lg-hero {
  position: relative;
  height: 215px;
  background: linear-gradient(135deg, #1f98ad 0%, #35b4c8 100%);
  overflow: hidden;
}
.lg-hero-photo {
  position: absolute;
  right: 0;
  top: 0;
  width: 64%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 40%);
  mask-image: linear-gradient(to right, transparent 0, #000 40%);
}
.lg-hero-text { position: absolute; left: 22px; top: 54px; color: #fff; }
.lg-hero-brand { font-size: 10px; font-weight: 600; letter-spacing: 0.18em; opacity: 0.9; }
.lg-hero-title { margin-top: 8px; font-size: 25px; line-height: 1.15; font-weight: 800; }
.lg-bubble {
  position: absolute;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.18);
}
.lg-wave { position: absolute; left: 0; bottom: -1px; width: 100%; height: 30px; display: block; fill: var(--bg); }

/* ---------- Logo + titles ---------- */
.lg-logo-card {
  width: 56px;
  height: 56px;
  margin: 22px auto 0;
  border-radius: 16px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 18px rgba(13, 27, 74, 0.08);
}
.lg-title { margin-top: 18px; text-align: center; font-size: 23px; font-weight: 800; letter-spacing: -0.01em; }
.lg-subtitle { margin-top: 8px; text-align: center; font-size: 13px; color: var(--muted); }

/* ---------- Form card ---------- */
.lg-card {
  margin: 24px 16px 0;
  background: #fff;
  border-radius: 28px;
  padding: 18px;
  box-shadow: 0 10px 30px rgba(13, 27, 74, 0.06);
}
.lg-card .field + .field { margin-top: 12px; }

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  height: 52px;
  background: var(--field);
  border: 1.5px solid var(--line);
  border-radius: 16px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}
.input-wrap:focus-within {
  border-color: var(--teal);
  background: #fff;
  box-shadow: 0 0 0 4px rgba(54, 180, 200, 0.15);
}
.input-wrap.has-error { border-color: var(--danger); }
.input-wrap.has-error:focus-within { box-shadow: 0 0 0 4px rgba(217, 58, 74, 0.12); }
.input-icon { position: absolute; left: 14px; display: grid; color: #9bb3c2; pointer-events: none; }
.input-wrap input {
  flex: 1;
  width: 100%;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
  padding: 0 46px 0 44px;
  font: inherit;
  font-size: 14.5px;
  color: var(--navy);
  border-radius: 16px;
}
.input-wrap input::placeholder { color: #8da3b8; }
.eye {
  position: absolute;
  right: 8px;
  width: 36px;
  height: 36px;
  border: 0;
  background: none;
  color: #8da3b8;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.eye:hover { color: var(--teal-dark); }
.error-text { margin: 6px 4px 0; font-size: 12px; color: var(--danger); }
.hint { margin: 10px 4px 0; font-size: 12px; color: var(--muted); }

.notice { margin-bottom: 14px; padding: 11px 14px; border-radius: 12px; font-size: 13px; line-height: 1.4; }
.notice.error { background: #fdecee; color: #b3283a; }
.notice.success { background: #e3f7ee; color: #1b7a50; }
.notice.info { background: #e8f4fb; color: #1d5f86; }
.reset-channel {
  display: flex;
  gap: 18px;
  margin: 16px 0 0;
  padding: 0;
  border: 0;
}
.reset-channel legend { margin-bottom: 8px; font-size: 12px; font-weight: 700; color: #52627f; }
.reset-option { display: flex; align-items: center; gap: 7px; font-size: 13px; color: #52627f; cursor: pointer; }
.reset-option input { accent-color: var(--teal-dark); }
.reset-destination { margin: 0 2px 14px !important; color: var(--muted); font-size: 13px; }

.row { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; }
.check { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #52627f; cursor: pointer; }
.check input {
  appearance: none;
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  margin: 0;
  border: 1.5px solid #b9d5de;
  border-radius: 6px;
  background: #fff;
  display: grid;
  place-content: center;
  cursor: pointer;
}
.check input:checked { background: var(--teal); border-color: var(--teal); }
.check input:checked::after {
  content: "";
  width: 5px;
  height: 9px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg) translate(-1px, -1px);
}
.link {
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--teal-text);
  cursor: pointer;
}
.link:hover { text-decoration: underline; }

/* ---------- Main button ---------- */
.btn {
  display: block;
  width: calc(100% - 32px);
  height: 54px;
  margin: 16px 16px 0;
  border: 0;
  border-radius: 18px;
  background: linear-gradient(180deg, #38b6ca 0%, #1b8a9f 100%);
  color: #fff;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 10px 22px rgba(27, 138, 159, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}
.btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 26px rgba(27, 138, 159, 0.42); }
.btn:disabled { opacity: 0.7; cursor: not-allowed; }

/* ---------- Social + switch ---------- */
.or {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 22px 32px 18px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #8da3b8;
}
.or::before, .or::after { content: ""; flex: 1; height: 1px; background: #cfe7ee; }
.social { display: flex; justify-content: center; gap: 12px; margin: 0 16px; }
.social button {
  flex: 1;
  max-width: 100px;
  height: 48px;
  border: 0;
  border-radius: 16px;
  background: #fff;
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: 0 3px 12px rgba(13, 27, 74, 0.08);
  transition: transform 0.15s ease;
}
.social button:hover { transform: translateY(-2px); }
.switch { margin-top: 16px; text-align: center; font-size: 13px; color: var(--muted); }
.switch .link { font-size: 13px; font-weight: 700; color: var(--teal-text); margin-left: 4px; }

/* ---------- Logged in view ---------- */
.welcome { margin: 24px 16px 0; background: #fff; border-radius: 28px; padding: 28px 20px; text-align: center; box-shadow: 0 10px 30px rgba(13, 27, 74, 0.06); }
.welcome h2 { font-size: 20px; font-weight: 800; }
.welcome p { margin-top: 8px; font-size: 13.5px; color: var(--muted); }
`;