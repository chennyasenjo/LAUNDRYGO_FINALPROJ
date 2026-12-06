import { roleCodeFor, roleIdFor } from "../constants/roles.js";

/* =========================================================
   ADMIN SERVICE  (src/services/adminService.js)

   All admin data, rules and checks live in this one file.

   Right now the data is saved in the browser (localStorage)
   so you can test without a backend. When your backend is
   ready, replace the functions in PART 2 with calls to your
   api.js / orderService.js. The pages do not need changes
   as long as the functions keep the same names and results.

   PART 1  Settings and small helpers
   PART 2  Checks (validation)
   PART 3  Password hashing
   PART 4  Accounts, login and audit log
   PART 5  Orders, payments, services, settings
   PART 6  Numbers for the dashboard and reports
   PART 7  CSV export
========================================================= */
import { ApiError, apiRequest } from "./api.js";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — SETTINGS AND SMALL HELPERS              ║
   ╚═══════════════════════════════════════════════════╝ */

const KEY = {
  accounts: "laundrygo_admin_accounts",
  session: "laundrygo_admin_session",
  orders: "laundrygo_admin_orders",
  services: "laundrygo_admin_services",
  audit: "laundrygo_admin_audit",
  notes: "laundrygo_admin_notifications",
  settings: "laundrygo_admin_settings",
  rewards: "laundrygo_admin_rewards",
};

const HASH_ITERATIONS = 150000;

export const PENDING = "Pending Approval";
export const REJECTED = "Rejected";
export const FLOW = [
  "Received",
  "Weighed",
  "Paid",
  "Washing",
  "Drying",
  "Folding",
  "Ready for Pickup",
  "Released",
];
export const GROUPS = ["All", "Pending", "Accepted", "Processing", "Ready", "Completed", "Rejected"];
export const PAYMENT_METHODS = ["Cash", "GCash"];
export const EST_OPTIONS = ["24 hours", "24–48 hours", "48–72 hours"];
export const REJECT_REASONS = [
  "Fully booked on that date",
  "Service not available",
  "Drop-off slot unavailable",
  "Outside service area",
  "Other",
];

// Which group an order status belongs to (used by the filter chips)
export function groupOf(status) {
  if (status === PENDING) return "Pending";
  if (status === REJECTED) return "Rejected";
  if (["Received", "Weighed", "Paid"].includes(status)) return "Accepted";
  if (["Washing", "Drying", "Folding"].includes(status)) return "Processing";
  if (status === "Ready for Pickup") return "Ready";
  return "Completed";
}

/* ---------- Saving and reading ---------- */

// Read a list. If it was never saved, save the sample data first.
function ensure(key, makeSeed) {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return makeSeed();
  }
  if (raw === null) {
    const value = makeSeed();
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
    return value;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return makeSeed();
  }
}

// Save a list and tell the pages that something changed
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("lg-admin-change"));
}

/* ---------- Small helpers ---------- */
const uid = (prefix) => prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
const nowIso = () => new Date().toISOString();
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const round1 = (n) => Math.round((Number(n) + Number.EPSILON) * 10) / 10;

export function peso(n) {
  const num = Number(n) || 0;
  return "₱" + num.toLocaleString("en-PH", { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 });
}
export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";
export const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";
const shortDate = (d) => d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const startOfWeek = (d) => addDays(startOfDay(d), -((new Date(d).getDay() + 6) % 7)); // Monday
export const dayKey = (d) => {
  const x = new Date(d);
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
};

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — CHECKS (VALIDATION)                     ║
   ║  Each check returns an object like                ║
   ║  { fieldName: "error message" }. Empty = all good ║
   ╚═══════════════════════════════════════════════════╝ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^09\d{9}$/;
const MONEY_RE = /^\d+(\.\d{1,2})?$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const normalizeEmail = (v) => v.trim().toLowerCase();
export function normalizePhone(v) {
  const digits = v.trim().replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? "0" + digits.slice(3) : digits;
}

export function passwordError(pw) {
  if (!pw) return "Enter a password.";
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (pw.length > 64) return "Password must be 64 characters or less.";
  if (!(/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw))) return "Use upper case, lower case and a number.";
  return "";
}

const nameError = (value) => {
  const name = value.trim();
  if (!name) return "Enter the full name.";
  if (name.length < 2) return "The name is too short.";
  if (name.length > 60) return "The name must be 60 characters or less.";
  if (!/^\p{L}+(?:\s+\p{L}+)*$/u.test(name)) return "Use letters and spaces only.";
  return "";
};

export function validateLogin(f) {
  const e = {};
  const id = f.identifier.trim();
  // Accept: email, staff ID (ST-001), or any non-empty username
  if (!id) {
    e.identifier = "Enter your username.";
  } else if (id.length < 2) {
    e.identifier = "Username is too short.";
  } else if (!/^[A-Za-z0-9._@+-]{2,100}$/.test(id)) {
    e.identifier = "Enter a valid username or email.";
  }
  if (!f.password) e.password = "Enter your password.";
  return e;
}

export function validateOwnerSetup(f) {
  const e = {};
  const n = nameError(f.name);
  if (n) e.name = n;
  if (!f.email.trim()) e.email = "Enter your email.";
  else if (!EMAIL_RE.test(normalizeEmail(f.email))) e.email = "Enter a valid email.";
  const p = passwordError(f.password);
  if (p) e.password = p;
  if (!f.confirm) e.confirm = "Confirm the password.";
  else if (f.confirm !== f.password) e.confirm = "Passwords do not match.";
  return e;
}

export function validateStaffForm(f, accounts) {
  const e = {};
  const n = nameError(f.name);
  if (n) e.name = n;
  if (!f.email.trim()) e.email = "Enter the email.";
  else if (!EMAIL_RE.test(normalizeEmail(f.email))) e.email = "Enter a valid email.";
  else if (accounts.some((a) => a.email === normalizeEmail(f.email))) e.email = "This email already has an account.";
  if (!["owner", "staff"].includes(f.role)) e.role = "Choose a role.";
  const p = passwordError(f.password);
  if (p) e.password = p;
  return e;
}

export function validateProfile(f) {
  const e = {};
  const n = nameError(f.name);
  if (n) e.name = n;
  if (f.phone.trim() && !PHONE_RE.test(f.phone.trim())) e.phone = "Enter an 11-digit mobile number starting with 09.";
  return e;
}

export function validatePasswordChange(f) {
  const e = {};
  if (!f.current) e.current = "Enter your current password.";
  const p = passwordError(f.next);
  if (p) e.next = p;
  else if (f.next === f.current) e.next = "The new password must be different.";
  if (!f.confirm) e.confirm = "Confirm the new password.";
  else if (f.confirm !== f.next) e.confirm = "Passwords do not match.";
  return e;
}

export function validateServiceForm(f, services, editingId) {
  const e = {};
  const name = f.name.trim();
  if (!name) e.name = "Enter the service name.";
  else if (name.length < 2 || name.length > 40) e.name = "The name must be 2 to 40 characters.";
  else if (!/^[\p{L}\p{N}\s&,.'()-]+$/u.test(name)) e.name = "Use letters, numbers and & , . ' ( ) - only.";
  else if (services.some((s) => s.id !== editingId && s.name.toLowerCase() === name.toLowerCase()))
    e.name = "A service with this name already exists.";

  const price = String(f.pricePerKg).trim();
  if (!price) e.pricePerKg = "Enter the price per kg.";
  else if (!MONEY_RE.test(price)) e.pricePerKg = "Use a number like 30 or 30.50.";
  else if (Number(price) <= 0) e.pricePerKg = "The price must be more than 0.";
  else if (Number(price) > 10000) e.pricePerKg = "The price must be ₱10,000 or less.";

  const desc = f.description.trim();
  if (desc.length < 10) e.description = "Write at least 10 characters.";
  else if (desc.length > 140) e.description = "Keep it to 140 characters or less.";

  if (!EST_OPTIONS.includes(f.est)) e.est = "Choose the estimated time.";

  const photo = f.photo.trim();
  // Accept both URLs and Base64 data URLs
  if (photo) {
    const isUrl = /^https?:\/\/\S+$/i.test(photo);
    const isBase64 = /^data:image\/(png|jpg|jpeg|gif|webp);base64,/.test(photo);
    if (!isUrl && !isBase64) {
      e.photo = "Invalid image format.";
    } else if (isUrl && photo.length > 300) {
      e.photo = "URL is too long.";
    } else if (isBase64 && photo.length > 10 * 1024 * 1024) {
      e.photo = "Image is too large. Maximum 10MB.";
    }
  }
  return e;
}

export function validateSettingsForm(f) {
  const e = {};
  const gcashAccountName = String(f.gcashAccountName || "").trim();
  const name = f.businessName.trim();
  if (name.length < 2 || name.length > 60) e.businessName = "Enter a name with 2 to 60 characters.";
  if (!f.phone.trim()) e.phone = "Enter the shop mobile number.";
  else if (!PHONE_RE.test(normalizePhone(f.phone))) e.phone = "Enter a valid mobile number (09XX XXX XXXX).";
  if (!f.email.trim()) e.email = "Enter the shop email.";
  else if (!EMAIL_RE.test(normalizeEmail(f.email))) e.email = "Enter a valid email.";
  const address = f.address.trim();
  if (address.length < 5 || address.length > 120) e.address = "Enter an address with 5 to 120 characters.";
  if (!TIME_RE.test(f.open)) e.open = "Choose the opening time.";
  if (!TIME_RE.test(f.close)) e.close = "Choose the closing time.";
  else if (TIME_RE.test(f.open) && f.close <= f.open) e.close = "Closing time must be after the opening time.";
  if (f.gcashNumber.trim() && !PHONE_RE.test(normalizePhone(f.gcashNumber))) e.gcashNumber = "Enter a valid GCash number.";
  if (f.gcashNumber.trim() && !gcashAccountName) e.gcashAccountName = "Enter the GCash account name.";
  if (gcashAccountName.length > 120) e.gcashAccountName = "GCash account name must be 120 characters or fewer.";
  if (!f.gcashNumber.trim() && gcashAccountName) e.gcashNumber = "Enter a GCash number for this account name.";
  return e;
}

export function validateWeight(value) {
  const v = String(value).trim();
  if (!v) return "Enter the weight in kg.";
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return "Use a number like 4.5";
  if (Number(v) < 0.5) return "The weight must be at least 0.5 kg.";
  if (Number(v) > 50) return "The weight must be 50 kg or less.";
  return "";
}

export function validateReason(text, min = 8) {
  const t = text.trim();
  if (!t) return "Please write a reason.";
  if (t.length < min) return "Write at least " + min + " characters.";
  if (t.length > 200) return "Keep it to 200 characters or less.";
  return "";
}

export function validateReject(f) {
  const e = {};
  if (!REJECT_REASONS.includes(f.reason)) e.reason = "Choose a reason.";
  const note = f.note.trim();
  if (f.reason === "Other" && note.length < 5) e.note = "Please explain (at least 5 characters).";
  else if (note.length > 200) e.note = "Keep it to 200 characters or less.";
  return e;
}

export function validateReturn(f, order) {
  const e = {};
  const current = FLOW.indexOf(order.status);
  const target = FLOW.indexOf(f.toStatus);
  if (target < 0 || target >= current) e.toStatus = "Choose an earlier step.";
  const r = validateReason(f.reason);
  if (r) e.reason = r;
  return e;
}

export function validatePaymentForm(f, order, orders) {
  const e = {};
  if (!PAYMENT_METHODS.includes(f.method)) e.method = "Choose a payment method.";
  const amount = String(f.amount).trim();
  if (!amount) e.amount = "Enter the amount.";
  else if (!MONEY_RE.test(amount)) e.amount = "Use a number like 186 or 186.50.";
  else if (Math.abs(Number(amount) - order.total) > 0.009) e.amount = "The amount must be exactly " + peso(order.total) + ".";
  if (f.method !== "Cash") {
    const ref = f.reference.trim();
    if (!ref) e.reference = "Enter the reference number.";
    else if (!/^[A-Za-z0-9-]{6,32}$/.test(ref)) e.reference = "Use 6 to 32 letters, numbers or dashes.";
    else if (orders.some((o) => o.id !== order.id && o.payment.reference && o.payment.reference.toLowerCase() === ref.toLowerCase()))
      e.reference = "This reference number is used on another order.";
  }
  return e;
}

export function validateDateRange(f) {
  const e = {};
  if (!f.from) e.from = "Choose a start date.";
  if (!f.to) e.to = "Choose an end date.";
  if (f.from && f.to) {
    if (f.from > f.to) e.to = "The end date must be after the start date.";
    else {
      const days = (new Date(f.to) - new Date(f.from)) / 86400000 + 1;
      if (days > 365) e.to = "Choose a range of 1 year or less.";
      else if (f.groupBy === "daily" && days > 92) e.to = "Daily view allows up to 92 days. Use weekly for longer.";
    }
  }
  if (f.to && !e.to && f.to > dayKey(new Date())) e.to = "The end date cannot be in the future.";
  return e;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — PASSWORD HASHING (PBKDF2 + salt)        ║
   ║  Passwords are never saved. Only the hash is.     ║
   ╚═══════════════════════════════════════════════════╝ */

const toHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

async function hashPassword(password, saltHex, iterations = HASH_ITERATIONS) {
  if (!window.crypto || !window.crypto.subtle) throw new Error("no-crypto");
  const salt = saltHex ? fromHex(saltHex) : window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await window.crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return { salt: toHex(salt), hash: toHex(bits), iterations };
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function checkPassword(password, account) {
  const { hash } = await hashPassword(password, account.salt, account.iterations);
  return safeEqual(hash, account.hash);
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 4 — ACCOUNTS, LOGIN AND AUDIT LOG           ║
   ╚═══════════════════════════════════════════════════╝ */

const fail = (error) => ({ ok: false, error });
const OK = { ok: true };

export const getAccounts = () => ensure(KEY.accounts, () => []);
export const hasAccounts = () => getAccounts().length > 0;
const publicAccount = (account) => Object.fromEntries(
  Object.entries(account).filter(([key]) => !["salt", "hash", "iterations"].includes(key)),
);
export async function getTeam() {
  if (currentAccount()?.serverAuth) {
    const accounts = await apiRequest("/api/owner/accounts");
    return accounts.map((account) => ({
      id: String(account.id),
      accountId: String(account.id),
      name: account.name || "",
      email: account.email || "",
      phone: account.phone || "",
      role: account.role || roleCodeFor(account.roleId),
      roleId: Number(account.roleId) || roleIdFor(account.role),
      active: Boolean(account.isActive),
      createdAt: account.createdAt,
    }));
  }
  return getAccounts().map(publicAccount);
}

/* ---------- Session ---------- */
export function getSession() {
  try {
    const raw = sessionStorage.getItem(KEY.session) || localStorage.getItem(KEY.session);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function clearSession() {
  try {
    sessionStorage.removeItem(KEY.session);
  } catch {
    /* ignore unavailable session storage */
  }
  try {
    localStorage.removeItem(KEY.session);
  } catch {
    /* ignore unavailable local storage */
  }
}

// The account that is logged in now. Returns null if the
// account was deactivated, so the person is signed out.
export function currentAccount() {
  const session = getSession();
  if (!session) return null;
  const withSavedPhoto = (account) => {
    if (!account) return account;
    try {
      const key = `laundrygo_profile_photo_v1_${account.role}_${account.id}`;
      const profilePhoto = localStorage.getItem(key);
      return profilePhoto ? { ...account, profilePhoto } : account;
    } catch {
      return account;
    }
  };
  if (session.serverAuth) {
    try {
      const cached = JSON.parse(localStorage.getItem("laundrygo_backend_staff_account") || "null");
      return withSavedPhoto(cached && String(cached.id) === String(session.id) ? cached : null);
    } catch {
      return null;
    }
  }
  const account = getAccounts().find((a) => a.id === session.id);
  return withSavedPhoto(account && account.active ? publicAccount(account) : null);
}

export async function getAuthenticatedAccount() {
  try {
    const account = await apiRequest("/api/auth/me");
    if (account.role !== "owner" && account.role !== "staff") return null;
    return {
      ...account,
      id: String(account.id),
      staffId: account.email || account.phone || "",
      active: true,
      serverAuth: true,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function logout() {
  const account = currentAccount();
  const session = getSession();
  try {
    if (session?.serverAuth) await apiRequest("/api/auth/logout", { method: "POST" });
  } finally {
    log("Logged out", account ? account.staffId : "");
    clearSession();
    try {
      localStorage.removeItem("laundrygo_backend_staff_account");
    } catch {
      /* ignore unavailable local storage */
    }
    window.dispatchEvent(new Event("lg-admin-change"));
  }
}

const actorName = () => {
  const me = currentAccount();
  return me ? me.name : "System";
};

/* ---------- Audit log ---------- */
export const getAudit = () => ensure(KEY.audit, () => []);

export async function getOwnerAuditLogs(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value);
    }
  });

  const query = params.toString();
  const result = await apiRequest(
    `/api/owner/audit-logs${query ? `?${query}` : ""}`
  );

  return {
    ...result,
    items: (result.items || []).map((item) => {
      const actorName = item.actorName || "System";
      const actorRole = item.actorRole || "system";

      return {
        ...item,
        id: item.id,
        actor: actorRole === "system"
          ? actorName
          : `${actorName} (${actorRole})`,
        action: item.action || "",
        target: item.entityId
          ? `${item.entityType || ""} #${item.entityId}`
          : item.entityType || "",
        detail: "",
        at: item.createdAt,
        status: "success",
      };
    }),
  };
}

export async function getOwnerReport(from, to) {
  const params = new URLSearchParams({ from, to });
  return apiRequest(`/api/owner/reports?${params.toString()}`);
}

export function log(action, target = "", detail = "", actorOverride) {
  const me = currentAccount();
  const actor = actorOverride || (me ? me.name + " (" + me.role + ")" : "System");
  const list = getAudit();
  list.unshift({ id: uid("A"), at: nowIso(), actor, action, target, detail });
  write(KEY.audit, list.slice(0, 500));
}

/* ---------- Notifications ---------- */
export const getNotifications = () => ensure(KEY.notes, seedNotifications);

export function notify(title, text, link = "") {
  const list = getNotifications();
  list.unshift({ id: uid("N"), at: nowIso(), title, text, read: false, link });
  write(KEY.notes, list.slice(0, 100));
}
export function markRead(id) {
  const notes = getNotifications();
  if (!notes.some((n) => n.id === id && !n.read)) return;
  write(KEY.notes, notes.map((n) => (n.id === id ? { ...n, read: true } : n)));
  log("Notification marked read", id);
}
export function markAllRead() {
  const notes = getNotifications();
  if (!notes.some((n) => !n.read)) return;
  write(KEY.notes, notes.map((n) => ({ ...n, read: true })));
  log("All notifications marked read");
}

/* ---------- Setup and login ---------- */
export async function createOwner({ name, email, password }) {
  if (hasAccounts()) return fail("Setup is already done. Please sign in.");
  const cred = await hashPassword(password);
  const account = {
    id: uid("U"),
    staffId: "OW-001",
    name: name.trim(),
    email: normalizeEmail(email),
    phone: "",
    role: "owner",
    active: true,
    createdAt: nowIso(),
    lastLoginAt: null,
    ...cred,
  };
  write(KEY.accounts, [account]);
  log("Owner account created", account.staffId, "", account.name + " (owner)");
  return OK;
}

export async function loginAdmin(identifier, password, remember) {
  try {
    const user = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password, rememberMe: remember }),
    });
    if (user.role !== "owner" && user.role !== "staff") {
      await apiRequest("/api/auth/logout", { method: "POST" });
      return fail("This account does not have staff or owner access.");
    }
    const account = {
      ...user,
      id: String(user.id),
      roleId: Number(user.roleId) || roleIdFor(user.role),
      staffId: user.email || user.phone || "",
      active: true,
      serverAuth: true,
    };
    const session = { id: account.id, role: account.role, name: account.name, serverAuth: true, at: Date.now() };
    sessionStorage.setItem(KEY.session, JSON.stringify(session));
    if (remember) localStorage.setItem(KEY.session, JSON.stringify(session));
    else localStorage.removeItem(KEY.session);
    localStorage.setItem("laundrygo_backend_staff_account", JSON.stringify(account));
    window.dispatchEvent(new Event("lg-admin-change"));
    return { ok: true, account };
  } catch (error) {
    if (error instanceof ApiError) return fail(error.message);
    throw error;
  }
}

/* ---------- User management ---------- */
const activeOwners = (accounts) => accounts.filter((a) => a.role === "owner" && a.active);

export async function addStaff({ name, email, role, password }) {
  if (currentAccount()?.serverAuth) {
    if (role !== "staff") return fail("Only staff accounts can be created here.");
    await apiRequest("/api/owner/staff", {
      method: "POST",
      body: { name: name.trim(), email: normalizeEmail(email), phone: null, password },
    });
    return OK;
  }

  const accounts = getAccounts();
  const cred = await hashPassword(password);
  const prefix = role === "owner" ? "OW" : "ST";
  const count = accounts.filter((a) => a.staffId.startsWith(prefix)).length + 1;
  const account = {
    id: uid("U"),
    staffId: prefix + "-" + String(count).padStart(3, "0"),
    name: name.trim(),
    email: normalizeEmail(email),
    phone: "",
    role,
    active: true,
    createdAt: nowIso(),
    lastLoginAt: null,
    ...cred,
  };
  write(KEY.accounts, [...accounts, account]);
  log("Account added", account.staffId, account.name + " as " + role);
  return OK;
}

export async function setRole(id, role) {
  if (currentAccount()?.serverAuth) {
    try {
      await apiRequest(`/api/owner/accounts/${encodeURIComponent(id)}/role`, {
        method: "PATCH",
        body: { role },
      });
      return OK;
    } catch (error) {
      return fail(error.message || "Could not update the account role.");
    }
  }

  const accounts = getAccounts();
  const target = accounts.find((a) => a.id === id);
  const me = currentAccount();
  if (!target) return fail("Account not found.");
  if (me && me.id === id) return fail("You cannot change your own role.");
  if (!["owner", "staff"].includes(role)) return fail("Choose a valid role.");
  if (target.role === "owner" && role !== "owner" && activeOwners(accounts).length <= 1) return fail("There must be at least one active owner.");
  write(KEY.accounts, accounts.map((a) => (a.id === id ? { ...a, role } : a)));
  log("Role changed", target.staffId, target.name + ": " + target.role + " → " + role);
  return OK;
}

export async function setActive(id, active) {
  if (currentAccount()?.serverAuth) {
    try {
      await apiRequest(`/api/owner/accounts/${encodeURIComponent(id)}/active`, {
        method: "PATCH",
        body: { isActive: active },
      });
      return OK;
    } catch (error) {
      return fail(error.message || "Could not update the account status.");
    }
  }

  const accounts = getAccounts();
  const target = accounts.find((a) => a.id === id);
  const me = currentAccount();
  if (!target) return fail("Account not found.");
  if (me && me.id === id && !active) return fail("You cannot deactivate your own account.");
  if (!active && target.role === "owner" && activeOwners(accounts).length <= 1) return fail("There must be at least one active owner.");
  write(KEY.accounts, accounts.map((a) => (a.id === id ? { ...a, active } : a)));
  log(active ? "Account activated" : "Account deactivated", target.staffId, target.name);
  return OK;
}

export async function resetPassword(id, password) {
  if (currentAccount()?.serverAuth) {
    const error = passwordError(password);
    if (error) return fail(error);
    try {
      await apiRequest(`/api/owner/accounts/${encodeURIComponent(id)}/reset-password`, {
        method: "POST",
        body: { password },
      });
      return OK;
    } catch (requestError) {
      return fail(requestError.message || "Could not reset the account password.");
    }
  }

  const accounts = getAccounts();
  const target = accounts.find((a) => a.id === id);
  if (!target) return fail("Account not found.");
  const error = passwordError(password);
  if (error) return fail(error);
  const cred = await hashPassword(password);
  write(KEY.accounts, accounts.map((a) => (a.id === id ? { ...a, ...cred } : a)));
  log("Password reset", target.staffId, target.name);
  return OK;
}

/* ---------- Own profile ---------- */
export async function updateProfile({ name, phone }) {
  const me = currentAccount();
  if (!me) return fail("Please sign in again.");
  const errors = validateProfile({ name, phone });
  if (Object.keys(errors).length) return { ok: false, errors };
  if (me.serverAuth) {
    try {
      const account = await apiRequest("/api/auth/profile", {
        method: "PATCH",
        body: { name: name.trim(), phone: phone.trim() || null },
      });
      const updated = {
        ...me,
        ...account,
        id: String(account.id),
        staffId: account.email || account.phone || "",
        active: true,
        serverAuth: true,
      };
      localStorage.setItem("laundrygo_backend_staff_account", JSON.stringify(updated));
      window.dispatchEvent(new Event("lg-admin-change"));
      return { ok: true, account: updated };
    } catch (error) {
      if (error instanceof ApiError) return { ok: false, error: error.message, errors: error.fieldErrors };
      throw error;
    }
  }
  write(
    KEY.accounts,
    getAccounts().map((a) => (a.id === me.id ? { ...a, name: name.trim(), phone: phone.trim() ? normalizePhone(phone) : "" } : a))
  );
  log("Profile updated", me.staffId);
  return OK;
}

export async function changeOwnPassword(current, next) {
  const me = currentAccount();
  if (!me) return fail("Please sign in again.");
  const error = passwordError(next);
  if (error) return fail(error);
  const accounts = getAccounts();
  const account = accounts.find((a) => a.id === me.id);
  if (!(await checkPassword(current, account))) return fail("Your current password is not correct.");
  const cred = await hashPassword(next);
  write(KEY.accounts, accounts.map((a) => (a.id === me.id ? { ...a, ...cred } : a)));
  log("Password changed", me.staffId);
  return OK;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 5 — ORDERS, PAYMENTS, SERVICES, SETTINGS    ║
   ╚═══════════════════════════════════════════════════╝ */

/* ---------- Orders ---------- */
export const getOrders = () => ensure(KEY.orders, seedOrders);
export const getOrder = (id) => getOrders().find((o) => o.id === id) || null;

function createOrderRecord(form, source) {
  const name = String(form.name || "").trim();
  const phone = String(form.phone || "").trim();
  const nameError = !name
    ? "Enter the customer name."
    : !/^\p{L}+(?:\s+\p{L}+)*$/u.test(name)
      ? "Use letters and spaces only."
      : "";
  const phoneError = source === "walk-in" && !PHONE_RE.test(phone)
    ? "Enter a valid mobile number (09XXXXXXXXX)."
    : phone && !PHONE_RE.test(phone)
      ? "Enter a valid mobile number (09XXXXXXXXX)."
      : "";
  const weightError = validateWeight(form.weight);
  if (nameError || phoneError || weightError) {
    return { ok: false, errors: { name: nameError, phone: phoneError, weight: weightError } };
  }

  const service = getServices().find(
    (item) => item.active && (item.id === form.serviceId || item.name === form.service),
  );
  if (!service) return fail("Choose an active service.");
  if (!PAYMENT_METHODS.includes(form.paymentMethod || "Cash")) return fail("Choose a valid payment method.");
  if (source === "walk-in") {
    const me = currentAccount();
    if (!me || !["staff", "owner"].includes(me.role)) return fail("A staff session is required to create a walk-in order.");
  }

  const now = nowIso();
  const id = uid("LG-");
  const estWeight = Number(form.weight);
  const addOns = Array.isArray(form.addons)
    ? form.addons.filter(item => item && Number.isFinite(Number(item.price)) && Number(item.price) >= 0)
      .map(item => ({ name: String(item.name || "").trim(), price: round2(item.price) }))
    : [];
  const addOnsTotal = round2(addOns.reduce((total, item) => total + item.price, 0));
  const order = {
    id,
    customerId: form.customerId || "",
    customer: name,
    phone,
    service: service.name,
    serviceId: service.id,
    pricePerKg: service.pricePerKg,
    estWeight,
    weight: null,
    total: round2(estWeight * service.pricePerKg + addOnsTotal),
    addOns,
    addOnsTotal,
    status: source === "walk-in" ? "Received" : PENDING,
    rejectReason: "",
    payment: {
      method: form.paymentMethod || "Cash",
      state: "unpaid",
      amount: 0,
      reference: "",
      paidAt: null,
    },
    createdAt: now,
    updatedAt: now,
    receivedAt: source === "walk-in" ? now : null,
    releasedAt: null,
    scheduledAt: form.scheduledAt || null,
    notes: String(form.notes || "").trim(),
    source,
    history: [{
      at: now,
      by: source === "walk-in" ? actorName() : "Customer",
      text: source === "walk-in" ? "Walk-in order created" : "Customer booking placed",
    }],
  };

  write(KEY.orders, [order, ...getOrders()]);
  log(source === "walk-in" ? "Walk-in order created" : "Customer booking placed", "#" + id, name);
  notify(
    source === "walk-in" ? "New Walk-in Order" : "New Customer Booking",
    `Order #${id} for ${name} was created.`,
    "/admin/orders/" + id,
  );
  return { ok: true, order };
}

export function createCustomerOrder(form) {
  return createOrderRecord(form, "customer");
}

export function createWalkInOrder(form) {
  return createOrderRecord(form, "walk-in");
}

function patchOrder(id, change) {
  const list = getOrders();
  const i = list.findIndex((o) => o.id === id);
  if (i < 0) return null;
  const copy = { ...list[i], history: [...list[i].history], payment: { ...list[i].payment } };
  const previousStatus = copy.status;
  const next = change(copy) || copy;
  next.updatedAt = nowIso();
  list[i] = next;
  write(KEY.orders, list);
  if (next.status !== previousStatus) {
    const title = {
      Received: "Booking Accepted",
      Weighed: "Laundry Weighed",
      Paid: "Payment Confirmed",
      "Ready for Pickup": "Order Ready for Pickup",
      Released: "Order Released",
      Rejected: "Booking Rejected",
    }[next.status] || "Order Status Updated";
    notify(
      title,
      `Order #${id} for ${next.customer} moved from ${previousStatus} to ${next.status}. Updated by ${actorName()}.`,
      "/admin/orders/" + id,
    );
  }
  return next;
}
const addHistory = (order, text) => order.history.push({ at: nowIso(), by: actorName(), text });

// Orders that are weighed but not paid yet
export const paymentWaiting = (o) =>
  o.status !== REJECTED && o.status !== PENDING && o.weight > 0 && o.payment.state !== "paid";

// The next step an order can move to (or null)
export function nextStatus(order) {
  if (order.status === PENDING) return "Received";
  const i = FLOW.indexOf(order.status);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
}

// Rules that must be true before moving to the next step
export function blockReason(order, next) {
  if (next === "Weighed" && !(order.weight > 0)) return "Record the final weight first.";
  if (next === "Paid" && order.payment.state !== "paid") return "Confirm the payment first.";
  if (next === "Released" && order.payment.state !== "paid") return "The order must be paid before it is released.";
  return "";
}

const notFound = fail("Order not found.");

export function acceptOrder(id) {
  const o = getOrder(id);
  if (!o) return notFound;
  if (o.status !== PENDING) return fail("Only pending bookings can be accepted.");
  patchOrder(id, (x) => {
    x.status = "Received";
    x.receivedAt = nowIso();
    addHistory(x, "Booking accepted");
  });
  log("Booking accepted", "#" + id);
  return OK;
}

export function rejectOrder(id, form) {
  const o = getOrder(id);
  if (!o) return notFound;
  if (o.status !== PENDING) return fail("Only pending bookings can be rejected.");
  const errors = validateReject(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  const text = form.reason + (form.note.trim() ? " — " + form.note.trim() : "");
  patchOrder(id, (x) => {
    x.status = REJECTED;
    x.rejectReason = text;
    addHistory(x, "Booking rejected: " + text);
  });
  log("Booking rejected", "#" + id, text);
  return OK;
}

export function recordWeight(id, kg) {
  const o = getOrder(id);
  if (!o) return notFound;
  const error = validateWeight(kg);
  if (error) return { ok: false, errors: { weight: error } };
  if (!["Received", "Weighed"].includes(o.status)) return fail("Weight can only be recorded before payment.");
  if (o.payment.state === "paid") return fail("The payment is already confirmed. Undo the payment first (Payments page).");
  const weight = Number(kg);
  patchOrder(id, (x) => {
    x.weight = weight;
    x.total = round2(weight * x.pricePerKg + Number(x.addOnsTotal || 0));
    x.payment.amount = 0;
    if (x.status === "Received") x.status = "Weighed";
    addHistory(x, "Final weight recorded: " + weight + " kg (" + peso(x.total) + ")");
  });
  log("Weight recorded", "#" + id, weight + " kg");
  return OK;
}

export function advanceOrder(id) {
  const o = getOrder(id);
  if (!o) return notFound;
  const next = nextStatus(o);
  if (!next) return fail("This order cannot move forward.");
  const blocked = blockReason(o, next);
  if (blocked) return fail(blocked);
  patchOrder(id, (x) => {
    x.status = next;
    if (next === "Received") x.receivedAt = nowIso();
    if (next === "Released") x.releasedAt = nowIso();
    addHistory(x, "Status changed: " + o.status + " → " + next);
  });
  log("Status changed", "#" + id, o.status + " → " + next);
  return OK;
}

export function returnForCorrection(id, form) {
  const o = getOrder(id);
  if (!o) return notFound;
  if (!FLOW.includes(o.status) || o.status === "Released" || o.status === "Received") return fail("This order cannot be returned.");
  const errors = validateReturn(form, o);
  if (Object.keys(errors).length) return { ok: false, errors };
  const reason = form.reason.trim();
  patchOrder(id, (x) => {
    x.status = form.toStatus;
    addHistory(x, "Returned for correction to " + form.toStatus + ": " + reason);
  });
  log("Returned for correction", "#" + id, o.status + " → " + form.toStatus + ". " + reason);
  return OK;
}

/* ---------- Payments ---------- */
export function confirmPayment(id, form) {
  const orders = getOrders();
  const o = orders.find((x) => x.id === id);
  if (!o) return notFound;
  if (!(o.weight > 0)) return fail("Record the final weight before confirming payment.");
  if (o.status !== "Weighed") return fail("Payment can only be confirmed after weighing and before washing.");
  if (o.payment.state === "paid") return fail("This order is already paid.");
  const errors = validatePaymentForm(form, o, orders);
  if (Object.keys(errors).length) return { ok: false, errors };
  patchOrder(id, (x) => {
    x.status = "Paid";
    x.payment = {
      method: form.method,
      state: "paid",
      amount: Number(form.amount),
      reference: form.method === "Cash" ? "" : form.reference.trim(),
      paidAt: nowIso(),
    };
    addHistory(x, "Payment confirmed: " + peso(x.total) + " via " + form.method);
    addHistory(x, "Status changed: Weighed → Paid");
  });
  log("Payment confirmed", "#" + id, peso(o.total) + " via " + form.method);
  return OK;
}

export function releasePickupOrder(rawCode) {
  const code = String(rawCode || "").trim();
  const isOrderId = /^(?:LG|WI)-[A-Z0-9]{3,30}$/i.test(code);
  let id = code;
  if (!isOrderId) {
    try {
      const url = new URL(code);
      const match = url.pathname.match(/^\/orders\/((?:LG|WI)-[A-Z0-9]{3,30})\/?$/i);
      if (url.origin !== window.location.origin || !match) {
        return { ok: false, result: "invalid", message: "Enter a valid LaundryGo order QR code." };
      }
      id = match[1];
    } catch {
      return { ok: false, result: "invalid", message: "Enter a valid LaundryGo order QR code." };
    }
  }

  const order = getOrder(id.toUpperCase());
  if (!order) return { ok: false, result: "invalid", message: "This QR code is not linked to an order." };
  if (order.status === "Released") {
    return { ok: false, result: "used", order, message: "This order has already been released." };
  }
  if (order.status !== "Ready for Pickup") {
    return { ok: false, result: "not_ready", order, message: `Order ${order.id} is currently ${order.status}.` };
  }
  if (order.payment.state !== "paid") {
    return { ok: false, result: "payment_required", order, message: "Confirm the exact payment before releasing this order." };
  }

  const result = advanceOrder(order.id);
  if (!result.ok) return { ...result, result: "error", order, message: result.error || "Could not release this order." };
  return {
    ...result,
    result: "valid",
    order: getOrder(order.id),
    message: `${order.id} released to ${order.customer}.`,
  };
}

export const getRewardClaims = () => ensure(KEY.rewards, () => []);

export function claimReward(customerId) {
  const customerKey = String(customerId || "").trim();
  if (!customerKey) return fail("Customer not found.");
  const customers = ensure("laundrygo_customers", () => []);
  const customer = customers.find((item) => item.id === customerKey);
  if (!customer) return fail("Customer not found.");

  const claims = getRewardClaims();
  if (claims.some((claim) => claim.customerId === customerKey)) return fail("This reward has already been claimed.");

  const customerOrders = getOrders().filter((order) =>
    order.customerId
      ? order.customerId === customerKey
      : (customer.phone && order.phone === customer.phone) || order.customer === customer.name,
  );
  if (customerOrders.length < 10) return fail("The customer needs at least 10 orders to claim this reward.");

  write(KEY.rewards, [{ customerId: customerKey, claimedAt: nowIso(), claimedBy: actorName() }, ...claims]);
  log("Customer reward claimed", customerKey, customer.name);
  return OK;
}

export function editPayment(id, form) {
  const orders = getOrders();
  const o = orders.find((x) => x.id === id);
  if (!o) return notFound;
  if (o.payment.state !== "paid") return fail("Only paid orders can be edited.");
  const errors = validatePaymentForm(form, o, orders);
  const reasonError = validateReason(form.reason || "", 5);
  if (reasonError) errors.reason = reasonError;
  if (Object.keys(errors).length) return { ok: false, errors };
  patchOrder(id, (x) => {
    x.payment = {
      ...x.payment,
      method: form.method,
      amount: Number(form.amount),
      reference: form.method === "Cash" ? "" : form.reference.trim(),
    };
    addHistory(x, "Payment edited: " + form.reason.trim());
  });
  log("Payment edited", "#" + id, form.reason.trim());
  return OK;
}

export function undoPayment(id, reason) {
  const o = getOrder(id);
  if (!o) return notFound;
  if (o.payment.state !== "paid") return fail("This order is not paid.");
  const reasonError = validateReason(reason, 5);
  if (reasonError) return { ok: false, errors: { reason: reasonError } };
  if (!["Received", "Weighed", "Paid"].includes(o.status)) return fail("Return the order to “Weighed” first, then undo the payment.");
  patchOrder(id, (x) => {
    x.payment = { method: x.payment.method, state: "unpaid", amount: 0, reference: "", paidAt: null };
    if (x.status === "Paid") x.status = "Weighed";
    addHistory(x, "Payment undone: " + reason.trim());
  });
  log("Payment undone", "#" + id, reason.trim());
  return OK;
}

/* ---------- Services and prices ---------- */
export const getServices = () => ensure(KEY.services, seedServices);

export function saveService(form, editingId) {
  const services = getServices();
  const errors = validateServiceForm(form, services, editingId);
  if (Object.keys(errors).length) return { ok: false, errors };
  const data = {
    name: form.name.trim(),
    pricePerKg: Number(form.pricePerKg),
    description: form.description.trim(),
    est: form.est,
    photo: form.photo.trim(),
  };
  if (editingId) {
    write(KEY.services, services.map((s) => (s.id === editingId ? { ...s, ...data } : s)));
    log("Service updated", data.name, peso(data.pricePerKg) + "/kg");
  } else {
    write(KEY.services, [...services, { id: uid("S"), active: true, ...data }]);
    log("Service added", data.name, peso(data.pricePerKg) + "/kg");
  }
  return OK;
}

export function setServiceActive(id, active) {
  const services = getServices();
  const target = services.find((s) => s.id === id);
  if (!target) return fail("Service not found.");
  if (!active && services.filter((s) => s.active).length <= 1) return fail("Keep at least one active service.");
  write(KEY.services, services.map((s) => (s.id === id ? { ...s, active } : s)));
  log(active ? "Service activated" : "Service deactivated", target.name);
  return OK;
}

export function deleteService(id) {
  const services = getServices();
  const target = services.find((s) => s.id === id);
  if (!target) return fail("Service not found.");
  if (services.length <= 1) return fail("Cannot delete the last service. Keep at least one service.");
  write(KEY.services, services.filter((s) => s.id !== id));
  log("Service deleted", target.name);
  return OK;
}

/* ---------- Shop settings ---------- */
export const getSettings = () => ensure(KEY.settings, defaultSettings);

export function saveSettings(form) {
  const errors = validateSettingsForm(form);
  if (Object.keys(errors).length) return { ok: false, errors };
  const old = getSettings();
  const next = {
    ...form,
    businessName: form.businessName.trim(),
    phone: normalizePhone(form.phone),
    email: normalizeEmail(form.email),
    address: form.address.trim(),
    gcashNumber: form.gcashNumber.trim() ? normalizePhone(form.gcashNumber) : "",
    gcashAccountName: String(form.gcashAccountName || "").trim(),
  };
  const changed = Object.keys(next).filter((k) => next[k] !== old[k]);
  write(KEY.settings, next);
  log("Shop settings updated", "", changed.length ? "Changed: " + changed.join(", ") : "No changes");
  return OK;
}

/* ---------- Sample data (used the first time only) ---------- */
function defaultSettings() {
  return {
    businessName: "LaundryGo Laundry Shop",
    phone: "09171234567",
    email: "owner@laundrygo.com",
    address: "Cebu City, Philippines",
    open: "08:00",
    close: "19:00",
    acceptingBookings: true,
    gcashNumber: "",
    gcashAccountName: "",
    notifyNewOrder: true,
    notifyPayment: true,
    notifyReady: true,
  };
}

function seedServices() {
  return [
    {
      id: "S1",
      name: "Wash, dry & fold",
      pricePerKg: 30,
      description: "Everyday clothes washed, dried, and neatly folded.",
      est: "24 hours",
      active: true,
      photo: "/images/service-wash-fold.jpg"
    },
    {
      id: "S2",
      name: "Wash, dry & press",
      pricePerKg: 50,
      description: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
      est: "24–48 hours",
      active: true,
      photo: "/images/service-wash-press.jpg"
    },
    {
      id: "S3",
      name: "Heavy laundry",
      pricePerKg: 40,
      description: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
      est: "24–48 hours",
      active: true,
      photo: "/images/service-heavy-laundry.jpg"
    },
    {
      id: "S4",
      name: "Comforters & curtains",
      pricePerKg: 70,
      description: "Special care for bulky bedding and curtains.",
      est: "48–72 hours",
      active: true,
      photo: "/images/service-comforters-curtains.jpg"
    },
  ];
}

function seedOrders() {
  const services = seedServices();
  const people = [
    ["Maria Santos", "09171234567"], ["Juan Dela Cruz", "09281234567"], ["Ana Reyes", "09351234567"],
    ["Pedro Santos", "09451234567"], ["Carlo Bautista", "09551234567"], ["Liza Ramos", "09181230001"],
    ["Sofia Villanueva", "09191230002"], ["Dante Mercado", "09201230003"], ["Rina Castillo", "09211230004"],
    ["Marco Aquino", "09221230005"], ["Maricel Delos Reyes", "09231230006"], ["Rosa Manalo", "09241230007"],
    ["Ben Torres", "09251230008"], ["Camille Garcia", "09261230009"],
  ];
  // [status, days ago, service number, weight, payment method, payment state]
  const rows = [
    [PENDING, 0, 0, 3, "GCash", "unpaid"],
    [PENDING, 0, 1, 4, "Cash", "unpaid"],
    ["Received", 0, 0, 5, "GCash", "unpaid"],
    ["Weighed", 0, 2, 4.5, "GCash", "pending"],
    ["Paid", 0, 0, 6.2, "GCash", "paid"],
    ["Washing", 0, 0, 5.2, "Cash", "paid"],
    ["Drying", 1, 1, 3, "GCash", "paid"],
    ["Folding", 2, 0, 7, "GCash", "paid"],
    ["Ready for Pickup", 2, 2, 5.5, "Cash", "paid"],
    ["Ready for Pickup", 3, 0, 4, "GCash", "paid"],
    ["Released", 3, 0, 4.5, "GCash", "paid"],
    ["Released", 4, 3, 4, "Cash", "paid"],
    ["Released", 6, 1, 3.5, "GCash", "paid"],
    ["Released", 8, 0, 6, "GCash", "paid"],
    ["Released", 11, 2, 5, "Cash", "paid"],
    ["Released", 15, 0, 8, "GCash", "paid"],
    ["Released", 19, 1, 4.2, "GCash", "paid"],
    ["Released", 26, 0, 5.5, "Cash", "paid"],
    [REJECTED, 5, 3, 3, "GCash", "unpaid"],
    ["Released", 33, 0, 6.5, "GCash", "paid"],
  ];
  const now = Date.now();
  const H = 3600000;
  return rows.map(([status, daysAgo, si, weight, method, payState], i) => {
    const [customer, phone] = people[i % people.length];
    const svc = services[si];
    const created = now - daysAgo * 24 * H - (i % 5) * H;
    const idx = FLOW.indexOf(status);
    const weighed = idx >= 1;
    const total = round2(weight * svc.pricePerKg);
    const receivedMs = idx >= 0 ? created + H : null;
    const paidMs = payState === "paid" ? Math.min(now, created + 4 * H) : null;
    const releasedMs = status === "Released" ? Math.min(now, receivedMs + (20 + (i % 4) * 6) * H) : null;
    const history = [{ at: new Date(created).toISOString(), by: "Customer", text: "Booking placed" }];
    if (receivedMs) history.push({ at: new Date(receivedMs).toISOString(), by: "System", text: "Booking accepted" });
    return {
      id: "LG-" + (2020 - i),
      customer,
      phone,
      service: svc.name,
      pricePerKg: svc.pricePerKg,
      estWeight: weight,
      weight: weighed ? weight : null,
      total,
      status,
      rejectReason: status === REJECTED ? "Fully booked on that date" : "",
      payment: {
        method,
        state: payState,
        amount: payState === "paid" ? total : 0,
        reference: payState !== "unpaid" && method !== "Cash" ? (method === "GCash" ? "GC" : "MY") + (100000 + i * 7919) : "",
        paidAt: paidMs ? new Date(paidMs).toISOString() : null,
      },
      createdAt: new Date(created).toISOString(),
      updatedAt: new Date(created).toISOString(),
      receivedAt: receivedMs ? new Date(receivedMs).toISOString() : null,
      releasedAt: releasedMs ? new Date(releasedMs).toISOString() : null,
      history,
    };
  });
}

function seedNotifications() {
  const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
  return [
    { id: "N1", at: ago(10), title: "New Order Received", text: "A new booking #LG-2020 was placed by Maria Santos.", read: false, link: "/admin/orders/LG-2020" },
    { id: "N2", at: ago(55), title: "Payment Waiting", text: "Order #LG-2017 is waiting for payment confirmation.", read: false, link: "/admin/payments" },
    { id: "N3", at: ago(300), title: "Order Ready for Pickup", text: "Order #LG-2012 for Rina Castillo is ready.", read: true, link: "/admin/orders/LG-2012" },
    { id: "N4", at: ago(1500), title: "Order Released", text: "Order #LG-2010 was released to Carlo Bautista.", read: true, link: "/admin/orders/LG-2010" },
  ];
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 6 — NUMBERS FOR DASHBOARD AND REPORTS       ║
   ╚═══════════════════════════════════════════════════╝ */

export function computeDashboard(orders) {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const weekStart = startOfWeek(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const paid = orders.filter((o) => o.payment.state === "paid" && o.payment.paidAt);
  const income = (from, to) =>
    round2(paid.filter((o) => new Date(o.payment.paidAt) >= from && new Date(o.payment.paidAt) < to).reduce((s, o) => s + o.payment.amount, 0));

  const last7 = [...Array(7)].map((_, i) => {
    const d = addDays(today, i - 6);
    return { label: d.toLocaleDateString("en-PH", { weekday: "short" }), income: income(d, addDays(d, 1)) };
  });

  const counted = orders.filter((o) => o.status !== REJECTED);
  const byService = {};
  counted.forEach((o) => (byService[o.service] = (byService[o.service] || 0) + 1));
  const popular = Object.entries(byService)
    .map(([name, count]) => ({ name, count, percent: counted.length ? Math.round((count / counted.length) * 100) : 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return {
    incomeToday: income(today, tomorrow),
    incomeWeek: income(weekStart, tomorrow),
    incomeMonth: income(monthStart, tomorrow),
    ordersToday: orders.filter((o) => new Date(o.createdAt) >= today).length,
    pending: orders.filter((o) => o.status === PENDING).length,
    active: orders.filter((o) => o.status !== PENDING && o.status !== REJECTED && o.status !== "Released").length,
    waitingPayment: orders.filter(paymentWaiting).length,
    toConfirm: orders.filter((o) => o.payment.state === "pending").length,
    ready: orders.filter((o) => o.status === "Ready for Pickup").length,
    last7,
    popular,
    recent: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
  };
}

export function buildReport(orders, { from, to, groupBy }) {
  const start = startOfDay(new Date(from + "T00:00:00"));
  const end = addDays(startOfDay(new Date(to + "T00:00:00")), 1);
  const inRange = (iso) => {
    const t = new Date(iso);
    return t >= start && t < end;
  };
  const step = groupBy === "weekly" ? 7 : 1;
  const bucketStart = (d) => (groupBy === "weekly" ? startOfWeek(d) : startOfDay(d));

  const buckets = [];
  const map = new Map();
  for (let d = bucketStart(start); d < end; d = addDays(d, step)) {
    const b = {
      key: dayKey(d),
      label: groupBy === "weekly" ? shortDate(d) + " – " + shortDate(addDays(d, 6)) : shortDate(d),
      orders: 0,
      income: 0,
      hours: [],
    };
    buckets.push(b);
    map.set(b.key, b);
  }
  const bucketOf = (iso) => map.get(dayKey(bucketStart(new Date(iso))));

  let totalOrders = 0;
  let totalIncome = 0;
  let paidCount = 0;
  const allHours = [];

  orders.forEach((o) => {
    if (o.status !== REJECTED && inRange(o.createdAt)) {
      totalOrders++;
      const b = bucketOf(o.createdAt);
      if (b) b.orders++;
    }
    if (o.payment.state === "paid" && o.payment.paidAt && inRange(o.payment.paidAt)) {
      totalIncome += o.payment.amount;
      paidCount++;
      const b = bucketOf(o.payment.paidAt);
      if (b) b.income += o.payment.amount;
    }
    if (o.releasedAt && o.receivedAt && inRange(o.releasedAt)) {
      const hours = (new Date(o.releasedAt) - new Date(o.receivedAt)) / 3600000;
      allHours.push(hours);
      const b = bucketOf(o.releasedAt);
      if (b) b.hours.push(hours);
    }
  });

  const avg = (list) => (list.length ? round1(list.reduce((s, h) => s + h, 0) / list.length) : null);
  buckets.forEach((b) => {
    b.income = round2(b.income);
    b.avgHours = avg(b.hours);
  });

  return {
    buckets,
    totals: {
      income: round2(totalIncome),
      orders: totalOrders,
      avgOrder: paidCount ? round2(totalIncome / paidCount) : 0,
      avgHours: avg(allHours),
    },
    // Orders that were created in the date range (used for the order export)
    orders: orders.filter((o) => inRange(o.createdAt)),
  };
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 7 — CSV EXPORT                              ║
   ╚═══════════════════════════════════════════════════╝ */

export function toCsv(rows) {
  const escape = (value) => {
    let s = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stops spreadsheet formulas
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return rows.map((r) => r.map(escape).join(",")).join("\r\n");
}

export function downloadCsv(filename, rows) {
  const blob = new Blob(["\ufeff" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------- Owner reports (backend) ---------- */

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 8 — DEFAULT DEMO ACCOUNTS (dev convenience) ║
   ║                                                   ║
   ║  On every page load this function checks whether  ║
   ║  the two built-in accounts already exist and      ║
   ║  creates them (hashed) if they do not.            ║
   ║                                                   ║
   ║  Owner : earl@laundry.owner  / Owner2006          ║
   ║  Staff : earl@laundry.staff  / Staff2006          ║
   ╚═══════════════════════════════════════════════════╝ */

const DEFAULT_ACCOUNTS = [
  {
    id:      "DEMO-OW-001",
    staffId: "OW-001",
    name:    "Earl (Owner)",
    email:   "earl@laundry.owner",
    phone:   "",
    role:    "owner",
    active:  true,
    password: "Owner2006",
  },
  {
    id:      "DEMO-ST-001",
    staffId: "ST-001",
    name:    "Earl (Staff)",
    email:   "earl@laundry.staff",
    phone:   "",
    role:    "staff",
    active:  true,
    password: "Staff2006",
  },
];

async function seedDefaultAccounts() {
  const accounts = getAccounts();
  const toAdd = DEFAULT_ACCOUNTS.filter(
    (d) => !accounts.some((a) => a.id === d.id || a.email === d.email)
  );
  if (toAdd.length === 0) return; // already seeded

  const now = new Date().toISOString();
  const hashed = await Promise.all(
    toAdd.map(async ({ password, ...rest }) => {
      const cred = await hashPassword(password);
      return { ...rest, ...cred, createdAt: now, lastLoginAt: null };
    })
  );

  const updated = [...accounts, ...hashed];
  try {
    localStorage.setItem(KEY.accounts, JSON.stringify(updated));
  } catch {
    /* storage might be unavailable */
  }
}

// Run immediately when the module is imported.
// Using .catch() so a WebCrypto unavailability never crashes the app.
seedDefaultAccounts().catch(() => {});
