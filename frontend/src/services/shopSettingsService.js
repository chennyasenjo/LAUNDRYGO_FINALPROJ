import { apiRequest } from "./api";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function toEditorSettings(response) {
  const settings = response?.settings || response || {};
  const loyalty = settings.loyalty || {};
  const promotion = settings.promotion || {};
  const bookingRules = settings.bookingRules || {};
  const staffPermissions = settings.staffPermissions || {};
  const schedule = DAYS.map((day) => {
    const savedDay = settings.schedule?.find((item) => item?.day?.toLowerCase() === day.toLowerCase());
    return savedDay
      ? { ...savedDay }
      : { day, isClosed: true, opensAt: "", closesAt: "" };
  });

  return {
    businessName: settings.businessName || "",
    phone: settings.phone || "",
    email: settings.email || "",
    address: settings.address || "",
    acceptingBookings: settings.acceptingBookings ?? true,
    gcashNumber: settings.gcashNumber || "",
    gcashAccountName: settings.gcashAccountName || "",
    gcashQrImageUrl: settings.gcashQrImageUrl || "",
    logoUrl: settings.logoUrl || "",
    coverUrl: settings.coverUrl || "",
    notifyNewOrder: settings.notifyNewOrder ?? true,
    notifyPayment: settings.notifyPayment ?? true,
    notifyReady: settings.notifyReady ?? true,
    schedule,
    closures: (settings.closures || []).map((closure) => ({
      date: closure.date,
      label: closure.label || "",
    })),
    shopNotice: settings.shopNotice || "",
    loyalty: {
      enabled: loyalty.enabled ?? false,
      ordersNeeded: loyalty.ordersNeeded == null ? "" : String(loyalty.ordersNeeded),
      reward: loyalty.reward || "",
    },
    promotion: {
      enabled: promotion.enabled ?? false,
      title: promotion.title || "",
      description: promotion.description || "",
      discountPercent: promotion.discountPercent == null ? "" : String(promotion.discountPercent),
      startsOn: promotion.startsOn || "",
      endsOn: promotion.endsOn || "",
    },
    bookingRules: {
      ordersPerDay: bookingRules.ordersPerDay == null ? "" : String(bookingRules.ordersPerDay),
      maximumWeightKg: bookingRules.maximumWeightKg == null ? "" : String(bookingRules.maximumWeightKg),
      minimumOrderKg: bookingRules.minimumOrderKg == null ? "" : String(bookingRules.minimumOrderKg),
      sameDayCutoff: bookingRules.sameDayCutoff || "",
      autoApproveReturningCustomers: bookingRules.autoApproveReturningCustomers ?? false,
    },
    staffPermissions: {
      approveOrders: staffPermissions.approveOrders ?? true,
      confirmPayments: staffPermissions.confirmPayments ?? true,
      editServicePrices: staffPermissions.editServicePrices ?? true,
      viewReports: staffPermissions.viewReports ?? true,
    },
  };
}

export function toApiSettings(form) {
  const numberOrNull = (value) => value === "" ? null : Number(value);
  return {
    businessName: form.businessName,
    phone: form.phone,
    email: form.email,
    address: form.address,
    location: form.address,
    logoUrl: form.logoUrl || null,
    coverUrl: form.coverUrl || null,
    gcashNumber: form.gcashNumber || null,
    gcashAccountName: form.gcashAccountName || null,
    gcashQrImageUrl: form.gcashQrImageUrl || null,
    shopNotice: form.shopNotice,
    acceptingBookings: form.acceptingBookings,
    notifyNewOrder: form.notifyNewOrder,
    notifyPayment: form.notifyPayment,
    notifyReady: form.notifyReady,
    schedule: form.schedule.map((day) => ({
      ...day,
      opensAt: day.isClosed ? null : day.opensAt,
      closesAt: day.isClosed ? null : day.closesAt,
    })),
    closures: form.closures
      .filter((closure) => closure.date)
      .map((closure) => ({ date: closure.date, label: closure.label || null })),
    loyalty: {
      enabled: form.loyalty.enabled,
      ordersNeeded: numberOrNull(form.loyalty.ordersNeeded),
      reward: form.loyalty.reward || null,
    },
    promotion: {
      enabled: form.promotion.enabled,
      title: form.promotion.title || null,
      description: form.promotion.description || null,
      discountPercent: numberOrNull(form.promotion.discountPercent),
      startsOn: form.promotion.startsOn || null,
      endsOn: form.promotion.endsOn || null,
    },
    bookingRules: {
      ordersPerDay: numberOrNull(form.bookingRules.ordersPerDay),
      maximumWeightKg: numberOrNull(form.bookingRules.maximumWeightKg),
      minimumOrderKg: numberOrNull(form.bookingRules.minimumOrderKg),
      sameDayCutoff: form.bookingRules.sameDayCutoff || null,
      autoApproveReturningCustomers: form.bookingRules.autoApproveReturningCustomers,
    },
    staffPermissions: form.staffPermissions,
  };
}

export async function getAdminShopSettings() {
  const response = await apiRequest("/api/admin/shop-settings");
  return {
    settings: toEditorSettings(response),
    lastUpdatedBy: response.lastUpdatedBy,
    lastUpdatedAt: response.lastUpdatedAt,
  };
}

export async function saveAdminShopSettings(form) {
  const response = await apiRequest("/api/admin/shop-settings", {
    method: "PUT",
    body: JSON.stringify(toApiSettings(form)),
  });
  return {
    settings: toEditorSettings(response),
    lastUpdatedBy: response.lastUpdatedBy,
    lastUpdatedAt: response.lastUpdatedAt,
  };
}
