import { currentAccount, getAccounts } from "./adminService.js";
import { getAuthState, updateAuthState } from "./authState.js";

// Profile photos are stored in this browser, matching the customer profile's
// local photo behavior. This keeps staff and owner photo editing independent
// of database/API changes.
export const MAX_PROFILE_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_PROFILE_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PHOTO_KEY_PREFIX = "laundrygo_profile_photo_v1_";

export function validateProfilePhotoFile(file) {
  if (!file || !ALLOWED_PROFILE_PHOTO_TYPES.has(file.type)) {
    return "Choose a JPEG, PNG, or WebP image.";
  }
  if (file.size === 0) return "The selected image is empty.";
  if (file.size > MAX_PROFILE_PHOTO_BYTES) return "Choose an image smaller than 8 MB.";
  return "";
}

async function optimizePhoto(file) {
  if (typeof createImageBitmap !== "function") {
    throw new Error("Photo uploads are not supported by this browser.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare that photo.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob) throw new Error("Could not prepare that photo.");
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read that photo."));
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close?.();
  }
}

function persistAccountPhoto(account, profilePhoto) {
  const photoKey = `${PHOTO_KEY_PREFIX}${account.role}_${account.id}`;
  if (profilePhoto) localStorage.setItem(photoKey, profilePhoto);
  else localStorage.removeItem(photoKey);

  if (account.serverAuth) {
    const cached = JSON.parse(localStorage.getItem("laundrygo_backend_staff_account") || "null");
    if (cached && String(cached.id) === String(account.id)) {
      localStorage.setItem("laundrygo_backend_staff_account", JSON.stringify({ ...cached, profilePhoto }));
    }
    return;
  }

  const accounts = getAccounts();
  const updated = accounts.map((item) => String(item.id) === String(account.id)
    ? { ...item, profilePhoto }
    : item);
  localStorage.setItem("laundrygo_admin_accounts", JSON.stringify(updated));
}

export async function updateProfilePhoto(file) {
  if (file) {
    const validationError = validateProfilePhotoFile(file);
    if (validationError) throw new Error(validationError);
  }

  const account = currentAccount() || getAuthState();
  if (!account?.id || !["staff", "owner"].includes(account.role)) {
    throw new Error("Please sign in again before changing your profile photo.");
  }

  const profilePhoto = file ? await optimizePhoto(file) : null;
  const updatedUser = { ...account, profilePhoto };
  persistAccountPhoto(updatedUser, profilePhoto);
  updateAuthState(updatedUser);
  window.dispatchEvent(new Event("lg-admin-change"));
  return updatedUser;
}
