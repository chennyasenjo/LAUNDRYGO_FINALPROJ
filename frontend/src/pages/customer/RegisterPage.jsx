import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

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

  // After the account is created, go to the login page
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => navigate("/login"), 1500);
    return () => clearTimeout(timer);
  }, [done, navigate]);

  const errors = useMemo(() => validate(form), [form]);

  // Show a check error only after the person touched the box or pressed the button.
  // "Already registered" errors show right away.
  const errorFor = (field) =>
    ((touched[field] || submitted) && errors[field]) || serverErrors[field];

  const update = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setServerErrors((s) => ({ ...s, [field]: undefined }));
    setNotice(null);
  };
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice(null);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const email = normalizeEmail(form.email);
      const phone = normalizePhone(form.phone);
      const password = form.password;
      const users = loadUsers();

      // The email and the phone number must not be registered yet
      const found = {};
      if (users.some((u) => u.id === email || u.email === email))
        found.email = "This email is already registered.";
      if (users.some((u) => u.id === phone || u.phone === phone))
        found.phone = "This mobile number is already registered.";
      if (Object.keys(found).length > 0) {
        setServerErrors(found);
        return;
      }

      // Hash the password. Only the salt and the hash are saved.
      const { salt, hash } = await hashPassword(password);
      saveUsers([
        ...users,
        {
          id: email,
          email,
          phone,
          name: form.name.trim(),
          address: form.address.trim(),
          salt,
          hash,
          iterations: HASH_ITERATIONS,
          createdAt: new Date().toISOString(),
        },
      ]);

      setForm((f) => ({ ...f, password: "", confirm: "" })); // clear the passwords
      setNotice({ type: "success", text: "Account created! Taking you to the login page..." });
      setDone(true);
    } catch {
      setNotice({
        type: "error",
        text: "Something went wrong. Please use https or localhost and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-reg">
      <style>{css}</style>

      <div className="lg-reg-shell">
        {/* Top bar: back button + logo */}
        <div className="top">
          <button
            type="button"
            className="back"
            aria-label="Back to login"
            onClick={() => navigate("/login")}
          >
            <BackIcon />
          </button>
          <LogoIcon />
        </div>

        <h1>Create Your Account</h1>
        <p className="sub">Join LaundryGo and keep your laundry organized.</p>

        <form onSubmit={handleSubmit} noValidate>
          {notice && (
            <div className={"notice " + notice.type} role="alert">
              {notice.text}
            </div>
          )}

          <Field
            id="name"
            label="Full Name"
            error={errorFor("name")}
            type="text"
            placeholder="Maria Santos"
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
            label="Email"
            error={errorFor("email")}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            placeholder="maria@email.com"
            autoComplete="email"
            maxLength={100}
            value={form.email}
            onChange={update("email")}
            onBlur={blur("email")}
          />

          <Field
            id="password"
            label="Password"
            error={errorFor("password")}
            type={showPassword ? "text" : "password"}
            placeholder="Create a password"
            autoComplete="new-password"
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
          {!errorFor("password") && (
            <p className="hint">
              At least 8 characters with upper case, lower case and a number.
            </p>
          )}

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

          <Field
            id="address"
            label="Address"
            error={errorFor("address")}
            type="text"
            placeholder="Cebu City, Cebu"
            autoComplete="street-address"
            maxLength={120}
            value={form.address}
            onChange={update("address")}
            onBlur={blur("address")}
          />

          {/* Terms and Privacy */}
          <div className="agree-wrap">
            <label className="check">
              <input
                type="checkbox"
                checked={form.agree}
                onChange={update("agree")}
                onBlur={blur("agree")}
                aria-invalid={!!errorFor("agree")}
              />
              <span>
                I agree to the{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() => setNotice({ type: "info", text: "The Terms page is not available yet." })}
                >
                  Terms
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() => setNotice({ type: "info", text: "The Privacy Policy page is not available yet." })}
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>
            {errorFor("agree") && <p className="error-text">{errorFor("agree")}</p>}
          </div>

          <button className="btn" type="submit" disabled={loading || done}>
            {loading ? "Please wait..." : "Create Account"}
          </button>
        </form>

        <p className="switch">
          Already have an account?
          <button type="button" className="link strong" onClick={() => navigate("/login")}>
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}

/* ---------- Small JSX pieces ---------- */

function Field({ id, label, error, right, ...inputProps }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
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
        <p className="error-text" id={id + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}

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
  <svg {...icon} width="18" height="18">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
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
const LogoIcon = () => (
  <svg width="30" height="30" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="lgRegLogo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4fc7da" />
        <stop offset="1" stopColor="#1b8a9f" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="16" stroke="url(#lgRegLogo)" strokeWidth="2.6" />
    <circle cx="20" cy="20" r="9" stroke="url(#lgRegLogo)" strokeWidth="2.6" />
    <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgRegLogo)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f" />
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f" />
  </svg>
);

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC  (checks, hashing, saving)        ║
   ║  Uses the same storage as LoginPage.jsx           ║
   ╚═══════════════════════════════════════════════════╝ */

/* ---------- Settings (must match LoginPage.jsx) ---------- */
const USERS_KEY = "laundrygo_users";
const HASH_ITERATIONS = 150000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;

/* ---------- Cleaning the input ---------- */

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

// Removes spaces and dashes. +639XXXXXXXXX becomes 09XXXXXXXXX.
function normalizePhone(value) {
  const digits = value.trim().replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? "0" + digits.slice(3) : digits;
}

/* ---------- Validation ---------- */

function validate(f) {
  const e = {};

  const name = f.name.trim();
  if (!name) e.name = "Enter your full name.";
  else if (name.length < 2) e.name = "Your name is too short.";
  else if (!/^[\p{L}\s.'-]+$/u.test(name))
    e.name = "Use letters, spaces, . ' or - only.";

  if (!f.phone.trim()) e.phone = "Enter your mobile number.";
  else if (!PHONE_RE.test(normalizePhone(f.phone)))
    e.phone = "Enter a valid mobile number (09XX XXX XXXX).";

  if (!f.email.trim()) e.email = "Enter your email.";
  else if (!EMAIL_RE.test(normalizeEmail(f.email)))
    e.email = "Enter a valid email, like maria@email.com.";

  if (!f.password) e.password = "Create a password.";
  else if (f.password.length < 8)
    e.password = "Password must be at least 8 characters.";
  else if (!(/[a-z]/.test(f.password) && /[A-Z]/.test(f.password) && /\d/.test(f.password)))
    e.password = "Use upper case, lower case and a number.";

  if (!f.confirm) e.confirm = "Confirm your password.";
  else if (f.confirm !== f.password) e.confirm = "Passwords do not match.";

  const address = f.address.trim();
  if (!address) e.address = "Enter your address.";
  else if (address.length < 5) e.address = "Please enter a fuller address.";

  if (!f.agree) e.agree = "You must agree to the Terms and Privacy Policy.";

  return e;
}

/* ---------- Password hashing (PBKDF2 + random salt) ----------
   The plain password is never saved. Only the salt and the
   hash are saved. */

const toHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

async function hashPassword(password) {
  if (!window.crypto || !window.crypto.subtle) throw new Error("no-crypto");

  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: HASH_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );

  return { salt: toHex(salt), hash: toHex(bits) };
}

/* ---------- Storage ---------- */

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — CSS  (how it looks)                     ║
   ║  All rules are scoped to .lg-reg                  ║
   ╚═══════════════════════════════════════════════════╝ */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-reg, .lg-reg * { box-sizing: border-box; }
.lg-reg h1, .lg-reg p { margin: 0; }

.lg-reg {
  --teal: #33b5c9;
  --teal-dark: #1b8a9f;
  --teal-text: #2394a8;
  --navy: #0d1b4a;
  --muted: #8a9bb5;
  --line: #e6eef3;
  --danger: #d93a4a;

  min-height: 100vh;
  background: #eef6f8;
  display: flex;
  justify-content: center;
  font-family: "Inter", sans-serif;
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}

.lg-reg-shell {
  width: 100%;
  max-width: 430px;
  min-height: 100vh;
  background: #fff;
  padding: 20px 20px 28px;
}

@media (min-width: 600px) {
  .lg-reg { align-items: center; padding: 32px 0; }
  .lg-reg-shell {
    min-height: 0;
    padding: 28px 30px 32px;
    border-radius: 32px;
    box-shadow: 0 24px 60px rgba(13, 27, 74, 0.14);
  }
}

/* ---------- Top bar ---------- */
.top { display: flex; align-items: center; gap: 14px; }
.back {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  color: var(--navy);
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(13, 27, 74, 0.14);
  transition: transform 0.15s ease;
}
.back:hover { transform: translateX(-2px); }

.lg-reg h1 { margin-top: 22px; font-size: 24px; font-weight: 800; letter-spacing: -0.01em; }
.sub { margin-top: 6px; font-size: 13px; color: var(--muted); }

/* ---------- Form ---------- */
.lg-reg form { margin-top: 22px; }
.field + .field, .hint + .field { margin-top: 16px; }

.lg-reg label:not(.check) {
  display: block;
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.input-wrap { position: relative; }
.input-wrap input {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  border: 1.5px solid var(--line);
  border-radius: 14px;
  background: #fff;
  font: inherit;
  font-size: 14px;
  color: var(--navy);
  outline: none;
  box-shadow: 0 3px 10px rgba(13, 27, 74, 0.06);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.input-wrap input::placeholder { color: #8da3b8; }
.input-wrap input:focus {
  border-color: var(--teal);
  box-shadow: 0 0 0 4px rgba(51, 181, 201, 0.15);
}
.input-wrap input.has-error { border-color: var(--danger); }
.input-wrap input.has-error:focus { box-shadow: 0 0 0 4px rgba(217, 58, 74, 0.12); }

/* Make room for the eye button */
#password, #confirm { padding-right: 44px; }
.eye {
  position: absolute;
  right: 6px;
  top: 5px;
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
.hint { margin: 6px 4px 0; font-size: 12px; color: var(--muted); }

.notice { margin-bottom: 16px; padding: 11px 14px; border-radius: 12px; font-size: 13px; line-height: 1.4; }
.notice.error { background: #fdecee; color: #b3283a; }
.notice.success { background: #e3f7ee; color: #1b7a50; }
.notice.info { background: #e8f4fb; color: #1d5f86; }

/* ---------- Agree checkbox ---------- */
.agree-wrap { margin-top: 20px; }
.check { display: flex; align-items: center; gap: 14px; font-size: 13px; color: #52627f; cursor: pointer; }
.check input {
  appearance: none;
  -webkit-appearance: none;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  margin: 0;
  border: 1.5px solid #b9d5de;
  border-radius: 7px;
  background: #fff;
  display: grid;
  place-content: center;
  cursor: pointer;
}
.check input:checked { background: var(--teal); border-color: var(--teal); }
.check input:checked::after {
  content: "";
  width: 5px;
  height: 10px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg) translate(-1px, -1px);
}
.check input[aria-invalid="true"] { border-color: var(--danger); }

.link {
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  font-weight: 700;
  color: var(--teal-text);
  cursor: pointer;
}
.link:hover { text-decoration: underline; }

/* ---------- Button + switch ---------- */
.btn {
  display: block;
  width: 100%;
  height: 50px;
  margin-top: 22px;
  border: 0;
  border-radius: 14px;
  background: var(--teal);
  color: #fff;
  font: inherit;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 10px 20px rgba(51, 181, 201, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}
.btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 24px rgba(51, 181, 201, 0.42); }
.btn:disabled { opacity: 0.7; cursor: not-allowed; }

.switch { margin-top: 14px; text-align: center; font-size: 13px; color: var(--muted); }
.switch .strong { margin-left: 4px; }
`;