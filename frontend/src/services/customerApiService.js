import { apiRequest } from "./api.js";

export async function getCustomerCatalog() {
  const [services, addOns] = await Promise.all([
    apiRequest("/api/services"),
    apiRequest("/api/add-ons"),
  ]);
  return { services, addOns };
}

export async function createCustomerBooking(request) {
  return apiRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function getCustomerOrders(customer) {
  const orders = await apiRequest("/api/orders/mine");
  return orders.map((order) => ({
    id: order.id,
    customerId: String(customer.id),
    customer: customer.name,
    phone: customer.phone,
    service: order.service,
    serviceId: String(order.serviceId),
    pricePerKg: order.pricePerKg,
    estWeight: order.estimatedWeightKg,
    weight: order.actualWeightKg,
    total: order.finalTotal ?? order.estimatedTotal,
    addOns: order.addOns.map((addon) => ({ name: addon.name, price: addon.price })),
    status: order.status,
    payment: {
      method: order.preferredPaymentMethod,
      state: order.paymentStatus,
      amount: order.paidAmount || 0,
      reference: "",
      paidAt: order.paidAt,
    },
    createdAt: order.createdAt,
    updatedAt: order.createdAt,
    scheduledAt: order.requestedAt,
    estimatedReadyAt: order.estimatedReadyAt,
    estimatedReady: order.estimatedReadyAt,
    bags: order.bagsCount,
    notes: order.notes || "",
    source: "online",
    history: order.statusHistory.map((event) => ({
      at: event.changedAt,
      by: "System",
      text: event.reason || event.status,
    })),
    pickupQrValue: order.pickupQrValue,
  }));
}

export function getMyPickupQr(orderCode) {
  return apiRequest(`/api/orders/${encodeURIComponent(orderCode)}/pickup-qr`, {
    method: "POST",
  });
}
