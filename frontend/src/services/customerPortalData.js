import { getStatusColors } from "../theme/tokens.js";

export const getCustomerOrders = (orders = [], customer) => {
  if (!customer?.id) return [];

  return orders
    .filter((order) => String(order.customerId || "") === String(customer.id))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export function getLoyaltyProgress(orders = []) {
  const completedOrders = orders.filter((order) => order.status === "Released").length;
  const target = 10;

  return {
    current: Math.min(completedOrders, target),
    target,
    isUnlocked: completedOrders >= target,
  };
}

export function getAvailablePaymentMethods(settings) {
  return [
    { id: "Cash", label: "Cash on pickup", icon: "coin" },
    ...(settings?.gcashNumber?.trim()
      ? [{ id: "GCash", label: "GCash", icon: "phone" }]
      : []),
    ...(settings?.mayaNumber?.trim()
      ? [{ id: "Maya", label: "Maya", icon: "wallet" }]
      : []),
  ];
}

export { getStatusColors };
