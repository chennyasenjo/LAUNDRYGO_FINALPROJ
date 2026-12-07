import { ApiError, apiRequest } from "./api.js";
import { clearAuthState, isExplicitlySignedOut, updateAuthState } from "./authState.js";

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
    profilePhoto: account.profilePhoto || null,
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
    body: { identifier, password, rememberMe, expectedRole: "customer" },
  });
  if (account.role !== "customer") {
    await logout();
    const portal = account.role === "owner" ? "Admin" : "Staff";
    throw new ApiError(`This account belongs to the ${portal} portal. Sign in through the matching portal.`, 403);
  }
  const mapped = mapAccount(account);
  rememberAccount(mapped, true);
  updateAuthState(mapped);
  return mapped;
}

export async function getCurrentCustomer() {
  if (isExplicitlySignedOut()) return null;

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
  updateAuthState(mapped);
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

  let account;
  try {
    account = await apiRequest("/api/auth/customer/profile", {
      method: "PATCH",
      body: { name, phone, address: String(profile.address || "").trim() || null },
    });
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message, errors: error.fieldErrors };
    throw error;
  }

  const profiles = readProfiles();
  const existingProfile = profiles[id] || {};
  // The profile API persists contact fields only; preferences remain in this client-side cache.
  const updatedProfile = {
    name: account.name,
    email: account.email || String(profile.email || existingProfile.email || ""),
    phone: account.phone || "",
    address: account.address || "",
    preferences: profile.preferences ?? existingProfile.preferences ?? {},
  };
  const customer = { ...updatedProfile, id: String(account.id) };
  profiles[id] = updatedProfile;
  try {
    localStorage.setItem(CUSTOMER_KEY.profiles, JSON.stringify(profiles));
  } catch {
    window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
    return {
      ok: true,
      customer,
      warning: "Profile saved, but your preferences could not be saved on this device.",
    };
  }
  window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
  return { ok: true, customer };
}

export async function logout() {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
  } finally {
    clearAuthState();
    window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
  }

  return { message: "Logged out." };
}

export const logoutCustomer = logout;

export async function changeCustomerPassword({ currentPassword, newPassword, confirmPassword }) {
  return apiRequest("/api/auth/customer/change-password", {
    method: "POST",
    body: { currentPassword, newPassword, confirmPassword },
  });
}

export async function requestPasswordReset(identifier) {
  return apiRequest("/api/auth/password-reset/request", {
    method: "POST",
    body: { identifier },
  });
}export async function verifyPasswordResetCode(identifier, code) {
  return apiRequest("/api/auth/password-reset/verify", {
    method: "POST",
    body: { identifier, code },
  });
}

export async function completePasswordReset(identifier, verificationToken, newPassword) {
  return apiRequest("/api/auth/password-reset/complete", {
    method: "POST",
    body: { identifier, verificationToken, newPassword },
  });
}

export function readCustomersForStaff() {
  return readLocalCustomers().map(withoutCredentials);
}
