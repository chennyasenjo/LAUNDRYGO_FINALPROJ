import { apiRequest } from "./api.js";

export async function getServiceCatalog() {
  return apiRequest("/services");
}

export async function getAddOnCatalog() {
  return apiRequest("/add-ons");
}

export async function createCustomerOrder(order) {
  return apiRequest("/orders", { method: "POST", body: order });
}

export async function getMyOrders() {
  return apiRequest("/orders/mine");
}

export async function getPickupQr(orderCode) {
  return apiRequest(`/orders/${encodeURIComponent(orderCode)}/pickup-qr`, { method: "POST" });
}

export function toCustomerOrder(order) {
  const status = order.status || "Pending Approval";
  const statusType = status.toLowerCase().includes("pending") ? "pending"
    : status.toLowerCase().includes("ready") ? "ready"
      : status === "Released" || status === "Rejected" ? "completed"
        : "processing";
  const completed = status === "Released" || status === "Rejected";
  return {
    ...order,
    id: order.id,
    date: new Date(order.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }),
    weight: `~${order.estimatedWeightKg} kg`,
    weightEstimated: true,
    total: `~₱${Number(order.estimatedTotal || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`,
    totalEstimated: true,
    status: status === "Pending Approval" ? "Pending approval" : status,
    statusType,
    completed,
    verified: true,
    ready: status === "Ready for Pickup",
  };
}
