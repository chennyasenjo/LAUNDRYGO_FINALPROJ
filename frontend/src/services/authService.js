import { apiRequest } from "./api.js";

const KEY = {
  customers: "laundrygo_customers",
};

function readCustomers() {
  try {
    const customers = JSON.parse(localStorage.getItem(KEY.customers) || "[]");
    return Array.isArray(customers) ? customers : [];
  } catch {
    return [];
  }
}

function writeCustomers(list) {
  localStorage.setItem(KEY.customers, JSON.stringify(list));
}

function publicCustomer(stored) {
  const customer = { ...stored };
  delete customer.salt;
  delete customer.hash;
  return customer;
}

function normalize(identifier) {
  const value = String(identifier || "").trim();
  if (value.includes("@")) return value.toLowerCase();
  const digits = value.replace(/[\s()-]/g, "");
  return digits.startsWith("+63") ? "0" + digits.slice(3) : digits;
}

function cacheCustomer(account) {
  const customer = {
    id: String(account.id),
    name: account.name || "",
    email: account.email || "",
    phone: account.phone || "",
    address: account.address || "",
    createdAt: account.createdAt || "",
  };
  const customers = readCustomers()
    .filter((stored) => stored && typeof stored === "object")
    .map(publicCustomer);
  const existingIndex = customers.findIndex(
    (stored) =>
      String(stored.id) === customer.id ||
      (customer.email &&
        stored.email?.toLowerCase() === customer.email.toLowerCase()) ||
      (customer.phone && normalize(stored.phone) === normalize(customer.phone)),
  );

  if (existingIndex < 0) customers.push(customer);
  else customers[existingIndex] = { ...customers[existingIndex], ...customer };

  try {
    writeCustomers(customers);
  } catch (error) {
    console.error("Unable to update the staff customer cache.", error);
  }

  return customer;
}

/**
 * Register a new customer account.
 */
export async function registerCustomer({ name, email, phone, password, address }) {
  const account = await apiRequest("/auth/register", {
    method: "POST",
    body: { name, email, phone, password, address },
  });
  cacheCustomer(account);
  return { message: "Account created successfully." };
}

/**
 * Log in a customer.
 */
export async function loginCustomer(identifier, password, rememberMe = false) {
  const account = await apiRequest("/auth/login", {
    method: "POST",
    body: { identifier, password, rememberMe },
  });
  return cacheCustomer(account);
}

/**
 * Return the currently logged-in customer, or null.
 */
export async function getCurrentCustomer() {
  try {
    const account = await apiRequest("/auth/me");
    return cacheCustomer(account);
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

/**
 * Log out the current customer.
 */
export async function logoutCustomer() {
  return apiRequest("/auth/logout", { method: "POST" });
}

/**
 * Request a password-reset code for the selected registered contact method.
 */
export async function requestPasswordReset(identifier, channel) {
  return apiRequest("/auth/password-reset/request", {
    method: "POST",
    body: { identifier, channel },
  });
}

/**
 * Complete a password reset using the 6-digit code.
 */
export async function completePasswordReset(identifier, channel, code, newPassword) {
  return apiRequest("/auth/password-reset/complete", {
    method: "POST",
    body: { identifier, channel, code, newPassword },
  });
}

/**
 * Return the customer list safe for the staff panel (no credentials).
 * Used by StaffLayout to populate the Customers page with real data.
 */
export function readCustomersForStaff() {
  return readCustomers().map(publicCustomer);
}
