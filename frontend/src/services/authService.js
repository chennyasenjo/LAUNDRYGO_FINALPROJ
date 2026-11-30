import { apiRequest } from "./api.js";

const SESSION_KEY = "laundrygo_customer_session";

function normalizeIdentifier(value) {
  const id = String(value || "").trim();
  if (id.includes("@")) return id.toLowerCase();
  const digits = id.replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? `0${digits.slice(3)}` : digits;
}

function saveCustomerSession(customer, remember) {
  clearCustomerSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(SESSION_KEY, JSON.stringify(customer));
}

function clearCustomerSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

function requireCustomer(account) {
  if (account?.role && account.role !== "customer") {
    throw new Error("This account is not registered as a customer.");
  }
  return { ...account, id: String(account.id) };
}

export async function registerCustomer({ name, email, phone, password, address }) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: { name, email, phone, password, address },
  });
}

export async function loginCustomer(identifier, password, rememberMe = false) {
  const account = requireCustomer(await apiRequest("/auth/login", {
    method: "POST",
    body: { identifier: normalizeIdentifier(identifier), password, rememberMe },
  }));
  saveCustomerSession(account, rememberMe);
  return account;
}

export async function getCurrentCustomer() {
  try {
    const account = requireCustomer(await apiRequest("/auth/me"));
    const remember = Boolean(localStorage.getItem(SESSION_KEY));
    saveCustomerSession(account, remember);
    return account;
  } catch (error) {
    clearCustomerSession();
    if (error.status === 401) return null;
    throw error;
  }
}

export async function logoutCustomer() {
  try {
    return await apiRequest("/auth/logout", { method: "POST" });
  } finally {
    clearCustomerSession();
  }
}

export async function updateCustomerProfile({ name, phone, address }) {
  const account = await apiRequest("/auth/customer/profile", {
    method: "PATCH",
    body: { name, phone: phone || null, address },
  });
  const remember = Boolean(localStorage.getItem(SESSION_KEY));
  saveCustomerSession(account, remember);
  return account;
}

export async function requestPasswordReset(identifier, channel = "email") {
  return apiRequest("/auth/password-reset/request", {
    method: "POST",
    body: { identifier: normalizeIdentifier(identifier), channel },
  });
}

export async function completePasswordReset(identifier, channel, code, newPassword) {
  return apiRequest("/auth/password-reset/complete", {
    method: "POST",
    body: { identifier: normalizeIdentifier(identifier), channel, code, newPassword },
  });
}

// The API intentionally does not expose a customer directory to staff.
export function readCustomersForStaff() {
  return [];
}
