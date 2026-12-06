import { ApiError, apiRequest } from "./api.js";

function toStaffOrder(order) {
  const confirmedPayments = (order.payments || []).filter(payment => payment.status === "confirmed");
  const pendingPayments = (order.payments || []).filter(payment => payment.status === "pending");
  const confirmedPayment = confirmedPayments
    .slice()
    .sort((a, b) => new Date(b.confirmedAt || b.createdAt) - new Date(a.confirmedAt || a.createdAt))[0];
  const pendingPayment = pendingPayments
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  const latestRejection = [...(order.statusHistory || [])]
    .reverse()
    .find((entry) => entry.toStatus === "Rejected");
  return {
    id: order.orderCode,
    customerId: order.customerUserId == null ? "" : String(order.customerUserId),
    customer: order.customerName,
    phone: order.customerPhone,
    service: order.service,
    serviceId: "",
    pricePerKg: order.pricePerKg,
    estWeight: order.estimatedWeightKg,
    weight: order.actualWeightKg,
    total: order.finalTotal ?? order.estimatedTotal,
    addOns: (order.addOns || []).map((name) => ({ name, price: null })),
    status: order.status,
    rejectReason: latestRejection?.reason || "",
    payment: {
      method: confirmedPayment?.method
        || pendingPayment?.method
        || order.preferredPaymentMethod,
      state: confirmedPayments.length ? "paid" : pendingPayments.length ? "pending" : "unpaid",
      amount: confirmedPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0),
      reference: confirmedPayment?.reference || pendingPayment?.reference || "",
      senderPhone: pendingPayment?.senderPhone || "",
      note: pendingPayment?.submissionNote || "",
      submittedAt: pendingPayment?.createdAt || null,
      paidAt: confirmedPayment?.confirmedAt || null,
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt || order.createdAt,
    receivedAt: null,
    releasedAt: order.releasedAt,
    scheduledAt: order.requestedAt,
    notes: order.notes || "",
    source: order.source,
    history: (order.statusHistory || []).map((event) => ({
      at: event.changedAt,
      by: event.changedBy || "System",
      text: event.reason || event.toStatus,
    })),
  };
}

function fromQueueItem(order) {
  return toStaffOrder({
    orderCode: order.orderCode,
    customerUserId: order.customerUserId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    source: order.source,
    service: order.service,
    pricePerKg: order.pricePerKg,
    estimatedWeightKg: order.estimatedWeightKg,
    actualWeightKg: order.actualWeightKg,
    estimatedTotal: order.estimatedTotal,
    finalTotal: order.finalTotal,
    bagsCount: null,
    preferredPaymentMethod: order.preferredPaymentMethod,
    status: order.status,
    requestedAt: order.requestedAt,
    estimatedReadyAt: null,
    releasedAt: order.releasedAt,
    notes: null,
    addOns: [],
    statusHistory: [],
    payments: order.paymentStatus === "pending"
      ? [{
        status: "pending",
        method: order.paymentMethod || order.preferredPaymentMethod,
        amount: order.paymentAmount,
        reference: order.paymentReference,
        senderPhone: order.paymentSenderPhone,
        submissionNote: order.paymentNote,
        createdAt: order.paymentCreatedAt,
      }]
      : order.isPaid ? [{ status: "confirmed", method: order.paymentMethod || order.preferredPaymentMethod, amount: order.paymentAmount, reference: order.paymentReference, confirmedAt: order.paymentConfirmedAt }] : [],
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
}

export async function getStaffOrders() {
  const pageSize = 100;
  const first = await apiRequest(`/api/staff/orders?page=1&pageSize=${pageSize}`);
  const pages = [first];
  for (let page = 2; page <= Math.ceil(first.totalCount / pageSize); page += 1) {
    pages.push(await apiRequest(`/api/staff/orders?page=${page}&pageSize=${pageSize}`));
  }
  return pages.flatMap((page) => page.orders.map(fromQueueItem));
}

export async function getStaffCustomers() {
  const result = await apiRequest("/api/staff/customers");
  if (!Array.isArray(result.customers)) {
    throw new Error("The customer list response was invalid.");
  }
  return result.customers.map((customer) => ({
    ...customer,
    id: String(customer.id),
  }));
}

export async function getStaffOrder(orderCode) {
  const order = await apiRequest(`/api/staff/orders/${encodeURIComponent(orderCode)}`);
  return toStaffOrder(order);
}

export function createStaffWalkInOrder(order) {
  return apiRequest("/api/staff/orders/walk-in", { method: "POST", body: order })
    .then(result => {
      window.dispatchEvent(new CustomEvent("lg-order-updated", {
        detail: { orderCode: result.orderCode },
      }));
      return result;
    });
}

export async function updateStaffOrder(orderCode, changes) {
  let path;
  let body;
  if (changes.acceptIt) path = `/api/staff/orders/${encodeURIComponent(orderCode)}/accept`;
  else if (changes.rejectIt) {
    path = `/api/staff/orders/${encodeURIComponent(orderCode)}/reject`;
    const reason = changes.rejectReason === "Other"
      ? `Other: ${changes.rejectNote}`
      : [changes.rejectReason, changes.rejectNote].filter(Boolean).join(": ");
    body = { reason };
  } else if (changes.weightKg !== undefined) {
    path = `/api/staff/orders/${encodeURIComponent(orderCode)}/weight`;
    body = { weightKg: changes.weightKg };
  } else if (changes.confirmPayIt) {
    path = `/api/staff/orders/${encodeURIComponent(orderCode)}/confirm-payment`;
    body = { method: changes.paymentMethod, reference: changes.paymentRef };
  } else if (changes.advanceIt) {
    path = `/api/staff/orders/${encodeURIComponent(orderCode)}/advance`;
  } else {
    throw new Error("Choose a supported order action.");
  }

  const result = await apiRequest(path, {
    method: "POST",
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  window.dispatchEvent(new CustomEvent("lg-order-updated", {
    detail: { orderCode },
  }));
  return result;
}

export async function verifyStaffPickupToken(token) {
  let result;
  try {
    result = await apiRequest("/api/staff/pickup/verify", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  } catch (error) {
    if (error instanceof ApiError && error.details?.tokenUsed) {
      const usedError = new Error(error.message);
      usedError.name = "PickupTokenUsedError";
      usedError.order = {
        id: error.details.orderCode,
        customer: error.details.customerName,
        status: error.details.status,
        releasedAt: error.details.releasedAt,
      };
      throw usedError;
    }
    throw error;
  }
  return {
    token,
    id: result.orderCode,
    customer: result.customerName,
    service: result.service,
    estWeight: result.estimatedWeightKg,
    weight: result.actualWeightKg,
    total: result.finalTotal || 0,
    status: result.status,
    payment: { state: result.isPaid ? "paid" : "unpaid" },
    expiresAt: result.expiresAt,
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
}

export async function redeemStaffPickupToken(token) {
  const result = await apiRequest("/api/staff/pickup/redeem", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  window.dispatchEvent(new CustomEvent("lg-order-updated", {
    detail: { orderCode: result.orderCode },
  }));
  return {
    ok: true,
    result: "released",
    message: `${result.orderCode} was released to ${result.customerName}.`,
    order: {
      id: result.orderCode,
      customer: result.customerName,
      status: result.status,
      releasedAt: result.releasedAt,
    },
  };
}
