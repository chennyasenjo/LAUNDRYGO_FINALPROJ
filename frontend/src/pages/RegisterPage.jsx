
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../components/shared/PortalIcon";
import { registerCustomer } from "../services/authService.js";

/* ============================================================
   LAUNDRYGO - CUSTOMER REGISTRATION
   Desktop-first, responsive registration page
   ============================================================ */

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    confirm: "",
    address: "",
    agree: false,
  });

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;

    const timer = setTimeout(() => navigate("/login"), 1500);

    return () => clearTimeout(timer);
  }, [done, navigate]);

  const errors = useMemo(() => validate(form), [form]);

  const errorFor = (field) =>
    ((touched[field] || submitted) && errors[field]) ||
    serverErrors[field];

  const update = (field) => (e) => {
    const value =
      e.target.type === "checkbox"
        ? e.target.checked
        : e.target.value;

    setForm((f) => ({ ...f, [field]: value }));

    setServerErrors((s) => ({
      ...s,
      [field]: undefined,
    }));

    setNotice(null);
  };

  const blur = (field) => () => {
    setTouched((t) => ({
      ...t,
      [field]: true,
    }));
  };

  async function handleSubmit(e) {
    e.preventDefault();

    setSubmitted(true);
    setNotice(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setLoading(true);

    try {
      await registerCustomer({
        name: form.name.trim(),
        email: normalizeEmail(form.email),
        phone: normalizePhone(form.phone),
        password: form.password,
        address: form.address.trim(),
      });

      setForm((f) => ({
        ...f,
        password: "",
        confirm: "",
      }));

      setNotice({
        type: "success",
        text: "Account created successfully! Redirecting to login...",
      });

      setDone(true);
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Registration failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-reg">
      <style>{css}</style>

      <div className="lg-reg-shell">

        {/* HEADER */}
        <header className="reg-header">

          <div className="reg-top">
            <button
              type="button"
              className="reg-back"
              aria-label="Back to login"
              onClick={() => navigate("/login")}
            >
              <BackIcon />
            </button>

            <div className="reg-brand">
              <LogoIcon />
              <span>LaundryGo</span>
            </div>
          </div>

          <div className="reg-heading">
            <h1>Create Your Account</h1>

            <p>
              Join LaundryGo and enjoy a convenient way
              to manage your laundry.
            </p>

            <div className="reg-admin-note">
              <span>Staff or Owner?</span>
              {" "}Your account must be created by the shop administrator.
              <button
                type="button"
                className="reg-link"
                onClick={() => navigate("/login")}
              >
                Sign in here
              </button>
            </div>
          </div>

        </header>

        {/* REGISTRATION CARD */}
        <form
          id="registerForm"
          className="reg-card"
          onSubmit={handleSubmit}
          noValidate
        >

          <div className="reg-card-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Fill in your details to create your customer account.</p>
            </div>

            <div className="reg-step">
              <span className="reg-step-dot"></span>
              New Account
            </div>
          </div>

          {notice && (
            <div
              className={"reg-notice " + notice.type}
              role="alert"
            >
              {notice.type === "success" ? "✓ " : "!"}
              {notice.text}
            </div>
          )}

          {/* TWO-COLUMN FORM */}
          <div className="reg-grid">

            <Field
              id="name"
              label="Full Name"
              error={errorFor("name")}
              type="text"
              placeholder="Enter your full name"
              autoComplete="name"
              maxLength={60}
              value={form.name}
              onChange={update("name")}
              onBlur={blur("name")}
            />

            <Field
              id="phone"
              label="Mobile Number"
              error={errorFor("phone")}
              type="tel"
              inputMode="tel"
              placeholder="09XX XXX XXXX"
              autoComplete="tel"
              maxLength={16}
              value={form.phone}
              onChange={update("phone")}
              onBlur={blur("phone")}
            />

            <Field
              id="email"
              label="Email Address"
              error={errorFor("email")}
              type="email"
              inputMode="email"
              autoCapitalize="none"
              placeholder="example@email.com"
              autoComplete="email"
              maxLength={100}
              value={form.email}
              onChange={update("email")}
              onBlur={blur("email")}
            />

            <Field
              id="address"
              label="Complete Address"
              error={errorFor("address")}
              type="text"
              placeholder="House No., Street, City"
              autoComplete="street-address"
              maxLength={120}
              value={form.address}
              onChange={update("address")}
              onBlur={blur("address")}
            />

            <Field
              id="password"
              label="Password"
              error={errorFor("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              autoComplete="new-password"
              maxLength={64}
              value={form.password}
              onChange={update("password")}
              onBlur={blur("password")}
              right={
                <button
                  type="button"
                  className="reg-eye"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() =>
                    setShowPassword((s) => !s)
                  }
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              }
            />

            <Field
              id="confirm"
              label="Confirm Password"
              error={errorFor("confirm")}
              type={showPassword ? "text" : "password"}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              maxLength={64}
              value={form.confirm}
              onChange={update("confirm")}
              onBlur={blur("confirm")}
            />

          </div>

          {!errorFor("password") && (
            <p className="reg-hint">
              <ShieldIcon />
              Password must contain at least 8 characters,
              one uppercase letter, one lowercase letter, and one number.
            </p>
          )}

          {/* TERMS AND CONDITIONS */}
          <div className="reg-agreement">

            <label className="reg-check">

              <input
                type="checkbox"
                checked={form.agree}
                onChange={update("agree")}
                onBlur={blur("agree")}
                aria-invalid={!!errorFor("agree")}
              />

              <span className="reg-checkmark">
                <CheckIcon />
              </span>

              <span className="reg-agree-text">
                I agree to the{" "}
                <button
                  type="button"
                  className="reg-link"
                  onClick={() =>
                    setNotice({
                      type: "info",
                      text: "The Terms page is not available yet.",
                    })
                  }
                >
                  Terms and Conditions
                </button>
                {" "}and{" "}
                <button
                  type="button"
                  className="reg-link"
                  onClick={() =>
                    setNotice({
                      type: "info",
                      text: "The Privacy Policy page is not available yet.",
                    })
                  }
                >
                  Privacy Policy
                </button>
                .
              </span>

            </label>

            {errorFor("agree") && (
              <p className="reg-error">
                {errorFor("agree")}
              </p>
            )}

          </div>

        </form>

        {/* CREATE ACCOUNT BUTTON */}
        <div className="reg-actions">

          <button
            className="reg-submit"
            type="submit"
            form="registerForm"
            disabled={loading || done}
          >
            {loading ? (
              <>
                <span className="reg-spinner"></span>
                Creating Account...
              </>
            ) : done ? (
              "Account Created ✓"
            ) : (
              <>
                Create Account
                <ArrowIcon />
              </>
            )}
          </button>

        </div>

        {/* LOGIN LINK */}
        <div className="reg-footer">
          <span>Already have an account?</span>

          <button
            type="button"
            className="reg-link reg-footer-link"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>

      </div>
    </div>
  );
}

/* ============================================================
   REUSABLE INPUT FIELD
   ============================================================ */

function Field({ id, label, error, right, ...inputProps }) {
  return (
    <div className="reg-field">

      <label htmlFor={id}>
        {label}
      </label>

      <div className={"reg-input-wrap " + (error ? "invalid" : "")}>

        <input
          id={id}
          className={error ? "has-error" : ""}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          {...inputProps}
        />

        {right}

      </div>

      {error && (
        <p className="reg-error" id={id + "-error"}>
          {error}
        </p>
      )}

    </div>
  );
}

/* ============================================================
   ICONS
   ============================================================ */

const icon = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const BackIcon = () => (
  <PictureIcon name="arrow-left" size={18} />
);

const EyeIcon = () => (
  <svg {...icon}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg {...icon}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1" />
    <path d="M9.9 9.9a3 3 0 004.2 4.2" />
  </svg>
);

const ArrowIcon = () => (
  <svg {...icon}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CheckIcon = () => (
  <svg {...icon} width="14" height="14">
    <path d="M5 12l4 4L19 6" />
  </svg>
);

const ShieldIcon = () => (
  <svg {...icon} width="15" height="15">
    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const LogoIcon = () => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        id="lgRegLogo"
        x1="0"
        y1="0"
        x2="1"
        y2="1"
      >
        <stop offset="0" stopColor="#4fc7da" />
        <stop offset="1" stopColor="#1b8a9f" />
      </linearGradient>
    </defs>

    <circle
      cx="20"
      cy="20"
      r="16"
      stroke="url(#lgRegLogo)"
      strokeWidth="2.6"
    />

    <circle
      cx="20"
      cy="20"
      r="9"
      stroke="url(#lgRegLogo)"
      strokeWidth="2.6"
    />

    <path
      d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0"
      stroke="url(#lgRegLogo)"
      strokeWidth="2"
      strokeLinecap="round"
    />

    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f" />
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f" />
  </svg>
);

/* ============================================================
   VALIDATION AND HELPERS
   ============================================================ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function normalizePhone(value) {
  const digits = value.trim().replace(/[\s()-]/g, "");

  return digits.startsWith("+63")
    ? "0" + digits.slice(3)
    : digits;
}

function validate(f) {
  const e = {};

  const name = f.name.trim();

  if (!name) {
    e.name = "Enter your full name.";
  } else if (name.length < 2) {
    e.name = "Your name is too short.";
  } else if (!/^[\p{L}\s.'-]+$/u.test(name)) {
    e.name = "Use letters, spaces, . ' or - only.";
  }

  if (!f.phone.trim()) {
    e.phone = "Enter your mobile number.";
  } else if (!PHONE_RE.test(normalizePhone(f.phone))) {
    e.phone = "Enter a valid mobile number (09XX XXX XXXX).";
  }

  if (!f.email.trim()) {
    e.email = "Enter your email.";
  } else if (!EMAIL_RE.test(normalizeEmail(f.email))) {
    e.email = "Enter a valid email address.";
  }

  if (!f.password) {
    e.password = "Create a password.";
  } else if (f.password.length < 8) {
    e.password = "Password must be at least 8 characters.";
  } else if (
    !(
      /[a-z]/.test(f.password) &&
      /[A-Z]/.test(f.password) &&
      /\d/.test(f.password)
    )
  ) {
    e.password = "Use uppercase, lowercase and a number.";
  }

  if (!f.confirm) {
    e.confirm = "Confirm your password.";
  } else if (f.confirm !== f.password) {
    e.confirm = "Passwords do not match.";
  }

  const address = f.address.trim();

  if (!address) {
    e.address = "Enter your address.";
  } else if (address.length < 5) {
    e.address = "Please enter a fuller address.";
  }

  if (!f.agree) {
    e.agree = "You must agree to the Terms and Privacy Policy.";
  }

  return e;
}

/* ============================================================
   PROFESSIONAL DESKTOP-FIRST CSS
   ============================================================ */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-reg,
.lg-reg * {
  box-sizing: border-box;
}

.lg-reg h1,
.lg-reg h2,
.lg-reg p {
  margin: 0;
}

.lg-reg button,
.lg-reg input {
  font-family: inherit;
}

.lg-reg {
  --teal: #24a9bc;
  --teal-dark: #087f91;
  --teal-deep: #076c7d;
  --navy: #172b45;
  --text: #344d67;
  --muted: #7188a3;
  --border: #d6e6ef;
  --danger: #d93a4a;

  width: 100%;
  min-height: 100vh;
  min-height: 100svh;
  padding: 16px 24px;

  display: flex;
  justify-content: center;
  align-items: center;

  background:
    radial-gradient(
      ellipse at 50% 0%,
      #ffffff 0%,
      #f4fbfd 48%,
      #eaf4f7 100%
    );

  color: var(--navy);
  font-family: "Inter", sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* MAIN CONTAINER */

.lg-reg-shell {
  width: 100%;
  max-width: 920px;
  margin: auto;
}

/* HEADER */

.reg-header {
  margin-bottom: 13px;
}

.reg-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.reg-back {
  position: absolute;
  left: 0;
}

.reg-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--teal-dark);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.reg-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--teal-dark);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.reg-back {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;

  border: 1px solid #dce9ef;
  border-radius: 50%;

  background: #ffffff;
  color: #55728c;

  cursor: pointer;
  transition: all .22s ease;
  box-shadow: 0 3px 10px rgba(24, 73, 91, .06);
}

.reg-back:hover {
  color: #ffffff;
  background: var(--teal-dark);
  border-color: var(--teal-dark);
  transform: translateX(-3px);
  box-shadow: 0 5px 14px rgba(8, 127, 145, .20);
}

.reg-heading {
  text-align: center;
}

.reg-heading h1 {
  font-size: clamp(23px, 2.7vw, 30px);
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -1px;
  color: #142c46;
}

.reg-heading > p {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.45;
  color: #526d88;
}

.reg-admin-note {
  margin-top: 6px;
  font-size: 11px;
  line-height: 1.5;
  color: #657e96;
}

.reg-admin-note span {
  color: #334f69;
  font-weight: 700;
  margin-right: 3px;
}

/* CARD - MATCHES LOGIN DESIGN */

.lg-reg .reg-card {
  width: 100%;
  max-width: 615px;
  margin-inline: auto;
  padding: 22px 28px 20px;

  border: 2px solid #8cdeea;
  border-radius: 26px !important;

  background: rgba(245, 251, 253, .97);

  box-shadow:
    0 12px 30px rgba(23, 119, 137, .12),
    0 2px 8px rgba(23, 119, 137, .06);

  transition:
    transform .25s ease,
    box-shadow .25s ease,
    border-color .25s ease;
}

.lg-reg .reg-card:hover {
  transform: translateY(-4px);
  border-color: #69d1e0;
  box-shadow:
    0 15px 38px rgba(23, 119, 137, .15),
    0 2px 8px rgba(23, 119, 137, .06);
}

/* CARD HEADER */

.reg-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 16px;
}

.reg-card-heading h2 {
  font-size: 16px;
  font-weight: 800;
  color: #193750;
}

.reg-card-heading p {
  margin-top: 5px;
  font-size: 12px;
  color: #71869d;
  line-height: 1.5;
}

.reg-step {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  padding: 9px 13px;
  border: 1px solid #ccebf0;
  border-radius: 20px;

  background: #e9f8fa;
  color: #167f91;

  font-size: 11px;
  font-weight: 700;
}

.reg-step-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #20a9bc;
  box-shadow: 0 0 0 3px rgba(32, 169, 188, .12);
}

/* FORM GRID */

.reg-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 22px;
  row-gap: 12px;
}

.reg-field {
  min-width: 0;
}

.reg-field > label {
  display: block;
  margin-bottom: 6px;

  font-size: 12px;
  font-weight: 800;
  letter-spacing: .045em;
  text-transform: uppercase;

  color: #587692;
}

/* INPUTS */

.reg-input-wrap {
  position: relative;
  width: 100%;
}

.reg-input-wrap input {
  width: 100%;
  height: 46px;

  display: block;

  padding: 0 13px;

  border: 1px solid #dce8f2;
  border-radius: 14px;

  background: #e8f0fc;

  color: #172b45;
  font-size: 13px;
  font-weight: 500;

  outline: none;

  box-shadow:
    inset 0 1px 2px rgba(32, 66, 100, .02),
    0 2px 5px rgba(32, 66, 100, .025);

  transition:
    border-color .2s ease,
    background .2s ease,
    box-shadow .2s ease;
}

.reg-input-wrap input::placeholder {
  color: #8398ae;
  opacity: 1;
  font-weight: 400;
}

.reg-input-wrap input:hover {
  background: #eef4ff;
  border-color: #a9dce6;
}

.reg-input-wrap input:focus {
  background: #ffffff;
  border-color: #42b9cb;

  box-shadow:
    0 0 0 3px rgba(51, 181, 201, .15),
    0 3px 8px rgba(22, 104, 125, .05);
}

.reg-input-wrap.invalid input,
.reg-input-wrap input.has-error {
  border-color: #df6570;
  background: #fff9fa;
}

.reg-input-wrap.invalid input:focus {
  box-shadow: 0 0 0 3px rgba(217, 58, 74, .10);
}

/* PASSWORD EYE */

#password,
#confirm {
  padding-right: 48px;
}

.reg-eye {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);

  width: 36px;
  height: 36px;

  display: grid;
  place-items: center;

  border: none;
  border-radius: 9px;
  background: transparent;

  color: #819db6;
  cursor: pointer;

  transition: all .2s ease;
}

.reg-eye:hover {
  color: var(--teal-dark);
  background: rgba(42, 172, 190, .10);
}

/* HINT AND ERRORS */

.reg-hint {
  display: flex;
  align-items: center;
  gap: 7px;

  margin-top: 8px;
  color: #6a849d;
  font-size: 11px;
  line-height: 1.5;
}

.reg-hint svg {
  flex-shrink: 0;
  color: #269db0;
}

.reg-error {
  margin: 6px 3px 0;
  color: var(--danger);
  font-size: 11px;
  line-height: 1.5;
}

/* NOTICE */

.reg-notice {
  padding: 12px 15px;
  margin-bottom: 20px;

  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.6;
}

.reg-notice.error {
  background: #fff0f1;
  border: 1px solid #f3c8cd;
  color: #b3283a;
}

.reg-notice.success {
  background: #e8f8ef;
  border: 1px solid #bce8ce;
  color: #187b50;
}

.reg-notice.info {
  background: #eaf5fc;
  border: 1px solid #c9e3f1;
  color: #286487;
}

/* AGREEMENT */

.reg-agreement {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #dce9ee;
}

.reg-check {
  display: flex;
  align-items: center;
  gap: 11px;

  width: fit-content;
  cursor: pointer;
}

.reg-check input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.reg-checkmark {
  width: 21px;
  height: 21px;
  flex-shrink: 0;

  display: grid;
  place-items: center;

  border: 1.5px solid #a8c3d1;
  border-radius: 5px;

  background: #ffffff;
  color: transparent;

  transition: all .2s ease;
}

.reg-check:hover .reg-checkmark {
  border-color: var(--teal);
  box-shadow: 0 0 0 3px rgba(51, 181, 201, .09);
}

.reg-check input:checked + .reg-checkmark {
  color: #ffffff;
  background: var(--teal-dark);
  border-color: var(--teal-dark);
}

.reg-check input:focus-visible + .reg-checkmark {
  outline: 3px solid rgba(51, 181, 201, .25);
  outline-offset: 2px;
}

.reg-check input[aria-invalid="true"] + .reg-checkmark {
  border-color: var(--danger);
}

.reg-agree-text {
  font-size: 12px;
  line-height: 1.6;
  color: #526b84;
}

/* LINKS */

.reg-link {
  padding: 0;
  border: none;
  background: transparent;

  color: #078fa4;
  font-size: inherit;
  font-weight: 800;

  cursor: pointer;

  transition: color .2s ease;
}

.reg-link:hover {
  color: #075d70;
  text-decoration: underline;
}

.reg-link:focus-visible {
  outline: 2px solid #39b7ca;
  outline-offset: 3px;
  border-radius: 3px;
}

.reg-admin-note .reg-link {
  margin-left: 5px;
}

/* CREATE ACCOUNT BUTTON */

.reg-actions {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}

.lg-reg .reg-submit {
  width: min(100%, 320px);
  min-height: 48px;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 11px;

  padding: 0 24px;

  border: 1px solid transparent;
  border-radius: 17px !important;

  background: linear-gradient(
    110deg,
    #209caf,
    #087c8f
  );

  color: #ffffff;

  font-size: 14px;
  font-weight: 800;
  letter-spacing: .025em;

  cursor: pointer;

  box-shadow:
    0 8px 20px rgba(8, 127, 145, .23),
    0 2px 5px rgba(8, 127, 145, .12);

  transition:
    transform .22s ease,
    box-shadow .22s ease,
    background .22s ease;
}

.reg-submit svg {
  width: 19px;
  height: 19px;
  transition: transform .2s ease;
}

.reg-submit:hover:not(:disabled) {
  background: linear-gradient(
    110deg,
    #087f91,
    #056b7d
  );

  transform: translateY(-3px);

  box-shadow:
    0 13px 25px rgba(8, 127, 145, .30),
    0 3px 7px rgba(8, 127, 145, .15);
}

.reg-submit:hover:not(:disabled) svg {
  transform: translateX(4px);
}

.reg-submit:active:not(:disabled) {
  transform: translateY(-1px);
}

.reg-submit:focus-visible {
  outline: 3px solid rgba(51, 181, 201, .35);
  outline-offset: 4px;
}

.reg-submit:disabled {
  opacity: .75;
  cursor: not-allowed;
}

/* LOADING SPINNER */

.reg-spinner {
  width: 17px;
  height: 17px;

  border: 2px solid rgba(255, 255, 255, .35);
  border-top-color: #ffffff;
  border-radius: 50%;

  animation: reg-spin .7s linear infinite;
}

@keyframes reg-spin {
  to {
    transform: rotate(360deg);
  }
}

/* FOOTER */

.reg-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;

  margin-top: 12px;

  color: #627c95;
  font-size: 13px;
  font-weight: 500;
}

.reg-footer-link {
  font-size: 13px;
}

/* ============================================================
   RESPONSIVE TABLET
   ============================================================ */

@media (max-width: 760px) {
  .lg-reg {
    padding: 14px 18px;
  }

  .lg-reg-shell {
    max-width: 650px;
  }

  .lg-reg .reg-card {
    padding: 20px 22px 18px;
    border-radius: 25px !important;
  }

  .reg-grid {
    column-gap: 16px;
    row-gap: 11px;
  }
}

/* ============================================================
   RESPONSIVE MOBILE
   ============================================================ */

@media (max-width: 560px) {
  .lg-reg {
    padding: 10px 12px;
    align-items: center;
  }

  .lg-reg-shell {
    max-width: 100%;
  }

  .reg-header {
    margin-bottom: 11px;
  }

  .reg-top {
    margin-bottom: 10px;
  }

  .reg-brand {
    font-size: 17px;
  }

  .reg-heading h1 {
    font-size: 22px;
  }

  .reg-heading > p {
    font-size: 11px;
  }

  .reg-admin-note {
    margin-top: 5px;
    font-size: 10px;
    line-height: 1.4;
  }

  .lg-reg .reg-card {
    padding: 16px 14px 15px;
    border-radius: 22px !important;
    border-width: 1.5px;
  }

  .reg-card-heading {
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 12px;
  }

  .reg-card-heading h2 {
    font-size: 13px;
  }

  .reg-card-heading p {
    margin-top: 3px;
    font-size: 10px;
  }

  .reg-step {
    gap: 6px;
    padding: 5px 7px;
    font-size: 9px;
  }

  .reg-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 9px;
    row-gap: 10px;
  }

  .reg-input-wrap input {
    height: 42px;
    padding: 0 8px;
    font-size: 11px;
  }

  .reg-field > label {
    margin-bottom: 4px;
    font-size: 9px;
  }

  .reg-hint {
    align-items: flex-start;
    gap: 5px;
    margin-top: 7px;
    font-size: 9px;
    line-height: 1.35;
  }

  .reg-agreement {
    margin-top: 10px;
    padding-top: 9px;
  }

  .reg-agree-text {
    font-size: 10px;
    line-height: 1.4;
  }

  .reg-actions {
    margin-top: 11px;
  }

  .reg-submit {
    width: min(100%, 320px);
    min-height: 45px;
    font-size: 12px;
  }

  .reg-footer {
    margin-top: 10px;
    font-size: 11px;
  }
}

/* SMALL MOBILE */

@media (max-width: 360px) {
  .lg-reg {
    padding-left: 9px;
    padding-right: 9px;
  }

  .reg-card {
    padding-left: 10px;
    padding-right: 10px;
  }

  .reg-step {
    font-size: 9px;
    gap: 5px;
  }

  .reg-input-wrap input {
    padding-left: 6px;
    padding-right: 6px;
    font-size: 10px;
  }
}

@media (max-height: 720px) {
  .lg-reg {
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .reg-header {
    margin-bottom: 8px;
  }

  .reg-top {
    margin-bottom: 7px;
  }

  .reg-card {
    padding-top: 16px;
    padding-bottom: 14px;
  }

  .reg-card-heading {
    margin-bottom: 10px;
  }

  .reg-grid {
    row-gap: 8px;
  }

  .reg-input-wrap input {
    height: 40px;
  }

  .reg-agreement {
    margin-top: 9px;
    padding-top: 8px;
  }

  .reg-actions {
    margin-top: 9px;
  }

  .reg-submit {
    min-height: 42px;
  }

  .reg-footer {
    margin-top: 8px;
  }
}

@media (min-width: 761px) and (max-height: 500px) {
  .lg-reg {
    padding-top: 4px;
    padding-bottom: 4px;
  }

  .reg-header {
    margin-bottom: 5px;
  }

  .reg-top {
    margin-bottom: 4px;
  }

  .reg-heading h1 {
    font-size: 20px;
    line-height: 1.1;
  }

  .reg-heading > p,
  .reg-admin-note {
    margin-top: 3px;
    font-size: 10px;
    line-height: 1.3;
  }

  .lg-reg .reg-card {
    padding: 9px 18px 8px;
  }

  .reg-card-heading {
    margin-bottom: 7px;
  }

  .reg-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 14px;
    row-gap: 6px;
  }

  .reg-field > label {
    margin-bottom: 2px;
    font-size: 10px;
  }

  .reg-input-wrap input {
    height: 34px;
    padding: 0 10px;
    font-size: 12px;
  }

  .reg-hint {
    margin-top: 5px;
    font-size: 9px;
    line-height: 1.2;
  }

  .reg-agreement {
    margin-top: 7px;
    padding-top: 6px;
  }

  .reg-actions {
    margin-top: 6px;
  }

  .reg-submit {
    min-height: 36px;
  }

  .reg-footer {
    margin-top: 5px;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  .lg-reg *,
  .lg-reg *::before,
  .lg-reg *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
  }
}
`;
