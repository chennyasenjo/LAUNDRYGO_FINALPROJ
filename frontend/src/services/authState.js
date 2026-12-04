export const AUTH_STATE_CHANGED_EVENT = "laundrygo-auth-state-changed";

const AUTH_STORAGE_KEYS = [
  "laundrygo_backend_customer_id",
  "laundrygo_backend_staff_account",
  "laundrygo_admin_session",
  "token",
  "user",
  "userRole",
];
const SIGNED_OUT_KEY = "laundrygo_explicitly_signed_out";

let currentAuthState = null;
let explicitlySignedOut = false;

export function getAuthState() {
  return currentAuthState;
}

export function updateAuthState(user) {
  currentAuthState = user ?? null;
  if (currentAuthState) {
    explicitlySignedOut = false;
    for (const storageName of ["localStorage", "sessionStorage"]) {
      try {
        window[storageName].removeItem(SIGNED_OUT_KEY);
      } catch {
        // Storage may be unavailable; the in-memory state still takes effect.
      }
    }
  }
  window.dispatchEvent(new CustomEvent(AUTH_STATE_CHANGED_EVENT, {
    detail: currentAuthState,
  }));
}

export function isExplicitlySignedOut() {
  if (explicitlySignedOut) return true;
  try {
    return window.localStorage.getItem(SIGNED_OUT_KEY) === "true";
  } catch {
    return false;
  }
}

export function clearAuthState() {
  explicitlySignedOut = true;
  for (const storageName of ["localStorage", "sessionStorage"]) {
    try {
      const storage = window[storageName];
      for (const key of AUTH_STORAGE_KEYS) {
        try {
          storage.removeItem(key);
        } catch {
          // Continue clearing the remaining keys.
        }
      }
      storage.setItem(SIGNED_OUT_KEY, "true");
    } catch {
      // Storage may be unavailable; still clear the in-memory React auth state.
    }
  }
  updateAuthState(null);
}
