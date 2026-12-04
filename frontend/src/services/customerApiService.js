import { apiRequest } from "./api.js";

export async function getCustomerCatalog() {
  const [services, addOns] = await Promise.all([
    apiRequest("/api/services", { cache: "no-store" }),
    apiRequest("/api/add-ons", { cache: "no-store" }),
  ]);
  return { services, addOns };
}

export async function createCustomerBooking(request) {
  const order = await apiRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify(request),
  });
  dispatchOrderUpdated(order.id);
  return order;
}

export async function submitCustomerGcashReference(orderCode, request) {
  const result = await apiRequest(`/api/orders/${encodeURIComponent(orderCode)}/payments/gcash-reference`, {
    method: "POST",
    body: JSON.stringify(request),
  });
  dispatchOrderUpdated(orderCode);
  return result;
}

export async function completeSandboxGcashPayment(orderCode) {
  const result = await apiRequest(`/api/orders/${encodeURIComponent(orderCode)}/payments/gcash-sandbox`, {
    method: "POST",
  });
  dispatchOrderUpdated(orderCode);
  return result;
}

function dispatchOrderUpdated(orderCode) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lg-order-updated", {
      detail: { orderCode },
    }));
  }
}

export async function getCustomerOrders(customer) {
  const orders = await apiRequest("/api/orders/mine");
  return orders.map((order) => {
    const addOnDetails = order.addOnDetails?.length ? order.addOnDetails : order.addOns || [];

    return {
      id: order.id,
      customerId: String(customer.id),
      customer: customer.name,
      phone: customer.phone,
      service: order.service,
      serviceId: String(order.serviceId ?? ""),
      pricePerKg: Number(order.pricePerKg ?? 0),
      estWeight: order.estimatedWeightKg,
      weight: order.actualWeightKg ?? null,
      total: order.finalTotal ?? order.estimatedTotal,
      promotionTitle: order.promotionTitle || "",
      promotionDiscountPercent: Number(order.promotionDiscountPercent || 0),
      promotionDiscountAmount: Number(order.promotionDiscountAmount || 0),
      addOns: addOnDetails.map((addon) => typeof addon === "string"
        ? { name: addon, price: 0 }
        : { name: addon.name, price: Number(addon.price ?? 0) }),
      status: order.status,
      payment: {
        method: order.paymentMethod || order.preferredPaymentMethod,
        state: order.paymentStatus || "unpaid",
        amount: order.paidAmount ?? 0,
        pendingAmount: order.paymentStatus === "pending" ? order.paymentAmount || 0 : 0,
        reference: order.paymentReference || "",
        senderPhone: order.paymentSenderPhone || "",
        note: order.paymentNote || "",
        submittedAt: order.paymentSubmittedAt || null,
        paidAt: order.paidAt,
      },
      createdAt: order.createdAt,
      updatedAt: order.updatedAt || order.createdAt,
      scheduledAt: order.requestedAt,
      estimatedReadyAt: order.estimatedReadyAt,
      estimatedReady: order.estimatedReadyAt,
      bags: order.bagsCount,
      notes: order.notes || "",
      source: order.source || "online",
      history: (order.statusHistory || []).map((event) => ({
        at: event.changedAt,
        by: event.changedBy || "LaundryGo",
        text: event.reason || event.status,
      })),
      releasedAt: order.releasedAt,
      pickupQrValue: order.pickupQrValue,
    };
  });
}

export function getMyPickupQr(orderCode) {
  return apiRequest(`/api/orders/${encodeURIComponent(orderCode)}/pickup-qr`, {
    method: "POST",
  });
}
