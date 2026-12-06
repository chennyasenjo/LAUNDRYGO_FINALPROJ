function shopDateKey() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getCustomerPromotions(shopSettings) {
  const promotions = Array.isArray(shopSettings?.promotions)
    ? shopSettings.promotions
    : [];
  const today = shopDateKey();
  return promotions
    .filter((promotion) => promotion.endsOn >= today)
    .slice(0, 2);
}
