/* =========================================================
   authService.js  –  Customer auth (localStorage-backed)

   Mirrors the same interface that RegisterPage and LoginPage
   already call, so no page changes are needed.

   When a real backend is ready, replace just this file.
   ========================================================= */

const KEY = {
  customers: "laundrygo_customers",
  session:   "laundrygo_customer_session",
};

export const CUSTOMER_UPDATED_EVENT = "lg-customer-change";

/* ── Storage helpers ── */
function readCustomers() {
  try {
    return JSON.parse(localStorage.getItem(KEY.customers) || "[]");
  } catch {
    return [];
  }
}

function writeCustomers(list) {
  localStorage.setItem(KEY.customers, JSON.stringify(list));
  window.dispatchEvent(new Event("lg-admin-change"));
  window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
}

function readSession() {
  try {
    const raw =
      localStorage.getItem(KEY.session) ||
      sessionStorage.getItem(KEY.session);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSession(data, remember) {
  const raw = JSON.stringify(data);
  if (remember) localStorage.setItem(KEY.session, raw);
  else sessionStorage.setItem(KEY.session, raw);
}

function clearSession() {
  localStorage.removeItem(KEY.session);
  sessionStorage.removeItem(KEY.session);
}

/* ── Password hashing (PBKDF2 + salt, same as adminService) ── */
const ITERATIONS = 100_000;

const toHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

const fromHex = (hex) =>
  new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

async function hashPassword(password, saltHex) {
  const salt = saltHex
    ? fromHex(saltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return { salt: toHex(salt), hash: toHex(bits) };
}

async function verifyPassword(password, stored) {
  const { hash } = await hashPassword(password, stored.salt);
  // constant-time compare
  let diff = 0;
  for (let i = 0; i < hash.length; i++)
    diff |= hash.charCodeAt(i) ^ stored.hash.charCodeAt(i);
  return diff === 0;
}

/* ── Normalize identifier ── */
function normalize(id) {
  const v = id.trim();
  if (v.includes("@")) return v.toLowerCase();
  const digits = v.replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? "0" + digits.slice(3) : digits;
}

/* ── Public API (same function signatures as the original) ── */

/**
 * Register a new customer account.
 * Throws an Error with a user-friendly message on failure.
 */
export async function registerCustomer({ name, email, phone, password, address }) {
  const customers = readCustomers();

  const normEmail = email ? email.trim().toLowerCase() : "";
  const normPhone = phone ? normalize(phone) : "";

  // Duplicate check
  if (normEmail && customers.some((c) => c.email === normEmail))
    throw Object.assign(new Error("This email is already registered."), { status: 409 });
  if (normPhone && customers.some((c) => c.phone === normPhone))
    throw Object.assign(new Error("This mobile number is already registered."), { status: 409 });

  const { salt, hash } = await hashPassword(password);
  const customer = {
    id:        "C" + Date.now().toString(36).toUpperCase(),
    name:      name.trim(),
    email:     normEmail,
    phone:     normPhone,
    address:   (address || "").trim(),
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  writeCustomers([...customers, customer]);
  return { message: "Account created successfully." };
}

/**
 * Log in a customer.
 * Returns the public account object (no salt/hash).
 * Throws on bad credentials.
 */
export async function loginCustomer(identifier, password, rememberMe = false) {
  const id = normalize(identifier);
  const customers = readCustomers();

  const customer = customers.find(
    (c) => c.email === id || c.phone === id,
  );

  if (!customer) {
    // Add a small delay to slow down brute-force guessing
    await new Promise((r) => setTimeout(r, 400));
    throw Object.assign(new Error("Wrong email, phone number, or password."), { status: 401 });
  }

  const ok = await verifyPassword(password, customer);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400));
    throw Object.assign(new Error("Wrong email, phone number, or password."), { status: 401 });
  }

  const { salt: _s, hash: _h, ...publicData } = customer;
  writeSession(publicData, rememberMe);
  return publicData;
}

/**
 * Return the currently logged-in customer, or null.
 */
export async function getCurrentCustomer() {
  const session = readSession();
  if (!session) return null;

  // Verify the customer still exists (not deleted)
  const customers = readCustomers();
  const still = customers.find((c) => c.id === session.id);
  if (!still) {
    clearSession();
    return null;
  }

  const { salt: _s, hash: _h, ...publicData } = still;
  return publicData;
}

export function updateCurrentCustomerProfile(profile) {
  const session = readSession();
  if (!session?.id) return { ok: false, error: "Please sign in again." };

  const customers = readCustomers();
  const index = customers.findIndex((customer) => customer.id === session.id);
  if (index < 0) return { ok: false, error: "Customer account not found." };

  const name = String(profile.name || "").trim();
  const phone = normalize(String(profile.phone || ""));
  const errors = {};
  if (!name) errors.name = "Name is required.";
  if (!/^09\d{9}$/.test(phone)) errors.phone = "Enter a valid Philippine mobile number (09XXXXXXXXX).";
  if (Object.keys(errors).length) return { ok: false, errors };

  const updated = {
    ...customers[index],
    name,
    phone,
    address: String(profile.address || "").trim(),
    preferences: profile.preferences,
  };
  customers[index] = updated;
  writeCustomers(customers);

  const { salt: _salt, hash: _hash, ...publicData } = updated;
  const remember = localStorage.getItem(KEY.session) !== null;
  writeSession(publicData, remember);
  return { ok: true, customer: publicData };
}

/**
 * Log out the current customer.
 */
export async function logoutCustomer() {
  clearSession();
  return { message: "Logged out." };
}

/**
 * Request a password-reset code (stub — no email/SMS without a backend).
 */
export async function requestPasswordReset(identifier) {
  const id = normalize(identifier);
  const customers = readCustomers();
  const exists = customers.some((c) => c.email === id || c.phone === id);

  if (!exists)
    throw Object.assign(
      new Error("No account found with that email or phone number."),
      { status: 404 },
    );

  // Store a 6-digit code in sessionStorage so the verify step works locally
  const code = String(Math.floor(100000 + Math.random() * 900000));
  sessionStorage.setItem("laundrygo_reset_" + id, JSON.stringify({ code, exp: Date.now() + 10 * 60 * 1000 }));

  // In production this would send an email/SMS.  For now, show the code in the message.
  return {
    message: `Demo mode: your reset code is ${code}. (In production this would be sent by email/SMS.)`,
  };
}

/**
 * Complete a password reset using the 6-digit code.
 */
export async function completePasswordReset(identifier, _channel, code, newPassword) {
  const id = normalize(identifier);
  const stored = JSON.parse(sessionStorage.getItem("laundrygo_reset_" + id) || "null");

  if (!stored || Date.now() > stored.exp)
    throw Object.assign(new Error("The reset code has expired. Please request a new one."), { status: 410 });
  if (stored.code !== code)
    throw Object.assign(new Error("That code is incorrect."), { status: 400 });

  const customers = readCustomers();
  const idx = customers.findIndex((c) => c.email === id || c.phone === id);
  if (idx < 0)
    throw Object.assign(new Error("Account not found."), { status: 404 });

  const { salt, hash } = await hashPassword(newPassword);
  customers[idx] = { ...customers[idx], salt, hash };
  writeCustomers(customers);
  sessionStorage.removeItem("laundrygo_reset_" + id);

  return { message: "Password updated. You can now sign in." };
}

/**
 * Return the customer list safe for the staff panel (no credentials).
 * Used by StaffLayout to populate the Customers page with real data.
 */
export function readCustomersForStaff() {
  return readCustomers().map(({ salt: _s, hash: _h, ...pub }) => pub);
}
