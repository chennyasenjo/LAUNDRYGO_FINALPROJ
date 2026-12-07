
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  completePasswordReset,
  getCurrentCustomer,
  loginCustomer,
  logout,
  requestPasswordReset,
  verifyPasswordResetCode,
} from "../services/authService.js";
import { loginAdmin } from "../services/adminService.js";
import LaundryMark from "../components/shared/LaundryMark.jsx";
import LogoutConfirmModal from "../components/shared/LogoutConfirmModal.jsx";
import { AUTH_STATE_CHANGED_EVENT } from "../services/authState.js";

/* =========================================================
   LAUNDRYGO — PROFESSIONAL UNIFIED LOGIN
   ========================================================= */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GMAIL_RE = /^[^\s@]+@gmail\.com$/i;
const PHONE_RE = /^09\d{9}$/;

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
    e.identifier = "Enter your email or phone number.";
  } else if (role === "customer") {
    const norm = normalizeIdentifier(v);
    if (!EMAIL_RE.test(norm) && !PHONE_RE.test(norm))
      e.identifier = "Enter a valid email or phone number (09XXXXXXXXX).";
  } else {
    const bare = normalizeIdentifier(v);
    if (!EMAIL_RE.test(bare) && !PHONE_RE.test(bare))
      e.identifier = "Enter the work email or mobile number registered to your staff account.";
  }

  if (!password) e.password = "Enter your password.";
  return e;
}

function defaultPortalPath(role) {
  if (role === "customer") return "/dashboard";
  if (role === "staff") return "/staff/dashboard";
  if (role === "owner") return "/admin/dashboard";
  return "/";
}

function hasControlCharacters(value) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function getPostLoginPath(from, role) {
  const fallback = defaultPortalPath(role);
  let destination = from;

  if (typeof from === "string") {
    const hashIndex = from.indexOf("#");
    const hash = hashIndex >= 0 ? from.slice(hashIndex) : "";
    const withoutHash = hashIndex >= 0 ? from.slice(0, hashIndex) : from;
    const queryIndex = withoutHash.indexOf("?");
    destination = {
      pathname: queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash,
      search: queryIndex >= 0 ? withoutHash.slice(queryIndex) : "",
      hash,
    };
  }

  const pathname = destination?.pathname;
  if (
    typeof pathname !== "string" ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("\\") ||
    /%2f|%5c/i.test(pathname) ||
    /(^|\/)\.{1,2}(\/|$)/.test(pathname) ||
    hasControlCharacters(pathname)
  ) {
    return fallback;
  }

  const path = pathname.toLowerCase();
  const isCustomerPath = new Set([
    "/dashboard", "/services", "/book", "/booking", "/orders",
    "/alerts", "/profile", "/payment-history",
  ]).has(path) || /^\/orders\/[^/]+$/.test(path);
  const isStaffPath = /^\/staff(?:\/[^/]+){0,2}$/.test(path);
  const isOwnerPath = new Set([
    "/admin/dashboard", "/admin/orders", "/admin/pickup",
    "/admin/payments", "/admin/notifications", "/admin/audit-log",
    "/admin/users", "/admin/services", "/admin/reports",
    "/admin/profile", "/admin/settings",
  ]).has(path) || /^\/admin\/orders\/[^/]+$/.test(path);
  const allowed = role === "customer"
    ? isCustomerPath
    : role === "staff"
      ? isStaffPath
      : role === "owner"
      ? isOwnerPath
        : false;

  if (!allowed) return fallback;

  const search = typeof destination.search === "string" && destination.search.startsWith("?")
    ? destination.search
    : "";
  const hash = typeof destination.hash === "string" && destination.hash.startsWith("#")
    ? destination.hash
    : "";
  return `${pathname}${search}${hash}`;
}

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [role, setRole] = useState(() => {
    const requestedRole = new URLSearchParams(location.search).get("role");
    return requestedRole === "staff" || requestedRole === "owner" ? requestedRole : "customer";
  });
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(() => location.state?.logoutWarning
    ? { type: "error", text: location.state.logoutWarning }
    : null);
  const [heroFailed, setHeroFailed] = useState(false);
  const [user, setUser] = useState(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const [forgotStep, setForgotStep] = useState(null);
  const [resetForm, setResetForm] = useState({
    identifier: "",
    code: "",
    password: "",
    confirm: "",
  });
  const [resetErrors, setResetErrors] = useState({});
  const [verifiedResetToken, setVerifiedResetToken] = useState(null);
  const [resetCodeDigits, setResetCodeDigits] = useState(Array(6).fill(""));
  const resetCodeInputs = useRef([]);

  const isStaff = role === "staff";
  const isOwner = role === "owner";
  const isCustomer = role === "customer";

  useEffect(() => {
    let active = true;
    let authStateChanged = false;
    const handleAuthStateChange = (event) => {
      authStateChanged = true;
      const account = event.detail;
      setUser(account?.role === "customer" ? account : null);
    };

    window.addEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthStateChange);

    getCurrentCustomer()
      .then((acct) => {
        if (active && !authStateChanged && acct) setUser(acct);
      })
      .catch(() => {});

    return () => {
      active = false;
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthStateChange);
    };
  }, []);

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

        setUser(customer);
        if (onLogin) onLogin(customer);
        navigate(getPostLoginPath(location.state?.from, account.role), { replace: true });
      } else {
        const result = await loginAdmin(id, form.password, remember, role);

        if (!result.ok) {
          setNotice({
            type: "error",
            text: result.error || "Wrong username or password.",
          });
        } else {
          const accountRole = result.account?.role;

          navigate(getPostLoginPath(location.state?.from, accountRole), { replace: true });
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

  async function handleLogout() {
    setLoading(true);
    setLogoutError("");

    try {
      await logout();
    } catch (err) {
      const message = err.message || "You were signed out on this device, but the server could not confirm logout.";
      setLogoutError(message);
      setNotice({ type: "error", text: message });
    } finally {
      setUser(null);
      setLogoutConfirmOpen(false);
      setLoading(false);
    }
  }

  function startPasswordReset() {
    setResetCodeDigits(Array(6).fill(""));
    setResetForm({
      identifier: form.identifier,
      code: "",
      password: "",
      confirm: "",
    });

    setResetErrors({});
    setVerifiedResetToken(null);
    setForgotStep("request");
    setNotice(null);
  }

  const setReset = (field) => (e) => {
    setResetForm((f) => ({ ...f, [field]: e.target.value }));
    setResetErrors((f) => ({ ...f, [field]: "" }));
    setNotice(null);
  };

  useEffect(() => {
    if (forgotStep === "verify") resetCodeInputs.current[0]?.focus();
  }, [forgotStep]);

  function updateResetCodeDigits(digits) {
    const nextDigits = Array.from({ length: 6 }, (_, index) =>
      String(digits[index] || "").replace(/\D/g, "").slice(0, 1)
    );
    setResetCodeDigits(nextDigits);
    setResetForm((current) => ({ ...current, code: nextDigits.join("") }));
    setResetErrors((current) => ({ ...current, code: "" }));
    setNotice(null);
    return nextDigits;
  }

  function handleResetCodeChange(index, event) {
    const incoming = event.target.value.replace(/\D/g, "").slice(0, 6);
    const startIndex = index;
    const nextDigits = [...resetCodeDigits];

    incoming.split("").forEach((digit, offset) => {
      if (startIndex + offset < nextDigits.length) nextDigits[startIndex + offset] = digit;
    });
    if (!incoming) nextDigits[index] = "";

    updateResetCodeDigits(nextDigits);
    if (incoming) {
      resetCodeInputs.current[Math.min(startIndex + incoming.length, 5)]?.focus();
    }
  }

  function handleResetCodePaste(index, event) {
    const pastedCode = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedCode) return;

    event.preventDefault();
    const startIndex = pastedCode.length === 6 ? 0 : index;
    const nextDigits = pastedCode.length === 6 ? Array(6).fill("") : [...resetCodeDigits];
    pastedCode.split("").forEach((digit, offset) => {
      if (startIndex + offset < nextDigits.length) nextDigits[startIndex + offset] = digit;
    });
    updateResetCodeDigits(nextDigits);
    resetCodeInputs.current[Math.min(startIndex + pastedCode.length, 5)]?.focus();
  }

  function handleResetCodeKeyDown(index, event) {
    if (event.key === "Backspace" && !resetCodeDigits[index] && index > 0) {
      event.preventDefault();
      resetCodeInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      resetCodeInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      resetCodeInputs.current[index + 1]?.focus();
    }
  }

  async function sendResetCode(e) {
    e.preventDefault();

    const id = normalizeIdentifier(resetForm.identifier);
    const errs = {};

    if (!EMAIL_RE.test(id) || !GMAIL_RE.test(id))
      errs.identifier = "Enter a valid Gmail address ending in @gmail.com.";

    if (Object.keys(errs).length) {
      setResetErrors(errs);
      return;
    }

    setLoading(true);

    try {
      const result = await requestPasswordReset(id);
      if (result?.sent !== true) {
        setNotice({
          type: "error",
          text: result?.message || "The verification code was not confirmed as sent. Please try again.",
        });
        return;
      }

      setVerifiedResetToken(null);
      setForgotStep("verify");
      setNotice({ type: "success", text: result.message });
    } catch (err) {
      if (err.fieldErrors?.identifier?.length) {
        setResetErrors({ identifier: err.fieldErrors.identifier.join(" ") });
      } else if (err.status === 404) {
        setResetErrors({ identifier: err.message });
      }
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function resendResetCode() {
    const emptyDigits = Array(6).fill("");
    setResetCodeDigits(emptyDigits);
    setResetForm((current) => ({ ...current, code: "" }));
    setResetErrors((current) => ({ ...current, code: "" }));
    resetCodeInputs.current[0]?.focus();
    setLoading(true);
    setNotice(null);

    try {
      const result = await requestPasswordReset(
        normalizeIdentifier(resetForm.identifier)
      );
      if (result?.sent !== true) {
        setNotice({
          type: "error",
          text: result?.message || "The verification code was not confirmed as sent. Please try again.",
        });
        return;
      }

      setVerifiedResetToken(null);
      setResetErrors({});
      setNotice({ type: "success", text: result.message });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Unable to resend the code." });
    } finally {
      setLoading(false);
    }
  }

  async function verifyResetCode(e) {
    e.preventDefault();

    if (!/^\d{6}$/.test(resetForm.code)) {
      setResetErrors({ code: "Enter the 6-digit verification code." });
      return;
    }

    setLoading(true);
    setNotice(null);

    try {
      const result = await verifyPasswordResetCode(
        normalizeIdentifier(resetForm.identifier),
        resetForm.code
      );
      if (!result?.verificationToken) {
        setResetErrors({ code: "The code is invalid or expired. Request a new code and try again." });
        return;
      }

      setVerifiedResetToken(result.verificationToken);
      setResetErrors({});
      setForgotStep("password");
    } catch (err) {
      setResetErrors({
        code: err.message || "The code is invalid or expired. Request a new code and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function doReset(e) {
    e.preventDefault();

    const errs = {};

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
        verifiedResetToken,
        resetForm.password
      );

      setVerifiedResetToken(null);
      setForgotStep(null);

      setForm((f) => ({
        ...f,
        identifier: resetForm.identifier,
        password: "",
      }));

      setNotice({ type: "success", text: result.message });
    } catch (err) {
      if (err.status === 400 && /invalid or expired/i.test(err.message)) {
        setVerifiedResetToken(null);
        setForgotStep("verify");
        setResetErrors({ code: err.message });
        setNotice(null);
      } else if (err.fieldErrors?.newPassword?.length) {
        setResetErrors({ password: err.fieldErrors.newPassword.join(" ") });
      } else {
        setNotice({ type: "error", text: err.message });
      }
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
    ? "Work email or 09XXXXXXXXX"
    : isOwner
    ? "Work email or 09XXXXXXXXX"
    : "Email or 09XXXXXXXXX";

  const subtitleText =
    forgotStep === "request"
      ? "Enter your registered email address to receive a verification code."
      : forgotStep === "verify"
      ? "Enter the verification code sent to your email."
      : forgotStep === "password"
      ? "Your code is verified. Set a new password to finish."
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
              src="/images/login-hero-new.jpg"
              alt=""
              onError={() => setHeroFailed(true)}
            />
          )}

          {/* Hide text overlay since image already has text */}
          {heroFailed && (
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
          )}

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
          <div className="lg-logo-card">
            <LogoIcon />
          </div>

          {user ? (
            <div className="lg-card welcome">
              <p className="welcome-kicker">CUSTOMER ACCOUNT</p>

              <h2 className="welcome-name">
                Welcome back, <strong>{user.name?.split(" ")[0]}</strong>!
              </h2>

              <p className="welcome-copy">
                Your account is ready. Continue to your dashboard to check
                your laundry orders and updates.
              </p>

              {notice && (
                <div className={"notice " + notice.type} role="alert">
                  {notice.text}
                </div>
              )}

              <button
                type="button"
                className="btn"
                onClick={() => navigate("/dashboard")}
              >
                Go to dashboard <span aria-hidden="true">→</span>
              </button>

              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setLogoutError("");
                  setLogoutConfirmOpen(true);
                }}
                disabled={loading}
              >
                {loading ? "Please wait…" : "Sign out"}
              </button>
            </div>
          ) : (
            <>
              <h2 className="lg-title">
                {forgotStep ? "Reset your password" : "Welcome to LaundryGo"}
              </h2>

              <p className="lg-subtitle">{subtitleText}</p>

              {forgotStep === "request" || forgotStep === "verify" ? (
                <form
                  onSubmit={forgotStep === "request" ? sendResetCode : verifyResetCode}
                  noValidate
                >
                  <div className="lg-card">
                    {notice && (
                      <div className={"notice " + notice.type} role="alert">
                        {notice.text}
                      </div>
                    )}

                    {forgotStep === "request" ? (
                      <Field
                        id="reset-id"
                        icon={<MailIcon />}
                        label="Account email"
                        error={resetErrors.identifier}
                        type="email"
                        placeholder="Email address"
                        autoComplete="email"
                        value={resetForm.identifier}
                        onChange={setReset("identifier")}
                      />
                    ) : (
                      <>
                        <p className="reset-code-copy">
                          Enter the verification code sent to your email.
                        </p>
                        <div className={"field reset-code-field" + (resetErrors.code ? " has-error" : "")}>
                          <span className="field-label" id="reset-code-label">Verification code</span>
                          <div
                            className="otp-input-row"
                            role="group"
                            aria-labelledby="reset-code-label"
                            aria-describedby={resetErrors.code ? "reset-code-err" : undefined}
                          >
                            {resetCodeDigits.map((digit, index) => (
                              <input
                                key={index}
                                ref={(element) => { resetCodeInputs.current[index] = element; }}
                                id={`reset-code-${index + 1}`}
                                className="otp-digit-input"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={1}
                                autoComplete={index === 0 ? "one-time-code" : "off"}
                                aria-label={`Digit ${index + 1} of 6`}
                                aria-invalid={Boolean(resetErrors.code)}
                                value={digit}
                                onChange={(event) => handleResetCodeChange(index, event)}
                                onKeyDown={(event) => handleResetCodeKeyDown(index, event)}
                                onPaste={(event) => handleResetCodePaste(index, event)}
                              />
                            ))}
                          </div>
                          {resetErrors.code && (
                            <p className="error-text" id="reset-code-err" role="alert">
                              {resetErrors.code}
                            </p>
                          )}
                        </div>
                        <div className="reset-actions">
                          <button
                            type="button"
                            className="reset-link"
                            onClick={resendResetCode}
                            disabled={loading}
                          >
                            Resend code
                          </button>
                          <button
                            type="button"
                            className="reset-link"
                            onClick={() => {
                              setForgotStep("request");
                              setResetCodeDigits(Array(6).fill(""));
                              setResetForm((current) => ({ ...current, code: "" }));
                              setResetErrors({});
                              setNotice(null);
                            }}
                            disabled={loading}
                          >
                            Back to email
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <button className="btn" type="submit" disabled={loading}>
                    {loading
                      ? forgotStep === "request"
                        ? "Sending code…"
                        : "Verifying code…"
                      : forgotStep === "request"
                      ? "Send code"
                      : "Verify code"}
                  </button>

                  <p className="switch">
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setVerifiedResetToken(null);
                        setForgotStep(null);
                        setNotice(null);
                      }}
                    >
                      Back to sign in
                    </button>
                  </p>
                </form>
              ) : forgotStep === "password" ? (
                <div className="lg-card reset-verified-card">
                  <p>Your verification code is confirmed. Choose a new password to continue.</p>
                </div>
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
                            : "Work email or phone number"}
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
                            ? "Enter your work email or phone number."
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

                </form>
              )}

              {forgotStep === "password" && (
                <div className="reset-modal-backdrop" role="presentation">
                  <section
                    className="reset-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reset-modal-title"
                  >
                    <div className="reset-modal-heading">
                      <span className="reset-modal-mark"><LockIcon /></span>
                      <div>
                        <p className="reset-modal-eyebrow">CODE VERIFIED</p>
                        <h3 id="reset-modal-title">Set new password</h3>
                      </div>
                    </div>
                    <p className="reset-modal-copy">
                      Choose a secure password for your LaundryGo account.
                    </p>
                    <form onSubmit={doReset} noValidate>
                      {notice && (
                        <div className={"notice " + notice.type} role="alert">
                          {notice.text}
                        </div>
                      )}
                      <Field
                        id="reset-pw"
                        icon={<LockIcon />}
                        label="New password"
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
                        label="Confirm new password"
                        error={resetErrors.confirm}
                        type="password"
                        autoComplete="new-password"
                        placeholder="Confirm new password"
                        maxLength={64}
                        value={resetForm.confirm}
                        onChange={setReset("confirm")}
                      />
                      <button className="btn reset-modal-submit" type="submit" disabled={loading}>
                        {loading ? "Resetting password…" : "Reset password"}
                      </button>
                      <button
                        type="button"
                        className="reset-link reset-modal-back"
                        onClick={() => {
                          setVerifiedResetToken(null);
                          setForgotStep("verify");
                          setResetErrors({});
                          setNotice(null);
                        }}
                        disabled={loading}
                      >
                        Back to code verification
                      </button>
                    </form>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <LogoutConfirmModal
        open={logoutConfirmOpen}
        pending={loading}
        error={logoutError}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
      />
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

const LogoIcon = () => <LaundryMark size={76} color="#1b4b4b" />;

/* =========================================================
   CSS — FULL SCREEN / COMPACT PROFESSIONAL LAYOUT
   ========================================================= */

const css = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

.lg-login {
  --teal: #1b4b4b;
  --teal-dark: #163f40;
  --teal-text: #1b4b4b;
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
  width: 88px;
  height: 88px;
  flex-shrink: 0;
  margin: 0 auto 10px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  transition: .25s ease;
}

.lg-logo-card:hover {
  transform: translateY(-3px);
}

.lg-card.welcome {
  width: min(100%, 520px);
  margin: 18px 0 0;
  padding: clamp(26px, 4vw, 40px);
  border: 1px solid #e0edef;
  border-radius: 26px;
  background: linear-gradient(145deg, #fff, #f5fbfb);
  box-shadow: 0 20px 46px rgba(20, 72, 81, .12);
}

.welcome-kicker {
  color: #278b99;
  font-size: 11px;
  font-weight: 850;
  letter-spacing: .14em;
}

.welcome-name {
  margin: 16px 0 0;
  color: #14294c;
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 850;
  letter-spacing: -.045em;
  line-height: 1.15;
}

.welcome-copy {
  max-width: 430px;
  margin: 13px 0 0;
  color: #71839d;
  font-size: 15px;
  line-height: 1.7;
}

.lg-card.welcome .notice {
  width: 100%;
  margin: 16px 0 0;
}

.lg-card.welcome > .btn {
  display: flex;
  width: 100%;
  max-width: none;
  min-height: 54px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 24px 0 0;
  border-radius: 14px;
  font-size: 14px;
  letter-spacing: 0;
}

.lg-card.welcome > .btn-ghost {
  min-height: 48px;
  margin: 10px 0 0;
  border-radius: 14px;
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

.reset-code-copy {
  margin: 0 0 14px;
  color: #607b96;
  font-size: 12px;
  line-height: 1.5;
}

.otp-input-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: clamp(6px, 2vw, 10px);
  width: 100%;
  max-width: 100%;
}

.otp-digit-input {
  width: 100%;
  min-width: 0;
  height: 50px;
  padding: 0;
  border: 1.5px solid #c7d9d8;
  border-radius: 10px;
  outline: none;
  background: #f2f7f6;
  color: #1b4b4b;
  font-family: inherit;
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
  text-align: center;
  box-shadow: 0 2px 8px rgba(13, 27, 74, .025);
  transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease;
}

.otp-digit-input:hover {
  border-color: rgb(27 75 75 / 55%);
  background: #fff;
}

.otp-digit-input:focus {
  border-color: #1b4b4b;
  background: #fff;
  box-shadow: 0 0 0 3px rgb(27 75 75 / 16%), 0 4px 12px rgb(27 75 75 / 9%);
}

.reset-code-field.has-error .otp-digit-input {
  border-color: var(--danger);
}

.reset-code-field.has-error .otp-digit-input:focus {
  border-color: #1b4b4b;
}

.reset-actions {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 15px;
}

.reset-link {
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: #147d8d;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.reset-link:hover:not(:disabled) {
  color: #095e6b;
  text-decoration: underline;
}

.reset-link:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.reset-verified-card p {
  margin: 0;
  color: #456773;
  font-size: 13px;
  line-height: 1.6;
}

.reset-modal-backdrop {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(15, 42, 49, .56);
  backdrop-filter: blur(7px);
}

.reset-modal {
  width: min(100%, 460px);
  padding: 28px;
  border: 1px solid #d5eaec;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 24px 70px rgba(13, 54, 62, .28);
  animation: reset-modal-in .2s ease-out both;
}

.reset-modal-heading {
  display: flex;
  align-items: center;
  gap: 13px;
}

.reset-modal-mark {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: #e8f7f8;
  color: #168a98;
}

.reset-modal-mark svg {
  width: 21px;
  height: 21px;
}

.reset-modal-eyebrow {
  margin: 0 0 3px;
  color: #168a98;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .12em;
}

.reset-modal-heading h3 {
  margin: 0;
  color: #173c43;
  font-size: 20px;
  font-weight: 800;
}

.reset-modal-copy {
  margin: 17px 0 19px;
  color: #687f86;
  font-size: 12px;
  line-height: 1.55;
}

.reset-modal .field + .field {
  margin-top: 14px;
}

.lg-login .lg-right .reset-modal form > .reset-modal-submit {
  width: 100% !important;
  max-width: none !important;
  margin: 20px auto 0 !important;
}

.reset-modal-back {
  display: block;
  margin: 13px auto 0;
}

@keyframes reset-modal-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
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

@media (max-width: 480px) {
  .reset-modal-backdrop {
    padding: 14px;
  }

  .otp-input-row {
    gap: 6px;
  }

  .otp-digit-input {
    height: 46px;
    border-radius: 9px;
    font-size: 20px;
  }

  .reset-modal {
    padding: 22px 18px;
    border-radius: 18px;
  }

  .reset-actions {
    align-items: center;
    gap: 8px;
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
    width: 76px;
    height: 76px;
    margin-bottom: 9px;
    border-radius: 50%;
  }

  .lg-logo-card svg {
    width: 66px;
    height: 66px;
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
    width: 72px;
    height: 72px;
    margin-bottom: 5px;
  }

  .lg-logo-card svg {
    width: 62px;
    height: 62px;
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

/* Keep login accents aligned with LaundryGo's main teal brand. */
.lg-login .lg-title,
.lg-login .welcome-name {
  color: #1b4b4b;
}
.lg-login .lg-subtitle,
.lg-login .welcome-copy {
  color: #456b6b;
}
.lg-login .welcome-kicker { color: #1b4b4b; }
.lg-login .input-wrap input {
  border-color: #c7d9d8;
  background: #f2f7f6;
}
.lg-login .input-wrap input:hover {
  border-color: rgb(27 75 75 / 55%);
  background: #f8fbfa;
}
.lg-login .lg-shell .lg-card:not(.welcome) {
  border-color: rgb(27 75 75 / 45%) !important;
  outline-color: rgb(27 75 75 / 8%) !important;
  box-shadow:
    0 12px 30px rgb(27 75 75 / 12%),
    0 4px 12px rgb(27 75 75 / 7%),
    inset 0 1px 3px #fff !important;
}
.lg-login .lg-shell .lg-card:not(.welcome):hover {
  border-color: #1b4b4b !important;
  outline-color: rgb(27 75 75 / 15%) !important;
}
.lg-login .role-tab.active {
  border-color: rgb(23 140 160 / 24%);
  color: #163f40;
}
.lg-login .input-wrap input:focus {
  border-color: #1b4b4b;
  box-shadow: 0 0 0 3px rgb(27 75 75 / 13%);
}
.lg-login .lg-right form > .btn {
  background: linear-gradient(135deg, #1b4b4b, #163f40) !important;
  color: #fff !important;
  box-shadow: 0 9px 22px rgb(27 75 75 / 22%);
}
.lg-login .lg-right form > .btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #163f40, #123738) !important;
  box-shadow: 0 12px 26px rgb(27 75 75 / 25%);
}

@media (prefers-reduced-motion: reduce) {
  .lg-login *,
  .lg-login *::before,
  .lg-login *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}
`;
