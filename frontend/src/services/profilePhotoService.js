import { apiRequest } from "./api.js";
import { CUSTOMER_UPDATED_EVENT } from "./authService.js";
import { getAuthState, updateAuthState } from "./authState.js";

export const MAX_PROFILE_PHOTO_BYTES = 50 * 1024 * 1024;
const ALLOWED_PROFILE_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateProfilePhotoFile(file) {
  if (!file || !ALLOWED_PROFILE_PHOTO_TYPES.has(file.type)) {
    return "Choose a JPEG, PNG, or WebP image.";
  }
  if (file.size === 0) return "The selected image is empty.";
  if (file.size > MAX_PROFILE_PHOTO_BYTES) return "Profile photos must be 50 MB or smaller.";
  return "";
}

async function encodeFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const chunks = [];
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + chunkSize)));
  }
  return btoa(chunks.join(""));
}

export async function updateProfilePhoto(file) {
  if (file) {
    const validationError = validateProfilePhotoFile(file);
    if (validationError) throw new Error(validationError);
  }

  const response = await apiRequest("/api/auth/profile/photo", {
    method: "PUT",
    body: file
      ? { data: await encodeFile(file), contentType: file.type }
      : { data: null, contentType: null },
  });

  const currentUser = getAuthState() || {};
  const updatedUser = {
    ...currentUser,
    ...response,
    id: String(response.id),
    profilePhoto: response.profilePhoto || null,
  };
  if (["customer", "staff", "owner"].includes(updatedUser.role)) {
    updatedUser.serverAuth = true;
  }
  if (updatedUser.role === "staff" || updatedUser.role === "owner") {
    updatedUser.staffId = updatedUser.email || updatedUser.phone || "";
    updatedUser.active = true;
  }

  updateAuthState(updatedUser);
  if (updatedUser.role === "customer") {
    window.dispatchEvent(new Event(CUSTOMER_UPDATED_EVENT));
  } else {
    window.dispatchEvent(new Event("lg-admin-change"));
  }

  return updatedUser;
}
