const FALLBACK_PROMOTIONS = [
  {
    code: "christmas-sale-2026",
    title: "Christmas Sale",
    description: "10% off your laundry when you bring 3 or more bags/items.",
    discountPercent: 10,
    startsOn: "2026-12-01",
    endsOn: "2026-12-31",
    minimumBags: 3,
  },
  {
    code: "heavy-laundry-2026",
    title: "Heavy Laundry",
    description: "Get 10% off Heavy Laundry service only.",
    discountPercent: 10,
    startsOn: "2026-12-05",
    endsOn: "2026-12-15",
    serviceCode: "heavy-laundry",
  },
];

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
  const promotions = Array.isArray(shopSettings?.promotions) && shopSettings.promotions.length
    ? shopSettings.promotions
    : FALLBACK_PROMOTIONS;
  const today = shopDateKey();
  return promotions
    .filter((promotion) => promotion.endsOn >= today)
    .slice(0, 2);
}
