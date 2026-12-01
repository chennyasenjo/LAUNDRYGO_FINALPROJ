import { getStatusColors } from "../theme/tokens.js";

export const getCustomerOrders = (orders = [], customer) => {
  if (!customer?.id) return [];

  return orders
    .filter((order) => String(order.customerId || "") === String(customer.id))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export function getLoyaltyProgress(orders = [], loyaltySettings) {
  const completedOrders = orders.filter((order) => order.status === "Released").length;
  const target = Number(loyaltySettings?.ordersNeeded) > 0
    ? Number(loyaltySettings.ordersNeeded)
    : 10;

  return {
    current: Math.min(completedOrders, target),
    target,
    reward: loyaltySettings?.reward || "Free 1 kg wash",
    enabled: loyaltySettings?.enabled !== false,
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
      ? [{ id: "Maya", label: "PayMaya", icon: "wallet" }]
      : []),
  ];
}

export { getStatusColors };
