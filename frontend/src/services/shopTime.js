export const SHOP_TIME_ZONE = "Asia/Manila";
export const SHOP_DAY_MS = 24 * 60 * 60 * 1000;

const SHOP_UTC_OFFSET_MS = 8 * 60 * 60 * 1000;
const datePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SHOP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const hourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: SHOP_TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

export function shopDateParts(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = Object.fromEntries(
    datePartsFormatter.formatToParts(date)
      .filter(part => part.type !== "literal")
      .map(part => [part.type, Number(part.value)]),
  );
  return { year: parts.year, month: parts.month, day: parts.day };
}

export function shopDateKey(value) {
  const parts = shopDateParts(value);
  if (!parts) return "";
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function shopDateStart(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day) - SHOP_UTC_OFFSET_MS);
}

export function shopDayStart(value) {
  const parts = shopDateParts(value);
  return parts ? shopDateStart(parts.year, parts.month, parts.day) : null;
}

export function addShopDays(value, days) {
  return new Date(value.getTime() + days * SHOP_DAY_MS);
}

export function shopHour(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return -1;
  const hour = hourFormatter.formatToParts(date).find(part => part.type === "hour")?.value;
  return Number(hour);
}

export function formatShopDate(value, options, locale = "en-US") {
  return new Intl.DateTimeFormat(locale, {
    timeZone: SHOP_TIME_ZONE,
    ...options,
  }).format(value);
}
