import { ApiError, apiRequest } from "./api.js";

const CUSTOMER_KEY = {
  customers: "laundrygo_customers",
  currentId: "laundrygo_backend_customer_id",
  profiles: "laundrygo_backend_customer_profiles",
};

export const CUSTOMER_UPDATED_EVENT = "lg-customer-change";

function readLocalCustomers() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY.customers) || "[]");
  } catch {
    return [];
  }
}

function readProfiles() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY.profiles) || "{}");
  } catch {
    return {};
  }
}

function withoutCredentials(customer) {
  return Object.fromEntries(
    Object.entries(customer).filter(([key]) => key !== "salt" && key !== "hash"),
  );
}

function mapAccount(account) {
  const id = String(account.id);
  const profile = readProfiles()[id] || {};
  return {
    ...account,
    id,
    name: profile.name || account.name,
    email: profile.email || account.email || "",
    phone: profile.phone || account.phone || "",
    address: profile.address || account.address || "",
    preferences: profile.preferences || {},
  };
}

function rememberAccount(account, notify = false) {
  localStorage.setItem(CUSTOMER_KEY.currentId, String(account.id));
  if (notify) window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
}

function normalizePhone(phone) {
  const compact = phone.trim().replace(/[\s()-]/g, "");
  return compact.startsWith("+63") ? `0${compact.slice(3)}` : compact;
}

export async function registerCustomer({ name, email, phone, password, address }) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, phone, password, address }),
  });
}

export async function loginCustomer(identifier, password, rememberMe = false) {
  const account = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password, rememberMe }),
  });
  const mapped = mapAccount(account);
  rememberAccount(mapped, true);
  return mapped;
}

export async function getCurrentCustomer() {
  let account;
  try {
    account = await apiRequest("/api/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }

  if (account.role !== "customer") return null;
  const mapped = mapAccount(account);
  rememberAccount(mapped);
  return mapped;
}

export async function updateCurrentCustomerProfile(profile) {
  const id = localStorage.getItem(CUSTOMER_KEY.currentId);
  if (!id) return { ok: false, error: "Please sign in again." };

  const name = String(profile.name || "").trim();
  const phone = normalizePhone(String(profile.phone || ""));
  const errors = {};
  if (!name) errors.name = "Name is required.";
  if (!/^09\d{9}$/.test(phone)) errors.phone = "Enter a valid Philippine mobile number (09XXXXXXXXX).";
  if (Object.keys(errors).length) return { ok: false, errors };

  try {
    const account = await apiRequest("/api/auth/customer/profile", {
      method: "PATCH",
      body: { name, phone, address: String(profile.address || "").trim() || null },
    });
    const profiles = readProfiles();
    const updatedProfile = {
      name: account.name,
      email: account.email || String(profile.email || ""),
      phone: account.phone || "",
      address: account.address || "",
      preferences: profile.preferences || {},
    };
    profiles[id] = updatedProfile;
    localStorage.setItem(CUSTOMER_KEY.profiles, JSON.stringify(profiles));
    window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
    return { ok: true, customer: { ...updatedProfile, id: String(account.id) } };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message, errors: error.fieldErrors };
    throw error;
  }
}

export async function logoutCustomer() {
  await apiRequest("/api/auth/logout", { method: "POST" });
  localStorage.removeItem(CUSTOMER_KEY.currentId);
  window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
  return { message: "Logged out." };
}

export async function changeCustomerPassword({ currentPassword, newPassword, confirmPassword }) {
  return apiRequest("/api/auth/customer/change-password", {
    method: "POST",
    body: { currentPassword, newPassword, confirmPassword },
  });
}

export async function requestPasswordReset() {
  throw new ApiError("Password reset is not available until an email or SMS delivery service is configured.", 503);
}

export async function completePasswordReset() {
  throw new ApiError("Password reset is not available until an email or SMS delivery service is configured.", 503);
}

export function readCustomersForStaff() {
  return readLocalCustomers().map(withoutCredentials);
}
