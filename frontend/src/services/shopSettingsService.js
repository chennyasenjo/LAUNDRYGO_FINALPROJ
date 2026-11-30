import { apiRequest } from "./api";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function toEditorSettings(response) {
  const settings = response.settings || response;
  const schedule = DAYS.map((day) => {
    const savedDay = settings.schedule?.find((item) => item.day.toLowerCase() === day.toLowerCase());
    return savedDay
      ? { ...savedDay }
      : { day, isClosed: true, opensAt: "", closesAt: "" };
  });

  return {
    businessName: settings.businessName || "",
    phone: settings.phone || "",
    email: settings.email || "",
    address: settings.address || "",
    acceptingBookings: settings.acceptingBookings,
    gcashNumber: settings.gcashNumber || "",
    mayaNumber: settings.mayaNumber || "",
    logoUrl: settings.logoUrl || "",
    coverUrl: settings.coverUrl || "",
    notifyNewOrder: settings.notifyNewOrder,
    notifyPayment: settings.notifyPayment,
    notifyReady: settings.notifyReady,
    schedule,
    closures: (settings.closures || []).map((closure) => ({
      date: closure.date,
      label: closure.label || "",
    })),
    shopNotice: settings.shopNotice || "",
    loyalty: {
      enabled: settings.loyalty.enabled,
      ordersNeeded: settings.loyalty.ordersNeeded == null ? "" : String(settings.loyalty.ordersNeeded),
      reward: settings.loyalty.reward || "",
    },
    promotion: {
      enabled: settings.promotion?.enabled || false,
      title: settings.promotion?.title || "",
      description: settings.promotion?.description || "",
      discountPercent: settings.promotion?.discountPercent == null ? "" : String(settings.promotion.discountPercent),
      startsOn: settings.promotion?.startsOn || "",
      endsOn: settings.promotion?.endsOn || "",
    },
    bookingRules: {
      ordersPerDay: settings.bookingRules.ordersPerDay == null ? "" : String(settings.bookingRules.ordersPerDay),
      maximumWeightKg: settings.bookingRules.maximumWeightKg == null ? "" : String(settings.bookingRules.maximumWeightKg),
      minimumOrderKg: settings.bookingRules.minimumOrderKg == null ? "" : String(settings.bookingRules.minimumOrderKg),
      sameDayCutoff: settings.bookingRules.sameDayCutoff || "",
      autoApproveReturningCustomers: settings.bookingRules.autoApproveReturningCustomers,
    },
    staffPermissions: { ...settings.staffPermissions },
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
    mayaNumber: form.mayaNumber || null,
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
