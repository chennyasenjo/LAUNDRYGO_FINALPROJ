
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

/* =========================================================
   LAUNDRYGO — PROFESSIONAL UNIFIED LOGIN
   ========================================================= */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;
const STAFF_ID_RE = /^(ST|OW)-\d+$/i;

function normalizeIdentifier(raw) {
  const v = raw.trim();
  if (v.includes("@")) return v.toLowerCase();
  const digits = v.replace(/[\s()-]/g, "");
  if (digits.startsWith("+63")) return "0" + digits.slice(3);
  return digits || v.toLowerCase();
}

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
    const bare = normalizeIdentifier(v);
    if (!EMAIL_RE.test(bare) && !STAFF_ID_RE.test(bare))
      e.identifier = "Enter your work email or staff ID (ST-001 / OW-001).";
  }

  if (!password) e.password = "Enter your password.";
  return e;
}

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [role, setRole] = useState("customer");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [checkingCustomerSession, setCheckingCustomerSession] = useState(true);
  const [heroFailed, setHeroFailed] = useState(false);
  const [hasAdminAccounts] = useState(() => hasAccounts());

  const [forgotStep, setForgotStep] = useState(null);
  const [resetForm, setResetForm] = useState({
    identifier: "",
    channel: "email",
    code: "",
    password: "",
    confirm: "",
  });
  const [resetErrors, setResetErrors] = useState({});

  const isStaff = role === "staff";
  const isOwner = role === "owner";
  const isCustomer = role === "customer";

  useEffect(() => {
    let active = true;

    getCurrentCustomer()
      .then((acct) => {
        if (active) setCurrentCustomer(acct);
      })
      .catch((error) => {
        if (active) {
          setNotice({
            type: "error",
            text: error.message || "Unable to verify your sign-in session.",
          });
        }
      })
      .finally(() => {
        if (active) setCheckingCustomerSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const errors = useMemo(
    () => validateForm(form.identifier, form.password, role),
    [form, role]
  );

  const showErr = (field) => (touched[field] || submitted) && errors[field];

  const blur = (field) => () =>
    setTouched((t) => ({ ...t, [field]: true }));

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setNotice(null);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice(null);

    if (Object.keys(errors).length) return;

    const id = normalizeIdentifier(form.identifier);
    setLoading(true);

    try {
      if (role === "customer") {
        const account = await loginCustomer(id, form.password, remember);
        const customer = { ...account, id: String(account.id) };

        if (onLogin) onLogin(customer);
        navigate("/dashboard");
      } else {
        const result = await loginAdmin(id, form.password, remember);

        if (!result.ok) {
          setNotice({
            type: "error",
            text: result.error || "Wrong username or password.",
          });
        } else {
          const accountRole = result.account?.role;

          navigate(
            accountRole === "owner"
              ? "/admin/dashboard"
              : "/staff/dashboard"
          );
        }

      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err.message || "Login failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleCustomerSignOut() {
    setLoading(true);
    setNotice(null);

    try {
      await logoutCustomer();
      setCurrentCustomer(null);
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Unable to sign out. Please try again.",
      });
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

  const setReset = (field) => (e) => {
    setResetForm((f) => ({ ...f, [field]: e.target.value }));
    setResetErrors((f) => ({ ...f, [field]: "" }));
    setNotice(null);
  };

  async function sendResetCode(e) {
    e.preventDefault();

    const id = normalizeIdentifier(resetForm.identifier);
    const errs = {};

    if (!EMAIL_RE.test(id) && !PHONE_RE.test(id))
      errs.identifier = "Enter a valid email or Philippine mobile number.";
    else if (resetForm.channel === "email" && !EMAIL_RE.test(id))
      errs.identifier = "Enter the email on your account.";
    else if (resetForm.channel === "sms" && !PHONE_RE.test(id))
      errs.identifier = "Enter the mobile number on your account.";

    if (Object.keys(errs).length) {
      setResetErrors(errs);
      return;
    }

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

    if (
      resetForm.password.length < 8 ||
      !/[a-z]/.test(resetForm.password) ||
      !/[A-Z]/.test(resetForm.password) ||
      !/\d/.test(resetForm.password)
    ) {
      errs.password =
        "Use at least 8 characters with upper case, lower case and a number.";
    }

    if (resetForm.confirm !== resetForm.password)
      errs.confirm = "Passwords do not match.";

    if (Object.keys(errs).length) {
      setResetErrors(errs);
      return;
    }

    setLoading(true);

    try {
      const result = await completePasswordReset(
        normalizeIdentifier(resetForm.identifier),
        resetForm.channel,
        resetForm.code,
        resetForm.password
      );

      setForgotStep(null);

      setForm((f) => ({
        ...f,
        identifier: resetForm.identifier,
        password: "",
      }));

      setNotice({ type: "success", text: result.message });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  const roleBadge = isStaff
    ? { label: "Staff account", color: "#1b8a9f", bg: "#dff4f8" }
    : isOwner
    ? { label: "Owner account", color: "#1b8a9f", bg: "#dff4f8" }
    : null;

  const identifierPlaceholder = isStaff
    ? "Work email or ST-001"
    : isOwner
    ? "Work email or OW-001"
    : "Email or 09XXXXXXXXX";

  const subtitleText =
    forgotStep === "request"
      ? "Choose where to receive your verification code."
      : forgotStep === "verify"
      ? `Enter the code sent by ${
          resetForm.channel === "email" ? "email" : "SMS"
        } and set a new password.`
      : isStaff
      ? "Sign in with your staff credentials."
      : isOwner
      ? "Sign in with your owner credentials."
      : "Sign in to manage your laundry.";

  return (
    <div className="lg-login">
      <style>{css}</style>

      <div className="lg-shell">

        {/* LEFT HERO */}
        <div className="lg-hero">
          {!heroFailed && (
            <img
              className="lg-hero-photo"
              src="/images/login-hero.jpg"
              alt=""
              onError={() => setHeroFailed(true)}
            />
          )}

          <div className="lg-hero-text">
            <div className="lg-hero-brand">LAUNDRYGO</div>

            <h1 className="lg-hero-title">
              Fresh Clothes.
              <br />
              Easy Tracking.
            </h1>

            <p className="lg-hero-description">
              Your laundry, made easier. Quality care and convenient tracking
              every step of the way.
            </p>
          </div>

          <svg
            className="lg-wave"
            viewBox="0 0 370 30"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 18C60 0 120 34 190 18S320 4 370 20V30H0Z" />
          </svg>
        </div>

        {/* RIGHT LOGIN AREA */}
        <div className="lg-right">
          {checkingCustomerSession ? (
            <div className="lg-session-check" role="status">
              Checking your sign-in…
            </div>
          ) : currentCustomer ? (
            <div className="lg-welcome">
              <div className="lg-logo-card">
                <LogoIcon />
              </div>

              <section className="lg-welcome-card" aria-labelledby="welcome-title">
                <p className="lg-welcome-eyebrow">CUSTOMER ACCOUNT</p>
                <h2 id="welcome-title">
                  Welcome back,{" "}
                  {currentCustomer.name ||
                    currentCustomer.fullName ||
                    currentCustomer.email?.split("@")[0] ||
                    "Customer"}
                  !
                </h2>
                <p className="lg-welcome-copy">
                  Your account is ready. Continue to your dashboard to check
                  your laundry orders and updates.
                </p>

                {notice && (
                  <div className={"notice " + notice.type} role="alert">
                    {notice.text}
                  </div>
                )}

                <button
                  className="btn lg-welcome-primary"
                  type="button"
                  onClick={() => navigate("/dashboard")}
                >
                  Go to dashboard
                  <ArrowIcon />
                </button>
                <button
                  className="btn-ghost lg-welcome-signout"
                  type="button"
                  onClick={handleCustomerSignOut}
                  disabled={loading}
                >
                  {loading ? "Signing out…" : "Sign out"}
                </button>
              </section>
            </div>
          ) : (
            <>
          <div className="lg-logo-card">
            <LogoIcon />
          </div>

              <h2 className="lg-title">
                {forgotStep ? "Reset your password" : "Welcome to LaundryGo"}
              </h2>

              <p className="lg-subtitle">{subtitleText}</p>

              {forgotStep ? (
                <form
                  onSubmit={forgotStep === "request" ? sendResetCode : doReset}
                  noValidate
                >
                  <div className="lg-card">
                    {notice && (
                      <div className={"notice " + notice.type} role="alert">
                        {notice.text}
                      </div>
                    )}

                    {forgotStep === "request" ? (
                      <>
                        <Field
                          id="reset-id"
                          icon={<MailIcon />}
                          error={resetErrors.identifier}
                          type="text"
                          placeholder="Email or phone number"
                          autoComplete="username"
                          value={resetForm.identifier}
                          onChange={setReset("identifier")}
                        />

                        <fieldset className="reset-channel">
                          <legend>Send code by</legend>

                          <label className="reset-option">
                            <input
                              type="radio"
                              name="rc"
                              value="email"
                              checked={resetForm.channel === "email"}
                              onChange={setReset("channel")}
                            />
                            Email
                          </label>

                          <label className="reset-option">
                            <input
                              type="radio"
                              name="rc"
                              value="sms"
                              checked={resetForm.channel === "sms"}
                              onChange={setReset("channel")}
                            />
                            SMS
                          </label>
                        </fieldset>
                      </>
                    ) : (
                      <>
                        <Field
                          id="reset-code"
                          icon={<LockIcon />}
                          error={resetErrors.code}
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          placeholder="6-digit code"
                          maxLength={6}
                          value={resetForm.code}
                          onChange={setReset("code")}
                        />

                        <Field
                          id="reset-pw"
                          icon={<LockIcon />}
                          error={resetErrors.password}
                          type="password"
                          autoComplete="new-password"
                          placeholder="New password"
                          maxLength={64}
                          value={resetForm.password}
                          onChange={setReset("password")}
                        />

                        <Field
                          id="reset-confirm"
                          icon={<LockIcon />}
                          error={resetErrors.confirm}
                          type="password"
                          autoComplete="new-password"
                          placeholder="Confirm new password"
                          maxLength={64}
                          value={resetForm.confirm}
                          onChange={setReset("confirm")}
                        />
                      </>
                    )}
                  </div>

                  <button className="btn" type="submit" disabled={loading}>
                    {loading
                      ? "Please wait…"
                      : forgotStep === "request"
                      ? "Send code"
                      : "Reset password"}
                  </button>

                  <p className="switch">
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setForgotStep(null);
                        setNotice(null);
                      }}
                    >
                      Back to sign in
                    </button>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="lg-card">

                    {notice && (
                      <div className={"notice " + notice.type} role="alert">
                        {notice.text}
                      </div>
                    )}

                    {/* ROLE SELECTION */}
                    <div
                      className="role-tabs"
                      role="group"
                      aria-label="Sign in as"
                    >
                      {[
                        { key: "customer", label: "Customer" },
                        { key: "staff", label: "Staff" },
                        { key: "owner", label: "Owner" },
                      ].map(({ key, label }) => (
                        <button
                          key={key}
                          type="button"
                          className={
                            "role-tab" + (role === key ? " active" : "")
                          }
                          onClick={() => {
                            setRole(key);
                            setForm((f) => ({
                              ...f,
                              identifier: "",
                            }));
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

                    {/* EMAIL / IDENTIFIER */}
                    <div className="field">
                      <div className="field-label-row">
                        <label htmlFor="identifier" className="field-label">
                          {isCustomer
                            ? "Email or phone number"
                            : "Work email or staff ID"}
                        </label>

                        {roleBadge && (
                          <span
                            className="role-badge"
                            style={{
                              color: roleBadge.color,
                              background: roleBadge.bg,
                            }}
                          >
                            <ShieldIcon />
                            {roleBadge.label}
                          </span>
                        )}
                      </div>

                      <div
                        className={
                          "input-wrap" +
                          (showErr("identifier") ? " has-error" : "")
                        }
                      >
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
                          aria-describedby={
                            showErr("identifier") ? "id-err" : "id-hint"
                          }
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
                            ? "Enter your work email or staff ID."
                            : "Enter your owner email or owner ID."}
                        </p>
                      )}
                    </div>

                    {/* PASSWORD */}
                    <Field
                      id="password"
                      icon={<LockIcon />}
                      label="Password"
                      error={showErr("password") ? errors.password : ""}
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      maxLength={64}
                      value={form.password}
                      onChange={set("password")}
                      onBlur={blur("password")}
                      right={
                        <button
                          type="button"
                          className="eye"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          onClick={() => setShowPassword((s) => !s)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      }
                    />

                    {/* REMEMBER / FORGOT */}
                    <div className="row">
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={remember}
                          onChange={(e) => setRemember(e.target.checked)}
                        />
                        Remember me
                      </label>

                      {isCustomer && (
                        <button
                          type="button"
                          className="link"
                          onClick={startPasswordReset}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                  </div>

                  {/* SIGN IN */}
                  <button className="btn" type="submit" disabled={loading}>
                    {loading ? "Signing in…" : "Sign in"}
                    {!loading && <ArrowIcon />}
                  </button>

                  {/* SOCIAL LOGIN — VISIBLE FOR ALL ROLES */}
                  <div className="social-section">
                    <div className="or">
                      <span>OR CONTINUE WITH</span>
                    </div>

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
                          title={"Continue with " + name}
                          onClick={() =>
                            setNotice({
                              type: "info",
                              text: name + " sign-in is not available yet.",
                            })
                          }
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SIGN UP — CUSTOMER ONLY */}
                 {isCustomer ? (
  <p className="switch">
    Don't have an account?{" "}
    <button
      type="button"
      className="link"
      onClick={() => navigate("/register")}
    >
      Sign up
    </button>
  </p>
) : (
 <p className="switch">
  Don't have an account?{" "}
  <button
    type="button"
    className="link"
    onClick={() => navigate("/register")}
  >
    Sign up
  </button>
</p>
  
)}

                  {!hasAdminAccounts && (
                    <p className="switch">
                      First time setting up staff/admin?{" "}
                      <button
                        type="button"
                        className="link"
                        onClick={() => navigate("/admin/users")}
                      >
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
    </div>
  );
}

/* =========================================================
   SUB-COMPONENTS
   ========================================================= */

function Field({ id, icon, label, error, right, ...inputProps }) {
  return (
    <div className="field">
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}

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
        <p className="error-text" id={id + "-err"} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   CONSTANTS
   ========================================================= */

/* =========================================================
   ICONS
   ========================================================= */

const SVG = {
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
  <svg {...SVG}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </svg>
);

const MailIcon = () => (
  <svg {...SVG}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </svg>
);

const LockIcon = () => (
  <svg {...SVG}>
    <rect x="4" y="11" width="16" height="10" rx="3" />
    <path d="M8 11V8a4 4 0 018 0v3" />
  </svg>
);

const EyeIcon = () => (
  <svg {...SVG}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg {...SVG}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1" />
    <path d="M9.9 9.9a3 3 0 004.2 4.2" />
  </svg>
);

const ShieldIcon = () => (
  <svg {...SVG} width="13" height="13" style={{ flexShrink: 0 }}>
    <path d="M12 2l8 3v6c0 5-8 10-8 10S4 16 4 11V5l8-3z" />
  </svg>
);

const ArrowIcon = () => (
  <svg
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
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
  <svg
    width="54"
    height="54"
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="lgLg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4fc7da" />
        <stop offset="1" stopColor="#1b8a9f" />
      </linearGradient>
    </defs>

    <circle cx="20" cy="20" r="16" stroke="url(#lgLg)" strokeWidth="2.6" />
    <circle cx="20" cy="20" r="9" stroke="url(#lgLg)" strokeWidth="2.6" />
    <path
      d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0"
      stroke="url(#lgLg)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f" />
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f" />
  </svg>
);

/* =========================================================
   CSS — FULL SCREEN / COMPACT PROFESSIONAL LAYOUT
   ========================================================= */

const css = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

:root {
  --teal: #33b5c9;
  --teal-dark: #1b8a9f;
  --teal-text: #168da2;
  --navy: #0d1b4a;
  --muted: #8295ad;
  --line: #e2edf2;
  --danger: #d93a4a;
}

.lg-login,
.lg-login * {
  box-sizing: border-box;
}
  .admin-account-note {
  color: #526779;
  font-weight: 600;
}

.lg-login {
  width: 100%;
  min-height: 100vh;
  padding: 0;
  display: flex;
  align-items: stretch;
  justify-content: center;
  background: #f0f8fa;
  color: var(--navy);
  font-family: "Inter", sans-serif;
  -webkit-font-smoothing: antialiased;
}

.lg-shell {
  position: relative;
  width: 100%;
  max-width: none;
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-content: center;
  background: #fff;
  border-radius: 0;
  overflow: hidden;
  box-shadow: none;
}

/* LEFT HERO */

.lg-hero {
  position: relative;
  grid-column: 1;
  grid-row: 1 / span 20;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  padding: clamp(35px, 5vw, 85px);
  background: #087d91;
  color: #fff;
}

.lg-hero-photo {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  opacity: 1;
  filter: none !important;
  transform: none;
  image-rendering: auto;
}

.lg-hero::after {
  content: none !important;
  display: none !important;
}

.lg-hero-title {
  color: #ffffff;
  text-shadow: 0 2px 8px rgba(0, 50, 65, 0.25);
}

.lg-hero-text {
  position: relative;
  z-index: 2;
  max-width: 460px;
}

.lg-hero-brand {
  margin-bottom: 25px;
  font-size: 17px;
  font-weight: 800;
  letter-spacing: .22em;
}

.lg-hero-title {
  margin: 0;
  color: #fff;
  font-size: clamp(38px, 4vw, 64px);
  line-height: 1.12;
  font-weight: 800;
  letter-spacing: -2px;
}

.lg-hero-description {
  max-width: 350px;
  margin-top: 20px;
  padding: 8px 12px;
  border-radius: 6px;
  background: rgba(0, 40, 52, 0.62);
  color: rgba(255,255,255,.9);
  font-size: 14px;
  line-height: 1.8;
}

.lg-hero-decoration {
  position: absolute;
  z-index: 2;
  bottom: 55px;
  left: 55px;
  display: flex;
  gap: 9px;
}

.lg-hero-decoration span {
  padding: 8px 13px;
  border: 1px solid rgba(255,255,255,.4);
  border-radius: 30px;
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .13em;
  background: rgba(255,255,255,.09);
}

.lg-wave {
  display: none;
}

/* RIGHT PANEL */

.lg-right {
  grid-column: 2;
  min-width: 0;
  width: 100%;
  min-height: 100vh;
  padding: 20px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow-y: auto;
}

/* LOGO */

.lg-logo-card {
  width: 68px;
  height: 68px;
  flex-shrink: 0;
  margin: 0 auto 10px;
  display: grid;
  place-items: center;
  border: 1px solid #d8f0f4;
  border-radius: 19px;
  background: #effafd;
  box-shadow: 0 8px 22px rgba(27, 138, 159, .10);
  transition: .25s ease;
}

.lg-logo-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 25px rgba(27, 138, 159, .16);
}

.lg-welcome {
  width: 100%;
  max-width: 460px;
}

.lg-welcome .lg-logo-card {
  width: 82px;
  height: 82px;
  margin-bottom: 18px;
  border-radius: 23px !important;
}

.lg-welcome-card {
  width: 100%;
  padding: 38px;
  border: 1px solid #d8e9ef;
  border-radius: 26px !important;
  background: linear-gradient(155deg, #ffffff 0%, #f5fbfc 100%);
  box-shadow:
    0 20px 48px rgba(24, 76, 91, .12),
    0 4px 12px rgba(24, 76, 91, .05);
  text-align: left;
}

.lg-welcome-eyebrow {
  margin: 0 0 12px;
  color: #168da2;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .14em;
}

.lg-welcome-card h2 {
  margin: 0;
  color: #14294c;
  font-size: clamp(26px, 2.4vw, 34px);
  font-weight: 800;
  letter-spacing: -1px;
  line-height: 1.2;
}

.lg-welcome-copy {
  margin: 14px 0 0;
  color: #687e94;
  font-size: 15px;
  line-height: 1.7;
}

.lg-login .lg-welcome-primary {
  width: 100%;
  max-width: none;
  min-height: 56px;
  margin: 25px 0 0;
  padding: 14px 20px;
  border-radius: 14px !important;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.lg-welcome-signout {
  min-height: 52px;
  margin: 12px 0 0;
  border-radius: 14px !important;
}

.lg-session-check {
  color: #687e94;
  font-size: 14px;
}

/* HEADINGS */

.lg-title {
  width: 100%;
  max-width: 520px;
  margin: 4px auto 0;
  text-align: center;
  color: #14294c;
  font-size: clamp(23px, 2vw, 29px);
  font-weight: 800;
  letter-spacing: -1px;
  opacity: 1;
}

.lg-subtitle {
  width: 100%;
  max-width: 520px;
  margin: 7px auto 17px;
  text-align: center;
  color: #71839d;
  font-size: 13px;
  line-height: 1.6;
  opacity: 1;
}

/* FORM WIDTH — IMPORTANT */

.lg-right > form {
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  padding: 0;
}

/* FORM CARD */


/* LAUNDRYGO - VISIBLE PREMIUM LOGIN GLASS CARD */

.lg-login .lg-shell .lg-card:not(.welcome) {
  position: relative !important;
  width: 100% !important;
  padding: 25px !important;

  border: 2px solid #8ed5e1 !important;
  outline: 3px solid rgba(51, 181, 201, 0.10) !important;
  border-radius: 22px !important;

  background: rgba(245, 252, 254, 0.96) !important;

  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);

  box-shadow:
    0 12px 30px rgba(27, 138, 159, 0.18),
    0 4px 12px rgba(27, 138, 159, 0.10),
    inset 0 1px 3px rgba(255, 255, 255, 1) !important;

  transition: all 0.3s ease !important;
}

.lg-login .lg-shell .lg-card:not(.welcome):hover {
  border-color: #239fb3 !important;
  outline-color: rgba(51, 181, 201, 0.20) !important;

  box-shadow:
    0 18px 40px rgba(27, 138, 159, 0.25),
    0 5px 15px rgba(27, 138, 159, 0.13),
    inset 0 1px 3px #ffffff !important;

  transform: translateY(-2px);
}


/* ROLE TABS */

.role-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
  padding: 4px;
  margin-bottom: 18px;
  border: 1px solid #dcebf0;
  border-radius: 11px;
  background: #f1f8fa;
}

.role-tab {
  min-width: 0;
  min-height: 38px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #788ba1;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all .22s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.role-tab:hover {
  color: var(--teal-dark);
  background: #e8f6f8;
}

.role-tab.active {
  border-color: #d6ebef;
  background: #fff;
  color: var(--teal-dark);
  box-shadow: 0 3px 10px rgba(13, 27, 74, .07);
}

/* FIELDS */

.field {
  min-width: 0;
}

.field + .field {
  margin-top: 15px;
}

.field-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 7px;
}

.field-label {
  display: block;
  margin-bottom: 7px;
  color: #607b96;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .055em;
  text-transform: uppercase;
}

.field-label-row .field-label {
  margin-bottom: 0;
}

.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: 1px solid #ccebf0;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

/* INPUTS */

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 14px;
  z-index: 1;
  display: flex;
  align-items: center;
  color: #85a2b8;
  pointer-events: none;
}

.input-wrap input {
  width: 100%;
  height: 46px;
  padding: 0 15px 0 43px;
  border: 1.5px solid #e0eaf0;
  border-radius: 11px;
  outline: none;
  background: #fbfdfe;
  color: #172b4d;
  font-family: inherit;
  font-size: 13px;
  box-shadow: 0 2px 8px rgba(13, 27, 74, .025);
  transition: all .22s ease;
}

.input-wrap input::placeholder {
  color: #a1afc0;
}

.input-wrap input:hover {
  border-color: #b8dce4;
  background: #fff;
}

.input-wrap input:focus {
  border-color: var(--teal);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(51, 181, 201, .14);
}

.input-wrap.has-error input {
  border-color: var(--danger);
}

#password,
#reset-pw,
#reset-confirm {
  padding-right: 45px;
}

.eye {
  position: absolute;
  right: 6px;
  top: 5px;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #8da3b8;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: .2s ease;
}

.eye:hover {
  color: var(--teal-dark);
  background: #effafd;
}

.field-hint,
.error-text {
  margin: 6px 3px 0;
  font-size: 10.5px;
  line-height: 1.45;
}

.field-hint {
  color: var(--muted);
}

.error-text {
  color: var(--danger);
}

/* REMEMBER / FORGOT */

.row {
  margin-top: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #71839d;
  font-size: 12px;
  cursor: pointer;
}

.check input {
  accent-color: var(--teal-dark);
  width: 15px;
  height: 15px;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--teal-text);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: color .2s ease;
}

.link:hover {
  color: #086e81;
  text-decoration: underline;
}

/* SIGN IN BUTTON */

/* SIGN IN BUTTON — NARROWER THAN LOGIN CARD */

.lg-login .lg-right form > .btn {
  width: 45% !important;
  max-width: 550px !important;
  margin: 13px auto 0 !important;
  box-sizing: border-box !important;
  display: flex !important;
  justify-content: center;
  align-items: center;
}

/* MOBILE */
@media (max-width: 650px) {
  .lg-login .lg-right form > .btn {
    width: 90% !important;
    max-width: 420px !important;
  }
}

.btn:hover:not(:disabled) {
  background: linear-gradient(110deg, #239fb3, #116e80);
  transform: translateY(-2px);
  box-shadow: 0 9px 20px rgba(27, 138, 159, .23);
}

.btn:active:not(:disabled) {
  transform: translateY(0);
}

.btn:disabled {
  opacity: .7;
  cursor: not-allowed;
}

.btn-ghost {
  display: block;
  width: 100%;
  min-height: 43px;
  margin-top: 10px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: #fff;
  color: var(--navy);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: .2s ease;
}

.btn-ghost:hover {
  border-color: var(--teal);
  background: #f3fbfc;
}

/* CONTINUE WITH */

.social-section {
  width: 100%;
  margin-top: 13px;
}

.or {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 10px;
  color: #8da1b4;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .13em;
}

.or::before,
.or::after {
  content: "";
  height: 1px;
  flex: 1;
  background: #e2edf1;
}

.or span {
  white-space: nowrap;
}

.social {
  display: flex;
  justify-content: center;
  gap: 11px;
}

.social button {
  width: 42px;
  height: 39px;
  display: grid;
  place-items: center;
  border: 1px solid #e0eaf0;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: all .22s ease;
}

.social button:hover {
  border-color: var(--teal);
  background: #effafd;
  transform: translateY(-3px);
  box-shadow: 0 5px 12px rgba(27, 138, 159, .10);
}

/* BOTTOM LINKS */

.switch {
  margin: 11px 0 0;
  text-align: center;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

/* NOTICES */

.notice {
  margin-bottom: 13px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 11px;
  line-height: 1.5;
}

.notice.error {
  background: #fdecee;
  color: #b3283a;
}

.notice.success {
  background: #e3f7ee;
  color: #1b7a50;
}

.notice.info {
  background: #e8f4fb;
  color: #1d5f86;
}

/* PASSWORD RESET */

.reset-channel {
  display: flex;
  gap: 18px;
  margin-top: 17px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 11px;
}

.reset-channel legend {
  padding: 0 5px;
  color: #71839d;
  font-size: 11px;
  font-weight: 700;
}

.reset-option {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #71839d;
  font-size: 12px;
}

.reset-option input {
  accent-color: var(--teal-dark);
}

/* TABLET */

@media (max-width: 900px) {
  .lg-shell {
    grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  }

  .lg-hero {
    padding: 35px;
  }

  .lg-hero-title {
    font-size: clamp(34px, 4vw, 45px);
  }

  .lg-right {
    padding: 22px;
  }

  .lg-right > form {
    max-width: 480px;
  }

  .lg-title,
  .lg-subtitle {
    max-width: 480px;
  }

  .lg-card {
    padding: 18px;
  }
}

/* SMALL TABLET / MOBILE */

@media (max-width: 650px) {
  .lg-login {
    min-height: 100vh;
  }

  .lg-shell {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
  }

  .lg-hero {
    min-height: 190px;
    padding: 28px;
    flex-shrink: 0;
  }

  .lg-hero-brand {
    margin-bottom: 12px;
    font-size: 12px;
  }

  .lg-hero-title {
    font-size: 31px;
    letter-spacing: -1px;
  }

  .lg-hero-description,
  .lg-hero-decoration {
    display: none;
  }

  .lg-right {
    min-height: auto;
    flex: 1;
    padding: 20px 20px 25px;
    overflow: visible;
  }

  .lg-logo-card {
    width: 58px;
    height: 58px;
    margin-bottom: 9px;
    border-radius: 15px;
  }

  .lg-logo-card svg {
    width: 46px;
    height: 46px;
  }

  .lg-welcome-card {
    padding: 28px 24px;
  }

  .lg-welcome-card h2 {
    font-size: 26px;
  }

  .lg-welcome-copy {
    font-size: 14px;
  }

  .lg-title {
    font-size: 23px;
  }

  .lg-subtitle {
    margin: 7px auto 15px;
    font-size: 12px;
  }

  .lg-right > form {
    max-width: 480px;
  }

  .lg-card {
    padding: 18px;
    border-radius: 15px;
  }

  .role-tabs {
    margin-bottom: 16px;
  }

  .field + .field {
    margin-top: 14px;
  }

  .btn {
    min-height: 47px;
  }

  .switch {
    margin-top: 13px;
  }
}

/* SHORT DESKTOP SCREENS */

@media (min-width: 651px) and (max-height: 760px) {
  .lg-right {
    padding-top: 12px;
    padding-bottom: 12px;
  }

  .lg-logo-card {
    width: 54px;
    height: 54px;
    margin-bottom: 5px;
  }

  .lg-logo-card svg {
    width: 44px;
    height: 44px;
  }

  .lg-title {
    font-size: 24px;
    margin-top: 2px;
  }

  .lg-subtitle {
    margin: 4px auto 10px;
    font-size: 12px;
  }

  .lg-card {
    padding: 15px 19px;
  }

  .role-tabs {
    margin-bottom: 12px;
  }

  .field + .field {
    margin-top: 11px;
  }

  .input-wrap input {
    height: 42px;
  }

  .eye {
    top: 3px;
  }

  .row {
    margin-top: 10px;
  }

  .btn {
    min-height: 43px;
    margin-top: 10px;
  }

  .social-section {
    margin-top: 9px;
  }

  .or {
    margin-bottom: 7px;
  }

  .social button {
    height: 35px;
  }

  .switch {
    margin-top: 8px;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .lg-login *,
  .lg-login *::before,
  .lg-login *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}
`;
