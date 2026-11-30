import { apiRequest } from "./api.js";

const paths = {
  accept: (code) => `/staff/orders/${encodeURIComponent(code)}/accept`,
  reject: (code) => `/staff/orders/${encodeURIComponent(code)}/reject`,
  weight: (code) => `/staff/orders/${encodeURIComponent(code)}/weight`,
  payment: (code) => `/staff/orders/${encodeURIComponent(code)}/confirm-payment`,
  advance: (code) => `/staff/orders/${encodeURIComponent(code)}/advance`,
};

function mapStaffOrder(order, detail = false) {
  const payment = order.payments?.at(-1);
  const weight = order.actualWeightKg ?? null;
  const total = order.finalTotal ?? order.estimatedTotal ?? 0;
  return {
    id: order.orderCode,
    orderCode: order.orderCode,
    customer: order.customerName,
    phone: order.customerPhone,
    service: order.service,
    source: order.source,
    pricePerKg: order.pricePerKg ?? (order.estimatedWeightKg ? Number(order.estimatedTotal) / Number(order.estimatedWeightKg) : 0),
    estWeight: order.estimatedWeightKg,
    weight,
    total,
    status: order.status,
    createdAt: order.createdAt,
    requestedAt: order.requestedAt,
    notes: order.notes || "",
    addOns: order.addOns || [],
    rejectReason: order.status === "Rejected" ? order.statusHistory?.at(-1)?.reason || "" : "",
    payment: {
      method: payment?.method || order.preferredPaymentMethod || "Cash",
      state: payment?.status === "confirmed" ? "paid" : "unpaid",
      amount: payment?.amount ?? total,
      reference: payment?.reference || "",
      paidAt: payment?.confirmedAt || null,
    },
    history: (order.statusHistory || []).map((item) => ({
      at: item.changedAt,
      by: item.changedBy || "LaundryGo",
      text: item.reason || `${item.fromStatus || "Created"} → ${item.toStatus}`,
    })),
    ...(detail ? { finalTotal: order.finalTotal, releasedAt: order.releasedAt } : {}),
  };
}

export async function getStaffOrders() {
  const result = await apiRequest("/staff/orders?page=1&pageSize=100");
  return (result.orders || []).map((order) => mapStaffOrder(order));
}

export async function getStaffOrder(orderCode) {
  return mapStaffOrder(await apiRequest(`/staff/orders/${encodeURIComponent(orderCode)}`), true);
}

export function createStaffWalkInOrder(order) {
  return apiRequest("/staff/orders/walk-in", { method: "POST", body: order });
}

export async function runStaffOrderAction(orderCode, changes) {
  if (changes.acceptIt) return apiRequest(paths.accept(orderCode), { method: "POST" });
  if (changes.rejectIt) {
    const note = changes.rejectNote || changes.rejectReasonText || "";
    const reason = `${changes.rejectReason || "Other"}${note ? ` — ${note}` : ""}`;
    return apiRequest(paths.reject(orderCode), { method: "POST", body: { reason } });
  }
  if (changes.weightKg !== undefined) {
    return apiRequest(paths.weight(orderCode), { method: "POST", body: { weightKg: Number(changes.weightKg) } });
  }
  if (changes.confirmPayIt) {
    return apiRequest(paths.payment(orderCode), {
      method: "POST",
      body: { method: changes.paymentMethod || "Cash", reference: changes.paymentRef || null },
    });
  }
  if (changes.advanceIt) return apiRequest(paths.advance(orderCode), { method: "POST" });
  throw new Error("Choose an order action.");
}

export async function redeemPickupQr(token) {
  return apiRequest("/staff/pickup/redeem", { method: "POST", body: { token } });
}

export async function getStaffCatalog() {
  return apiRequest("/services");
}

export async function getStaffNotifications() {
  const result = await apiRequest("/notifications/mine");
  return (result.notifications || result.items || []).map((item) => ({
    id: item.id,
    title: item.title,
    body: item.message,
    text: item.message,
    unread: !item.readAt,
    createdAt: item.createdAt,
    link: item.orderCode ? `/staff/orders?order=${encodeURIComponent(item.orderCode)}` : "",
  }));
}

export async function getMyNotifications() {
  const result = await apiRequest("/notifications/mine");
  return (result.notifications || result.items || []).map((item) => {
    const title = String(item.title || "").toLowerCase();
    const type = title.includes("payment") ? "payment" : title.includes("booking") ? "booking" : "order";
    return {
      id: item.id,
      type,
      title: item.title,
      message: item.message,
      createdAt: new Date(item.createdAt),
      isRead: Boolean(item.readAt),
      actionLabel: item.orderCode ? "View order" : "View notification",
      actionLink: item.orderCode ? `/orders/${encodeURIComponent(item.orderCode)}` : "",
      orderId: item.orderCode ? `#${item.orderCode}` : "",
    };
  });
}

export function markStaffNotificationRead(id) {
  return apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
}

export function markAllStaffNotificationsRead() {
  return apiRequest("/notifications/read-all", { method: "POST" });
}

export { mapStaffOrder };
