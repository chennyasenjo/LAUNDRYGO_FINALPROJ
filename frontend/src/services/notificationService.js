import { apiRequest } from "./api.js";

export async function getMyNotifications() {
  return apiRequest("/api/notifications/mine");
}

export function markMyNotificationRead(id) {
  return apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export function markAllMyNotificationsRead() {
  return apiRequest("/api/notifications/read-all", { method: "POST" });
}
