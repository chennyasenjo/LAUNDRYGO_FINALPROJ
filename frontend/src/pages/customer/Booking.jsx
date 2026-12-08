import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getServicePicture, Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { getCurrentCustomer } from "../../services/authService.js";
import { getAvailablePaymentMethods } from "../../services/customerPortalData.js";
import { createCustomerBooking } from "../../services/customerApiService.js";
import useCustomerCatalog from "../../hooks/useCustomerCatalog.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import { getCustomerPromotions } from "../../services/customerPromotions.js";

/* =====================================================================
   Booking.jsx  –  LaundryGo "Book Laundry" (5 steps in one component)
   JSX is on top, styles are defined at the bottom of this file.
   Responsive: phone (<640px), desktop (1024px+)

   Route:  <Route path="/book" element={<Booking />} />
   On submit the booking is saved through the customer orders API and the
   persisted order details page is opened.

   ===================================================================== */

const STEPS = ["Service", "Schedule", "Details", "Payment", "Summary"];

const NEXT_LABEL = [
  "NEXT: CHOOSE SCHEDULE",
  "NEXT: LAUNDRY DETAILS",
  "NEXT: PAYMENT",
  "NEXT: REVIEW BOOKING",
  "SUBMIT BOOKING",
];

const PAYMENTS = [
  { id: "cash", label: "Cash on pickup", title: "Pay with cash.", desc: "The final amount will be shown once your laundry has been weighed, and payment will be collected when you pick up your laundry." },
  { id: "gcash", label: "GCash", title: "Pay via GCash.", desc: "After your laundry is weighed, submit the GCash reference number for payment verification." },
];
const PAYMENT_METHOD_VALUES = { cash: "Cash", gcash: "GCash", maya: "Maya" };
const TIME_SLOTS = ["8:00 AM", "10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM"];

const peso = (n) => `₱${Number(n).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
const SHOP_UTC_OFFSET = "+08:00";
const getDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getDateFromKey = (key) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};
const timeToMinutes = (value) => {
  if (!value) return 0;
  const [time, period] = value.trim().split(/\s+/);
  let [hour, minute] = time.split(":").map(Number);
  if (period) hour = (hour % 12) + (period.toUpperCase() === "PM" ? 12 : 0);
  return hour * 60 + minute;
};
const to24HourTime = (value) => {
  const [time, period] = value.trim().split(/\s+/);
  let [hour, minute] = time.split(":").map(Number);
  if (period) hour = (hour % 12) + (period.toUpperCase() === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};
const shopDateKey = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};
const getPromotionEligibility = (promotion, serviceCode, bags, today) => {
  const inDateRange = today >= promotion.startsOn && today <= promotion.endsOn;
  const meetsMinimumBags = !promotion.minimumBags
    || Number(bags || 0) >= Number(promotion.minimumBags);
  const matchesService = !promotion.serviceCode
    || String(serviceCode || "").toLowerCase() === promotion.serviceCode.toLowerCase();
  return {
    inDateRange,
    meetsMinimumBags,
    matchesService,
    eligible: inDateRange && meetsMinimumBags && matchesService,
  };
};
const currentShopMinutes = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return Number(values.hour) * 60 + Number(values.minute);
};
const weekdayForKey = (key) => new Date(`${key}T12:00:00${SHOP_UTC_OFFSET}`).getDay();

/* Keep the existing 15-day booking window, anchored to the shop's Manila date. */
const buildDays = () =>
  Array.from({ length: 15 }, (_, i) => {
    const d = getDateFromKey(shopDateKey());
    d.setDate(d.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return {
      key,
      wd: d.toLocaleDateString("en-US", { weekday: "short" }),
      day: d.getDate(),
      label: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    };
  });

export default function Booking() {
  const navigate = useNavigate();
  const { state, search } = useLocation();
  const days = useMemo(() => buildDays(), []);
  const { settings: shopSettings, error: settingsError } = usePublicShopSettings();
  const requestedPromo = new URLSearchParams(search).get("promo");
  const {
    services: serviceRecords,
    addOns: catalogAddOns,
    error: catalogError,
  } = useCustomerCatalog();
  const allowedPaymentIds = useMemo(() => {
    return new Set(getAvailablePaymentMethods(shopSettings).map((method) => method.id.toLowerCase()));
  }, [shopSettings]);
  const visiblePayments = PAYMENTS;
  const addons = useMemo(() => catalogAddOns.map((item) => ({
    id: item.code,
    name: item.name,
    price: item.pricePerLoad,
    unit: item.unit || "load",
  })), [catalogAddOns]);
  const services = useMemo(() => serviceRecords
    .map(service => {
      return {
        id: service.code,
        name: service.name,
        photo: service.photoUrl || getServicePicture(service.name).photo,
        price: service.pricePerKg,
        minimumWeightKg: Number(service.minimumWeightKg ?? 0.5),
        desc: service.description,
      };
    }), [serviceRecords]);
  const minimumOrderWeight = Number(shopSettings?.bookingRules?.minimumOrderKg || 0.5);
  const maximumWeight = Number(shopSettings?.bookingRules?.maximumWeightKg || 50);

  const [step, setStep] = useState(0); // 0–4
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [customerProfile, setCustomerProfile] = useState(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [focusedDate, setFocusedDate] = useState("");
  const dayButtonRefs = useRef({});
  const submissionInFlight = useRef(false);
  const [form, setForm] = useState(() => ({
    serviceId: state?.serviceId || "",
    date: "",
    time: "",
    weight: minimumOrderWeight,
    bags: null,
    notes: "",
    addons: [],
    payment: "",
  }));

  useEffect(() => {
    let active = true;
    getCurrentCustomer()
      .then((account) => {
        if (active) setCustomerProfile(account);
      })
      .catch((error) => {
        if (active) setBookingError(error instanceof Error ? error.message : "Could not load your profile preferences.");
      });
    return () => { active = false; };
  }, []);

  const update = (field, value) => setForm((f) => {
    if (field === "serviceId") {
      const selectedService = services.find((item) => item.id === value);
      const minimum = Math.max(minimumOrderWeight, selectedService?.minimumWeightKg ?? minimumOrderWeight);
      return {
        ...f,
        serviceId: value,
        weight: Number(f.weight) < minimum ? minimum : f.weight,
      };
    }
    return { ...f, [field]: value };
  });
  const toggleAddon = (id) =>
    setForm((f) => ({
      ...f,
      addons: f.addons.includes(id) ? f.addons.filter((a) => a !== id) : [...f.addons, id],
    }));

  // Scroll to top whenever the step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  useEffect(() => {
    if (focusedDate) {
      dayButtonRefs.current[focusedDate]?.focus();
    }
  }, [calendarMonth, focusedDate]);

  /* ---------- Derived values ---------- */
  const service = services.find((s) => s.id === form.serviceId);
  const todayForPromos = shopDateKey();
  const availablePromotions = getCustomerPromotions(shopSettings);
  const requestedPromotion = requestedPromo
    ? availablePromotions.find((promo) => promo.code === requestedPromo) || null
    : null;
  const selectedPromotion = requestedPromo
    ? requestedPromotion
    : availablePromotions.find((promo) =>
      getPromotionEligibility(promo, service?.id, form.bags, todayForPromos).eligible) || null;
  const promotionEligibility = selectedPromotion
    ? getPromotionEligibility(selectedPromotion, service?.id, form.bags, todayForPromos)
    : null;
  const promotionInDateRange = Boolean(promotionEligibility?.inDateRange);
  const minimumWeight = Math.max(minimumOrderWeight, service?.minimumWeightKg ?? minimumOrderWeight);
  const weightValue = Number(form.weight);
  const weightValid = Number.isFinite(weightValue) && weightValue >= minimumWeight && weightValue <= maximumWeight;

  useEffect(() => {
    setForm((current) => Number(current.weight) < minimumWeight
      ? { ...current, weight: minimumWeight }
      : current);
  }, [minimumWeight]);
  const dateObj = days.find((d) => d.key === form.date);
  const timeSlots = TIME_SLOTS.map((slot) => {
    if (!form.date || !shopSettings?.acceptingBookings) return { value: slot, available: false };
    const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekdayForKey(form.date)];
    const schedule = shopSettings.schedule?.find((item) => item.day === dayName);
    if (!schedule || schedule.isClosed || shopSettings.closures?.some((closure) => closure.date === form.date)) return { value: slot, available: false };
    const slotMinutes = timeToMinutes(slot);
    if (slotMinutes < timeToMinutes(schedule.opensAt) || slotMinutes >= timeToMinutes(schedule.closesAt)) return { value: slot, available: false };
    if (form.date === shopDateKey()
      && shopSettings.bookingRules?.sameDayCutoff
      && timeToMinutes(shopSettings.bookingRules.sameDayCutoff) <= currentShopMinutes()) return { value: slot, available: false };
    return { value: slot, available: true };
  });
  const availableDateKeys = useMemo(() => new Set(days
    .filter((day) => {
      if (!shopSettings) return false;
      const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekdayForKey(day.key)];
      const schedule = shopSettings.schedule?.find((item) => item.day === dayName);
      return Boolean(shopSettings.acceptingBookings && schedule && !schedule.isClosed
  && !shopSettings.closures?.some((closure) => closure.date === day.key));
    })
    .map((day) => day.key)), [days, shopSettings]);
  const firstAvailableDate = getDateFromKey(days[0].key);
  const lastAvailableDate = getDateFromKey(days[days.length - 1].key);
  const todayKey = shopDateKey();
  const firstMonth = new Date(firstAvailableDate.getFullYear(), firstAvailableDate.getMonth(), 1);
  const lastMonth = new Date(lastAvailableDate.getFullYear(), lastAvailableDate.getMonth(), 1);
  const daysInCalendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const leadingCalendarCells = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const calendarCells = Array.from(
    { length: Math.ceil((leadingCalendarCells + daysInCalendarMonth) / 7) * 7 },
    (_, index) => {
      const dayNumber = index - leadingCalendarCells + 1;
      if (dayNumber < 1 || dayNumber > daysInCalendarMonth) return null;
      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), dayNumber);
      return { key: getDateKey(date), date, day: dayNumber };
    },
  );
  const calendarWeeks = Array.from({ length: calendarCells.length / 7 }, (_, index) =>
    calendarCells.slice(index * 7, index * 7 + 7),
  );
  const visibleCalendarDays = calendarCells.filter(Boolean);
  const initialFocusDate =
    visibleCalendarDays.find((day) => day.key === form.date)?.key
    || visibleCalendarDays.find((day) => day.key === todayKey)?.key
    || visibleCalendarDays[0]?.key;
  const selectedDateLabel = dateObj
    ? getDateFromKey(dateObj.key).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    : "";
  const savedPayment = String(customerProfile?.preferences?.defaultPaymentMethod || "").toLowerCase();
  const selectedPaymentId = allowedPaymentIds.has(form.payment)
    ? form.payment
    : allowedPaymentIds.has(savedPayment) ? savedPayment : "cash";
  const payment = PAYMENTS.find((p) => p.id === selectedPaymentId);
  const laundryPreferences = customerProfile?.preferences?.laundry;
  const orderNotes = [
    laundryPreferences && [
      "Customer laundry preferences:",
      `Detergent scent: ${laundryPreferences.detergentScent || "No preference"}`,
      `Fabric softener: ${laundryPreferences.fabricSoftener ? "Yes" : "No"}`,
      laundryPreferences.specialInstructions?.trim()
        ? `Special instructions: ${laundryPreferences.specialInstructions.trim()}`
        : "",
    ].filter(Boolean).join("\n"),
    form.notes.trim() ? `Booking instructions: ${form.notes.trim()}` : "",
  ].filter(Boolean).join("\n\n");
  const chosenAddons = addons.filter((a) => form.addons.includes(a.id));
  const meetsPromotionBagRequirement = promotionEligibility?.meetsMinimumBags ?? true;
  const matchesPromotionService = promotionEligibility?.matchesService ?? true;
  const promotionRequirement = meetsPromotionBagRequirement && matchesPromotionService;
  const promotionRequirementMessage = [
    !meetsPromotionBagRequirement && `${selectedPromotion.minimumBags}+ bags/items required`,
    !matchesPromotionService
      && `Choose ${services.find((item) => item.id.toLowerCase() === selectedPromotion.serviceCode.toLowerCase())?.name || selectedPromotion.serviceCode}`,
  ].filter(Boolean).join(" and ");
  const promotionEligible = Boolean(selectedPromotion && promotionInDateRange && promotionRequirement);
  const promotionPercent = promotionEligible ? Number(selectedPromotion.discountPercent || 0) : 0;
  const paymentIcons = {
    cash: "coin",
    gcash: "phone",
  };

  const { base, addonsTotal, discountAmount, total } = useMemo(() => {
    const b = service && weightValid ? service.price * weightValue : 0;
    const a = chosenAddons.reduce((sum, x) => sum + x.price, 0);
    const discount = promotionEligible && Number.isFinite(promotionPercent)
      ? Math.round((b * promotionPercent + Number.EPSILON) * 100) / 100
      : 0;
    return { base: b, addonsTotal: a, discountAmount: discount, total: b - discount + a };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, weightValue, weightValid, form.addons, promotionEligible, promotionPercent]);

  const canNext = [
    !!service,
    !!form.date && !!form.time,
    weightValid,
    !!selectedPaymentId,
    Boolean(shopSettings?.acceptingBookings && !catalogError && !settingsError),
  ][step];

  const moveCalendarFocus = (event, dateKey) => {
    const offsets = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;

    event.preventDefault();
    const targetDate = getDateFromKey(dateKey);
    targetDate.setDate(targetDate.getDate() + offset);
    const targetMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    if (targetMonth < firstMonth) targetDate.setTime(firstMonth.getTime());
    if (targetMonth > lastMonth) {
      targetDate.setTime(new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0).getTime());
    }

    setFocusedDate(getDateKey(targetDate));
    const focusMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    if (focusMonth.getTime() !== calendarMonth.getTime()) setCalendarMonth(focusMonth);
  };

  const next = () => {
    if (!canNext) return;
    if (step < 4) return setStep((s) => s + 1);
    void submit();
  };

  const submit = async () => {
    if (submissionInFlight.current) return;
    setBookingError("");
    if (!service) {
      setBookingError("Choose a laundry service.");
      return;
    }
    if (!form.date || !form.time) {
      setBookingError("Choose a drop-off date and time.");
      return;
    }
    if (!weightValid) {
      setBookingError(`Estimated weight must be between ${minimumWeight} and ${maximumWeight} kg.`);
      return;
    }
    if (!payment || !allowedPaymentIds.has(selectedPaymentId) || !PAYMENT_METHOD_VALUES[selectedPaymentId]) {
      setBookingError("Choose an available payment method.");
      return;
    }
    if (!shopSettings?.acceptingBookings) {
      setBookingError("The shop is not currently accepting bookings.");
      return;
    }
    if (selectedPromotion && !promotionInDateRange) {
      setBookingError("This promotion is not active today. Please refresh the page and review the available offers.");
      return;
    }
    if (selectedPromotion?.minimumBags && Number(form.bags || 0) < Number(selectedPromotion.minimumBags)) {
      setBookingError(`${selectedPromotion.title} needs at least ${selectedPromotion.minimumBags} bags/items.`);
      return;
    }
    if (selectedPromotion?.serviceCode
      && service.id.toLowerCase() !== selectedPromotion.serviceCode.toLowerCase()) {
      const requiredService = services.find((item) => item.id.toLowerCase() === selectedPromotion.serviceCode.toLowerCase());
      setBookingError(`${selectedPromotion.title} applies to ${requiredService?.name || selectedPromotion.serviceCode} service.`);
      return;
    }
    if (orderNotes.length > 2000) {
      setBookingError("Instructions must be 2000 characters or fewer.");
      return;
    }

    const requestedAt = new Date(`${form.date}T${to24HourTime(form.time)}:00${SHOP_UTC_OFFSET}`);
    if (!Number.isFinite(requestedAt.getTime()) || requestedAt <= new Date()) {
      setBookingError("Choose a future drop-off date and time.");
      return;
    }

    submissionInFlight.current = true;
    setSubmitting(true);
    try {
      const customer = await getCurrentCustomer();
      if (!customer) {
        setBookingError("Your customer session expired. Please sign in again.");
        return;
      }
      const result = await createCustomerBooking({
        serviceCode: service.id,
        estimatedWeightKg: Number(form.weight),
        requestedAt: requestedAt.toISOString(),
        bagsCount: form.bags,
        addOnCodes: chosenAddons.map((addon) => addon.id),
        preferredPaymentMethod: PAYMENT_METHOD_VALUES[selectedPaymentId],
        notes: orderNotes,
        promotionCode: selectedPromotion?.code || null,
      });
      navigate(`/orders/${encodeURIComponent(result.id)}`);
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : "Could not submit booking.");
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout mobileFrame>
      <style>{css}</style>
      <BookingLayout
        step={step}
        customerName={customerProfile?.name || ""}
        shopLocation={shopSettings?.address || shopSettings?.location || ""}
      >
        {(bookingError || catalogError || settingsError) && (
          <p className="bk-note" role="alert">{bookingError || catalogError || settingsError}</p>
        )}
        {step === 0 && (
          <div className="bk-service-layout">
            <section className="bk-service-section">
              <h2 className="bk-heading">Select a Service</h2>
              <div className="bk-svc-grid" role="radiogroup" aria-label="Choose a laundry service">
                {services.map((s) => {
                  const on = form.serviceId === s.id;
                  const ServiceIcon = s.name.toLowerCase().includes("heavy")
                    ? "heavy"
                    : s.name.toLowerCase().includes("comforter")
                      ? "blanket"
                      : s.name.toLowerCase().includes("press")
                        ? "press"
                        : "fold";
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={`${s.name}, ${peso(s.price)} per kilogram`}
                      key={s.id}
                      className={`bk-svc${on ? " selected" : ""}`}
                      onClick={() => update("serviceId", s.id)}
                    >
                      <span className="bk-svc-icon" aria-hidden="true">
                        <PictureIcon name={ServiceIcon} size={23} />
                        {s.photo && <img className="bk-svc-photo" src={s.photo} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
                      </span>
                      <span className="bk-svc-body">
                        <span className="bk-svc-title-row">
                          <span className="bk-svc-name">{s.name}</span>
                          {s.name.toLowerCase().includes("fold") && <span className="bk-popular">Most popular</span>}
                          <span className="bk-svc-price">{peso(s.price)} <small>/kg</small></span>
                        </span>
                        <span className="bk-svc-desc">{s.desc}</span>
                        <span className="bk-svc-meta">
                          <span className="bk-svc-minimum">Min. {Math.max(minimumOrderWeight, s.minimumWeightKg)} kg</span>
                        </span>
                      </span>
                      <span className="bk-svc-choice">
                        <span className="bk-radio" aria-hidden="true">{on && <PictureIcon name="check" size={14} />}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <SurfaceCard as="aside" className="bk-summary" aria-live="polite">
              <h2 className="bk-summary-heading">Booking summary</h2>
              {service ? (
                <div className="bk-summary-details">
                  <div className="bk-summary-service">
                    <span className="bk-summary-icon" aria-hidden="true">
                      <PictureIcon name="wash-machine" size={20} />
                    </span>
                    <div>
                      <p className="bk-summary-name">{service.name}</p>
                      <p className="bk-summary-price">{peso(service.price)} / kg</p>
                    </div>
                  </div>
                  <dl className="bk-summary-list">
                    <div><dt>Minimum weight</dt><dd>{minimumWeight} kg</dd></div>
                  </dl>
                  <p className="bk-summary-note">Final price is based on the weighed laundry.</p>
                </div>
              ) : (
                <div className="bk-summary-empty">
                  <span className="bk-summary-icon" aria-hidden="true"><PictureIcon name="wash-machine" size={20} /></span>
                  <div>
                    <p className="bk-summary-state">No service selected yet</p>
                    <p className="bk-summary-name">Choose a service</p>
                    <p className="bk-summary-note">Pricing will appear here after selection</p>
                  </div>
                </div>
              )}
              <button type="button" className="bk-next bk-summary-next" disabled={!canNext || submitting} onClick={next}>
                <span className="bk-summary-next-desktop">{NEXT_LABEL[0]}</span>
                <span className="bk-summary-next-mobile">{NEXT_LABEL[0]}</span>
              </button>
          </SurfaceCard>
          </div>
        )}

          {/* ---------------- STEP 2: SCHEDULE ---------------- */}
          {step === 1 && (
            <section className="bk-schedule-step">
              <div className="bk-schedule-content">
                <h2 className="bk-heading">Drop-off schedule</h2>
                <p className="bk-lead">LaundryGo is drop-off only. Select your preferred date and time.</p>
                <div className="bk-schedule-layout">
                  <SurfaceCard className="bk-calendar-card">
                  <div className="bk-calendar-header">
                    <h3>
                      {calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </h3>
                    <div className="bk-calendar-nav">
                      <button
                        type="button"
                        aria-label="Previous month"
                        disabled={calendarMonth <= firstMonth}
                        onClick={() => {
                          setFocusedDate("");
                          setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
                        }}
                      >
                        <PictureIcon name="chevron-left" size={18} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next month"
                        disabled={calendarMonth >= lastMonth}
                        onClick={() => {
                          setFocusedDate("");
                          setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
                        }}
                      >
                        <PictureIcon name="chevron-right" size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="bk-calendar-grid" key={`${calendarMonth.getFullYear()}-${calendarMonth.getMonth()}`} role="grid" aria-label="Choose a drop-off date">
                    <div className="bk-calendar-weekdays" role="row">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                        <span role="columnheader" key={weekday}>{weekday}</span>
                      ))}
                    </div>
                    {calendarWeeks.map((week, weekIndex) => (
                      <div className="bk-calendar-week" role="row" key={weekIndex}>
                        {week.map((day, dayIndex) => {
                          if (!day) {
                            return <span className="bk-calendar-empty" role="gridcell" aria-hidden="true" key={`empty-${weekIndex}-${dayIndex}`} />;
                          }

                          const available = availableDateKeys.has(day.key) && day.key >= todayKey;
                          const selected = form.date === day.key;
                          const today = todayKey === day.key;
                          const calendarDateLabel = day.date.toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          });
                          const focusKey = visibleCalendarDays.some((visibleDay) => visibleDay.key === focusedDate)
                            ? focusedDate
                            : initialFocusDate;

                          return (
                            <span className="bk-calendar-cell" role="gridcell" key={day.key}>
                              <button
                                type="button"
                                className={`bk-calendar-day${today ? " today" : ""}${selected ? " selected" : ""}${!available ? " unavailable" : ""}`}
                                aria-label={calendarDateLabel}
                                aria-pressed={selected}
                                disabled={!available}
                                tabIndex={day.key === focusKey ? 0 : -1}
                                ref={(element) => { dayButtonRefs.current[day.key] = element; }}
                                onClick={() => {
                                  if (!available) return;
                                  update("date", day.key);
                                  update("time", "");
                                  setFocusedDate(day.key);
                                }}
                                onKeyDown={(event) => moveCalendarFocus(event, day.key)}
                              >
                                {day.day}
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <p className="bk-calendar-selection" aria-live="polite">
                    <PictureIcon name="calendar" size={16} />
                    {selectedDateLabel ? `Selected: ${selectedDateLabel}${form.time ? ` at ${form.time}` : ""}` : "Select a date to see drop-off times."}
                  </p>
                  </SurfaceCard>

                  <div className="bk-time-panel bk-surface">
                    <h3 className="bk-label">Select Time Slot</h3>
                    <div className="bk-times" role="radiogroup" aria-label="Available times">
                      {timeSlots.map(({ value, available }) => (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={form.time === value}
                          key={value}
                          className={`bk-time${form.time === value ? " selected" : ""}${!available ? " unavailable" : ""}`}
                          disabled={!available}
                          onClick={() => update("time", value)}
                        >
                          <PictureIcon name="clock" size={15} />
                          {value}
                        </button>
                      ))}
                    </div>
                    <div className="bk-schedule-actions">
                      <button type="button" className="bk-next bk-schedule-next" disabled={!canNext} onClick={next}>
                        {NEXT_LABEL[1]}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------------- STEP 3: DETAILS ---------------- */}
          {step === 2 && (
            <section>
              <h2 className="bk-heading">Laundry details</h2>
              <div className="bk-two">
                <div className="bk-stack">
                  <div className="bk-card">
                    <h3 className="bk-label flat">Estimated laundry weight (kg)</h3>
                    <div className="bk-counter">
                      <button
                        type="button"
                        aria-label="Decrease weight"
                        disabled={!weightValid || weightValue <= minimumWeight}
                        onClick={() => update("weight", Math.max(minimumWeight, Number((weightValue - 0.5).toFixed(1))))}
                      >
                        −
                      </button>
                      <input
                        className="bk-weight-input"
                        type="number"
                        min={minimumWeight}
                        max={maximumWeight}
                        step="0.1"
                        inputMode="decimal"
                        aria-label="Estimated laundry weight in kilograms"
                        aria-describedby={weightValid ? "bk-weight-hint" : "bk-weight-hint bk-weight-error"}
                        aria-invalid={!weightValid}
                        value={form.weight}
                        onChange={(event) => update("weight", event.currentTarget.value)}
                      />
                      <button
                        type="button"
                        aria-label="Increase weight"
                        disabled={weightValid && weightValue >= maximumWeight}
                        onClick={() => update("weight", weightValid ? Math.min(maximumWeight, Number((weightValue + 0.5).toFixed(1))) : minimumWeight)}
                      >
                        +
                      </button>
                    </div>
                    <p className="bk-hint" id="bk-weight-hint">Enter between {minimumWeight} and {maximumWeight} kg. Actual price is set after weighing.</p>
                    {!weightValid && <p className="bk-weight-error" id="bk-weight-error" role="alert">Enter a weight between {minimumWeight} and {maximumWeight} kg.</p>}
                  </div>

                  <div className="bk-card">
                    <h3 className="bk-label flat">Number of bags / items (optional)</h3>
                    <div className="bk-counter">
                      <button type="button" aria-label="Decrease count" disabled={form.bags === null} onClick={() => update("bags", form.bags <= 1 ? null : form.bags - 1)}>−</button>
                      <output aria-live="polite">{form.bags ?? "—"}</output>
                      <button type="button" aria-label="Increase count" onClick={() => update("bags", (form.bags ?? 0) + 1)}>+</button>
                    </div>
                    <p className="bk-hint">Optional — tap + if you want to provide a count.</p>
                  </div>

                  <div className="bk-card">
                    <label className="bk-label flat" htmlFor="bk-notes">Special Instructions (optional)</label>
                    <textarea
                      id="bk-notes"
                      className="bk-textarea"
                      rows={3}
                      value={form.notes}
                      onChange={(e) => update("notes", e.target.value)}
                      placeholder="e.g. Handle delicate fabrics with care, separate colors from whites..."
                    />
                  </div>
                </div>

                <div className="bk-stack">
                  <div className="bk-card">
                    <h3 className="bk-label flat">Optional add-ons</h3>
                    <div className="bk-addons">
                      {addons.map((a) => {
                        const on = form.addons.includes(a.id);
                        return (
                          <button type="button" role="checkbox" aria-checked={on} key={a.id} className={`bk-addon${on ? " selected" : ""}`} onClick={() => toggleAddon(a.id)}>
                            <span className="bk-check">{on && <PictureIcon name="check" size={12} />}</span>
                            <span className="bk-addon-name">{a.name}</span>
                            <span className="bk-addon-price">{peso(a.price)}/{a.unit}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bk-card bk-totals">
                    <div className="bk-line">
                      <span>Base ({weightValid ? weightValue : "—"} kg × {peso(service?.price ?? 0)}/kg)</span>
                      <b>{peso(base)}</b>
                    </div>
                    {selectedPromotion && (
                      <div className="bk-line">
                        <span>{promotionEligible ? `Promotion discount (${promotionPercent}%)` : "Promotion"}</span>
                        <b>{promotionEligible ? `−${peso(discountAmount)}` : promotionRequirementMessage || "Not currently available"}</b>
                      </div>
                    )}
                    <div className="bk-line">
                      <span>Add-ons</span>
                      <b>+{peso(addonsTotal)}</b>
                    </div>
                    <div className="bk-line total">
                      <span>Estimated total</span>
                      <b>{peso(total)}</b>
                    </div>
                    <p className="bk-hint center">Final price based on actual weight</p>
                    <p className="bk-quote">“Final price will be based on the actual weight measured by our staff.”</p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------------- STEP 4: PAYMENT ---------------- */}
          {step === 3 && (
            <section className="bk-payment-page">
              <h2 className="bk-heading">Preferred Payment Method</h2>
              <div className="bk-note" role="note">
                <span className="bk-note-icon" aria-hidden="true"><PictureIcon name="alert-circle" size={20} /></span>
                <div>
                  <p className="bk-note-title">For reference only</p>
                  <p className="bk-note-text">
                    You are selecting your preferred payment method. No payment is collected now. The final amount will be calculated after your laundry is weighed by our staff.
                  </p>
                </div>
              </div>

              <div className="bk-pay-list" role="radiogroup" aria-label="Payment method">
                {visiblePayments.map((p) => {
                  const on = selectedPaymentId === p.id;
                  const available = allowedPaymentIds.has(p.id);
                  const paymentIcon = paymentIcons[p.id];
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-disabled={!available}
                      key={p.id}
                      className={`bk-pay bk-pay--${p.id}${on ? " selected" : ""}${available ? "" : " unavailable"}`}
                      onClick={() => {
                        if (available) {
                          setBookingError("");
                          update("payment", p.id);
                        } else if (p.id === "gcash") {
                          setBookingError("GCash needs the shop's GCash number and account name. Ask the shop owner to add them in Admin → Shop Settings.");
                        }
                      }}
                    >
                      <span className="bk-pay-icon" aria-hidden="true"><PictureIcon name={paymentIcon} size={24} /></span>
                      <span className="bk-pay-body">
                        <span className="bk-pay-title">{p.title.replace(/\.$/, "")}</span>
                        <span className="bk-pay-desc">
                          {p.id === "gcash" && !available
                            ? "Unavailable until the shop adds its GCash number and account name."
                            : p.desc}
                        </span>
                      </span>
                      <span className="bk-radio">{on && <span className="bk-radio-dot" />}</span>
                    </button>
                  );
                })}
              </div>
              {!allowedPaymentIds.has("gcash") && (
                <p className="bk-hint center">
                  GCash is listed but needs the shop's GCash number and account name before it can be used.
                </p>
              )}
              <div className="bk-payment-actions">
                <button type="button" className="bk-next bk-payment-next" disabled={!canNext} onClick={next}>
                  {NEXT_LABEL[step]}
                </button>
              </div>
            </section>
          )}

          {/* ---------------- STEP 5: SUMMARY ---------------- */}
          {step === 4 && (
            <section>
              <h2 className="bk-heading">Review your booking</h2>
              <div className="bk-two">
                <div className="bk-card">
                  <dl className="bk-rows">
                    <Row k="Service" v={service?.name} />
                    <Row k="Rate" v={service ? `${peso(service.price)}/kg` : "—"} />
                    <Row k="Estimated laundry weight" v={`${weightValue} kg`} sub="(Based on your input)" />
                    <Row k="Fulfillment option" v="Drop-off at store" />
                    <Row k="Drop-off date" v={dateObj?.label} />
                    <Row k="Drop-off time" v={form.time} />
                    <Row k="Bags / items" v={form.bags ?? "Not specified"} />
                    <Row k="Add-ons" v={chosenAddons.length ? chosenAddons.map((a) => a.name).join(", ") : "None"} />
                    <Row k="Preferred payment" v={payment?.label ?? "—"} accent />
                    <Row k="Laundry subtotal" v={peso(base)} />
                    <Row k="Add-ons total" v={peso(addonsTotal)} />
                    {selectedPromotion && <Row
                      k={promotionEligible
                        ? `Promotion discount: ${selectedPromotion.title} (${promotionPercent}%)`
                        : `Promotion requirements: ${selectedPromotion.title}`}
                      v={promotionEligible
                        ? `−${peso(discountAmount)}`
                        : !promotionInDateRange
                          ? `Available ${new Date(`${selectedPromotion.startsOn}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}–${new Date(`${selectedPromotion.endsOn}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                          : promotionRequirementMessage || "Offer not available"}
                      accent
                    />}
                    <Row k="Estimated total" v={peso(total)} total />
                  </dl>
                  {orderNotes && <p className="bk-notes-view"><b>Instructions:</b><br />{orderNotes}</p>}
                  <p className="bk-hint center">Final price will be based on the actual weight measured by our staff.</p>
                </div>

                <SurfaceCard className="bk-before">
                  <h3 className="bk-before-title"><PictureIcon name="orders" size={18} /> Before you submit</h3>
                  <ul>
                    <li>Drop off your laundry at LaundryGo on your selected date &amp; time.</li>
                    <li>The final price will be calculated after the owner weighs your laundry.</li>
                    <li>Your booking is pending until the owner approves it.</li>
                  </ul>
                </SurfaceCard>
              </div>
            </section>
          )}

          {step !== 0 && step !== 1 && step !== 3 && (
            <div className="bk-footer">
              <button type="button" className="bk-next" disabled={!canNext || submitting} onClick={next}>
                {submitting ? "Submitting…" : NEXT_LABEL[step]}
              </button>
            </div>
          )}
      </BookingLayout>
    </CustomerLayout>
  );
}

function BookingLayout({ step, customerName, shopLocation, children }) {
  return (
    <div className="bk-app">
      <CustomerPageHeader
        title="Book Laundry"
        subtitle={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}${shopLocation ? ` · ${shopLocation}` : ""}`}
        userName={customerName}
        showBookNow={false}
      />
      <div className="bk-content">
        <SurfaceCard as="nav" className="bk-stepper-card" aria-label="Booking progress">
          <StepProgress step={step} />
        </SurfaceCard>
        <div className={`bk-page-content${step === 0 ? " is-service-step" : step === 1 ? " is-schedule-step" : ""}`}>{children}</div>
      </div>
    </div>
  );
}

function StepProgress({ step }) {
  return (
    <ol className="bk-stepper">
      {STEPS.map((label, index) => {
        const status = index < step ? "done" : index === step ? "current" : "todo";
        return (
          <li key={label} className={`bk-stepper-item ${status}`} aria-current={status === "current" ? "step" : undefined}>
            <span className="bk-stepper-circle">{status === "done" ? <PictureIcon name="check" size={16} /> : index + 1}</span>
            <span className="bk-stepper-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function SurfaceCard({ as: Element = "div", className = "", children, ...props }) {
  return (
    <Element className={`bk-surface ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

const Row = ({ k, v, sub, accent, total }) => (
  <div className={`bk-row${total ? " total" : ""}`}>
    <dt>{k}</dt>
    <dd className={accent ? "accent" : ""}>
      {v ?? "—"}
      {sub && <small>{sub}</small>}
    </dd>
  </div>
);

/* =====================================================================
   CSS  (kept at the bottom of the same file)
   ===================================================================== */
const css = `
.bk-app,
.bk-app *,
.bk-app *::before,
.bk-app *::after { box-sizing: border-box; }
.bk-app button { font-family: inherit; color: inherit; }
.bk-app ol,
.bk-app ul { list-style: none; }
.bk-app button:focus-visible,
.bk-app textarea:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.bk-app { min-height: 0; width: 100%; }

/* Header */
.bk-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 20px 20px 22px;
  border-radius: 0;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.bk-header-inner { width: 100%; max-width: none; margin: 0; }
.bk-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.bk-back {
  width: 38px; height: 38px; border-radius: 50%; border: none;
  background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background 0.2s ease;
}
.bk-back:hover { background: rgba(255, 255, 255, 0.34); }
.bk-avatar {
  width: 38px; height: 38px; border-radius: 50%; border: none;
  background: #fff; color: #1c7d90; font-size: 12px; font-weight: 800; cursor: pointer;
}
.bk-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.bk-sub { font-size: 12px; opacity: 0.92; }

/* Content */
.bk-content { width: 100%; max-width: none; margin: 0; padding: 18px 16px 12px; }

/* Stepper */
.bk-stepper { display: flex; margin-bottom: 20px; }
.bk-stepper-item { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.bk-stepper-item:not(:last-child)::after {
  content: ""; position: absolute; top: 13px;
  left: calc(50% + 18px); right: calc(-50% + 18px);
  height: 2px; background: #d3dde4;
}
.bk-stepper-item.done:not(:last-child)::after { background: #2fb3c8; }
.bk-stepper-circle {
  width: 28px; height: 28px; border-radius: 50%;
  background: #dce5ec; color: #6f7d89;
  font-size: 12px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
}
.bk-stepper-item.current .bk-stepper-circle { background: #2fb3c8; color: #fff; box-shadow: 0 0 0 4px rgba(47, 179, 200, 0.2); }
.bk-stepper-item.done .bk-stepper-circle { background: #2fb3c8; }
.bk-stepper-label { font-size: 10px; font-weight: 600; color: #6f7d89; }
.bk-stepper-item.current .bk-stepper-label { color: #1c8ea4; font-weight: 800; }

.bk-heading { font-size: 18px; font-weight: 800; margin-bottom: 14px; }
.bk-lead { font-size: 13px; color: #5f6e7a; margin: -6px 0 18px; line-height: 1.45; }
.bk-label { font-size: 13px; font-weight: 800; margin: 18px 0 10px; display: block; }
.bk-label.flat { margin: 0 0 12px; }
.bk-hint { font-size: 11.5px; color: #6f7d89; margin-top: 10px; line-height: 1.4; }
.bk-hint.center { text-align: center; }

.bk-card {
  background: #fff; border-radius: 18px; padding: 16px;
  box-shadow: 0 4px 16px rgba(20, 50, 70, 0.08);
}

/* Radio / checkbox bits */
.bk-radio {
  width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0;
  border: 2px solid #cdd8df; background: #fff;
  display: flex; align-items: center; justify-content: center;
}
.bk-radio-dot { width: 10px; height: 10px; border-radius: 50%; background: #2fb3c8; }

/* ---- Step 1: services ---- */
.bk-svc-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
.bk-svc {
  display: flex; align-items: stretch; width: 100%; text-align: left;
  background: #fff; border: 2px solid transparent; border-radius: 16px;
  overflow: hidden; cursor: pointer; padding: 0;
  box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.bk-svc:hover { box-shadow: 0 6px 18px rgba(20, 50, 70, 0.13); }
.bk-svc.selected { border-color: #2fb3c8; background: #f2fbfd; }
.bk-svc-photo {
  width: 34%; max-width: 130px; min-height: 96px; flex-shrink: 0;
  background-size: cover; background-position: center;
  display: flex; align-items: center; justify-content: center;
}
.bk-svc-emoji { font-size: 30px; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25)); }
.bk-svc-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding: 12px 8px 12px 12px; justify-content: center; }
.bk-svc-name { font-size: 14px; font-weight: 800; }
.bk-svc-desc { font-size: 12px; color: #6f7d89; line-height: 1.4; }
.bk-svc-price { font-size: 13px; font-weight: 800; color: #1c8ea4; }
.bk-svc > .bk-radio { align-self: center; margin-right: 14px; }
.bk-svc.selected .bk-radio, .bk-pay.selected .bk-radio { border-color: #2fb3c8; }

.bk-selbox {
  margin-top: 16px; background: #fff; border-radius: 18px; padding: 16px 18px;
  box-shadow: 0 4px 16px rgba(20, 50, 70, 0.08);
}
.bk-selbox-small { font-size: 12px; color: #6f7d89; }
.bk-selbox-title { font-size: 19px; font-weight: 800; margin: 2px 0 4px; }
.bk-selbox-text { font-size: 13px; color: #1c8ea4; }

/* ---- Step 2: schedule ---- */
.bk-dates { display: flex; gap: 8px; overflow-x: auto; padding: 4px 2px 10px; scrollbar-width: thin; }
.bk-date {
  flex: 0 0 auto; width: 54px; padding: 10px 0;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  background: #fff; border: 2px solid transparent; border-radius: 14px;
  box-shadow: 0 2px 8px rgba(20, 50, 70, 0.08); cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}
.bk-date-wd { font-size: 11px; font-weight: 600; color: #6f7d89; }
.bk-date-num { font-size: 17px; font-weight: 800; }
.bk-date.selected { background: #2fb3c8; }
.bk-date.selected .bk-date-wd, .bk-date.selected .bk-date-num { color: #fff; }

.bk-times { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.bk-time {
  padding: 13px 8px; font-size: 13px; font-weight: 700;
  background: #fff; border: 2px solid transparent; border-radius: 14px;
  box-shadow: 0 2px 8px rgba(20, 50, 70, 0.08); cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}
.bk-time.selected { background: #2fb3c8; color: #fff; }

/* ---- Step 3: details ---- */
.bk-two { display: grid; grid-template-columns: 1fr; gap: 14px; align-items: start; }
.bk-stack { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.bk-counter { display: flex; align-items: center; justify-content: center; gap: 22px; }
.bk-counter button {
  width: 42px; height: 42px; border-radius: 50%; border: none;
  background: #d9f2f6; color: #1c7d90; font-size: 22px; font-weight: 700; cursor: pointer;
  transition: background 0.2s ease;
}
.bk-counter button:hover:not(:disabled) { background: #c4ebf1; }
.bk-counter button:disabled { opacity: 0.4; cursor: not-allowed; }
.bk-counter output { min-width: 54px; text-align: center; font-size: 28px; font-weight: 800; }

.bk-textarea {
  width: 100%; resize: vertical; font: inherit; font-size: 13px;
  border: 1.5px solid #dbe4ea; border-radius: 12px; padding: 12px; background: #f8fbfc; color: #1c2b36;
}
.bk-textarea::placeholder { color: #8a97a3; }

.bk-addons { display: flex; flex-direction: column; gap: 8px; }
.bk-addon {
  display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
  background: #f8fbfc; border: 1.5px solid #e1e9ee; border-radius: 12px; padding: 12px; cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}
.bk-addon.selected { border-color: #2fb3c8; background: #eefafc; }
.bk-check {
  width: 20px; height: 20px; border-radius: 6px; border: 2px solid #cdd8df; background: #fff; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.bk-addon.selected .bk-check { background: #2fb3c8; border-color: #2fb3c8; }
.bk-addon-name { flex: 1; font-size: 13px; font-weight: 700; }
.bk-addon-price { font-size: 12px; font-weight: 800; color: #1c8ea4; white-space: nowrap; }

.bk-totals .bk-line { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; padding: 7px 0; color: #5f6e7a; }
.bk-totals .bk-line b { color: #1c2b36; }
.bk-totals .bk-line.total { border-top: 1px solid #eef2f5; margin-top: 4px; padding-top: 12px; font-size: 15px; font-weight: 800; color: #1c2b36; }
.bk-totals .bk-line.total b { color: #1c8ea4; font-size: 20px; }
.bk-quote { font-size: 11.5px; font-style: italic; text-align: center; color: #6f7d89; margin-top: 8px; line-height: 1.4; }

/* ---- Step 4: payment ---- */
.bk-note {
  display: flex; gap: 12px; align-items: flex-start;
  background: #fff8e1; border: 1px solid #fbe39a; border-radius: 16px; padding: 14px; margin-bottom: 16px;
}
.bk-note-icon { font-size: 22px; line-height: 1; }
.bk-note-title { font-size: 13px; font-weight: 800; color: #8a5a00; margin-bottom: 3px; }
.bk-note-text { font-size: 12px; line-height: 1.5; color: #7a6320; }

.bk-pay-list { display: flex; flex-direction: column; gap: 12px; }
.bk-pay {
  display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
  background: #fff; border: 2px solid transparent; border-radius: 16px; padding: 14px; cursor: pointer;
  box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.bk-pay.selected { border-color: #2fb3c8; background: #f2fbfd; }
.bk-pay-icon { font-size: 28px; flex-shrink: 0; }
.bk-pay-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.bk-pay-title { font-size: 14px; font-weight: 800; }
.bk-pay-desc { font-size: 12px; line-height: 1.45; color: #6f7d89; }

/* ---- Step 5: summary ---- */
.bk-rows .bk-row {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 14px;
  padding: 11px 0; border-bottom: 1px solid #eef2f5;
}
.bk-row dt { font-size: 13px; color: #6f7d89; }
.bk-row dd { font-size: 13px; font-weight: 800; text-align: right; }
.bk-row dd small { display: block; font-size: 10.5px; font-weight: 500; color: #8a97a3; margin-top: 2px; }
.bk-row dd.accent { color: #1c8ea4; }
.bk-row.total { border-bottom: none; }
.bk-row.total dt { font-weight: 800; color: #1c2b36; font-size: 15px; }
.bk-row.total dd { font-size: 20px; color: #1c8ea4; }
.bk-notes-view { font-size: 12px; color: #5f6e7a; margin-top: 8px; line-height: 1.4; }

.bk-before { background: #eef8fb; border: 1px solid #cfe9f0; border-radius: 18px; padding: 16px; }
.bk-before-title { font-size: 14px; font-weight: 800; margin-bottom: 10px; }
.bk-before li { position: relative; padding-left: 16px; font-size: 12.5px; line-height: 1.5; color: #4b6270; margin-bottom: 6px; }
.bk-before li::before { content: "•"; position: absolute; left: 3px; color: #2fb3c8; font-weight: 800; }

/* Footer / main button */
.bk-footer { margin-top: 22px; display: flex; justify-content: center; }
.bk-next {
  width: 100%; max-width: 460px; height: 50px;
  border: none; border-radius: 25px;
  background: linear-gradient(160deg, #3bb9cc, #2a9fb5);
  color: #fff; font-size: 13px; font-weight: 800; letter-spacing: 0.7px; cursor: pointer;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.35);
  transition: transform 0.1s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}
.bk-next:hover:not(:disabled) { box-shadow: 0 8px 20px rgba(42, 159, 181, 0.45); }
.bk-next:active:not(:disabled) { transform: scale(0.98); }
.bk-next:disabled { background: #b9c7cf; box-shadow: none; cursor: not-allowed; }

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .bk-header-inner, .bk-content { max-width: none; }
  .bk-header { padding: 32px 48px 32px; border-radius: 0; }
  .bk-title { font-size: 32px; }
  .bk-content { padding: 32px 48px 64px; }

  /* Inputs on the left, price summary / checklist on the right */
  .bk-two { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 22px; }
  .bk-totals { position: sticky; top: 20px; }

  .bk-times { grid-template-columns: repeat(5, 1fr); }
  .bk-dates { flex-wrap: wrap; overflow: visible; }
  .bk-date { width: 76px; }
  .bk-pay-list { display: grid; grid-template-columns: repeat(3, 1fr); align-items: stretch; }
  .bk-pay { flex-direction: column; align-items: flex-start; }
  .bk-pay > .bk-radio { align-self: flex-end; order: -1; }
  .bk-next { height: 54px; font-size: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .bk-app,
  .bk-app * { transition: none !important; scroll-behavior: auto !important; }
}

/* Booking page refresh */
.bk-app {
  min-height: 0;
  width: 100%;
  background: var(--customer-page-background);
  background-attachment: fixed;
  color: #0f2a33;
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
}
.bk-header {
  position: sticky;
  top: 0;
  z-index: 10;
  width: 100%;
  height: 72px;
  padding: 0;
  border-radius: 0;
  background: linear-gradient(110deg, #117983 0%, #16828c 100%);
  box-shadow: 0 3px 12px rgba(15, 73, 82, 0.13);
}
.bk-header-inner {
  width: 100%;
  max-width: none;
  height: 100%;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.bk-header-left {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 16px;
}
.bk-back, .bk-avatar {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
}
.bk-back {
  color: #fff;
  background: rgba(255,255,255,.18);
}
.bk-back:hover { background: rgba(255,255,255,.28); }
.bk-avatar {
  flex: 0 0 36px;
  color: #147d89;
  background: #fff;
}
.bk-header-copy { min-width: 0; text-align: left; }
.bk-title {
  margin: 0 0 2px;
  color: #fff;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: normal;
  line-height: 1.2;
}
.bk-sub { color: rgba(255,255,255,.88); font-size: 13px; line-height: 1.25; }
.bk-content {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 24px 24px 12px;
}
.bk-stepper-card {
  width: 100%;
  margin-bottom: 24px;
  padding: 24px;
  border: 1px solid #e3eff0;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(15,42,51,.04);
}
.bk-stepper { width: 100%; margin: 0; }
.bk-stepper-item { gap: 8px; }
.bk-stepper-item:not(:last-child)::after {
  top: 13px;
  height: 2px;
  background: #dce8ea;
}
.bk-stepper-item.done:not(:last-child)::after { background: #188d98; }
.bk-stepper-circle {
  width: 28px;
  height: 28px;
  background: #e7eff0;
  color: #607880;
  font-size: 12px;
  font-weight: 600;
}
.bk-stepper-item.current .bk-stepper-circle {
  background: #117983;
  color: #fff;
  box-shadow: 0 0 0 4px rgba(22,141,152,.16);
}
.bk-stepper-item.done .bk-stepper-circle { background: #117983; color: #fff; }
.bk-stepper-label { color: #607880; font-size: 13px; font-weight: 500; }
.bk-stepper-item.current .bk-stepper-label { color: #116f79; font-weight: 600; }
.bk-service-layout {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 24px;
  align-items: start;
}
.bk-service-section { min-width: 0; }
.bk-heading {
  margin: 0 0 16px;
  color: #0f2a33;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}
.bk-svc-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: auto;
  max-width: none;
  margin-left: 32px;
  box-sizing: border-box;
}
.bk-svc {
  width: 100%;
  max-width: none;
  box-sizing: border-box;
  min-height: 100px;
  align-items: center;
  gap: 14px;
  padding: 16px;
  overflow: visible;
  border: 1px solid #d5eef1;
  border-radius: 12px;
  background: #fff;
  box-shadow: none;
  transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
}
.bk-svc:hover {
  border-color: #9dcfd4;
  box-shadow: 0 5px 16px rgba(15,73,82,.08);
}
.bk-svc.selected {
  border: 2px solid #168d98;
  background: #f0f9fa;
}
.bk-svc:focus-visible {
  outline: 3px solid rgba(22,141,152,.38);
  outline-offset: 3px;
}
.bk-svc-icon {
  position: relative;
  display: flex;
  flex: 0 0 68px;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 68px;
  overflow: hidden;
  border-radius: 9px !important;
  background: #fff;
}
.bk-svc-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  min-height: 0;
  object-fit: cover;
}
.bk-summary-icon { position: relative; overflow: hidden; }
.bk-svc-body {
  flex: 1;
  min-width: 0;
  gap: 5px;
  padding: 0;
}
.bk-svc-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.bk-svc-name { color: #0f2a33; font-size: 16px; font-weight: 600; line-height: 1.3; }
.bk-popular {
  padding: 3px 8px;
  border-radius: 999px;
  color: #116f79;
  background: #dff3f4;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.bk-svc-desc { color: #3b5560; font-size: 14px; line-height: 1.4; }
.bk-svc-meta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 2px; }
.bk-svc-meta > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #627b84;
  font-size: 12px;
  font-weight: 500;
}
.bk-svc-choice {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 0 0 auto;
}
.bk-svc-price { color: #147f89; font-size: 16px; font-weight: 600; white-space: nowrap; }
.bk-svc-price small { font-size: 12px; font-weight: 500; }
.bk-radio {
  width: 22px;
  height: 22px;
  border-color: #718890;
  color: #fff;
}
.bk-svc.selected .bk-radio { border-color: #168d98; background: #168d98; }
.bk-summary {
  position: sticky;
  top: 96px;
  width: 380px;
  padding: 20px;
  border: 1px solid #d5eef1;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(15,42,51,.06);
}
.bk-summary-heading {
  margin: 0 0 18px;
  color: #0f2a33;
  font-size: 18px;
  font-weight: 600;
}
.bk-summary-empty, .bk-summary-service { display: flex; align-items: center; gap: 12px; }
.bk-summary-empty { min-height: 66px; }
.bk-summary-icon {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  color: #147f89;
  background: #e5f5f6;
}
.bk-summary-name { color: #0f2a33; font-size: 15px; font-weight: 600; line-height: 1.35; }
.bk-summary-price { margin-top: 3px; color: #147f89; font-size: 14px; font-weight: 600; }
.bk-summary-note { margin-top: 4px; color: #5e7780; font-size: 13px; line-height: 1.45; }
.bk-summary-list { margin: 18px 0 0; padding: 14px 0 0; border-top: 1px solid #e3eff0; }
.bk-summary-list > div { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; }
.bk-summary-list dt { color: #627b84; font-size: 13px; }
.bk-summary-list dd { color: #0f2a33; font-size: 13px; font-weight: 600; text-align: right; }
.bk-summary-details > .bk-summary-note { margin-top: 13px; }
.bk-summary-next {
  width: 100%;
  max-width: none;
  height: 48px;
  margin-top: 20px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border-radius: 10px;
  color: #fff;
  background: #117983;
  box-shadow: none;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: normal;
}
.bk-summary-next:hover:not(:disabled) { background: #0f6f78; box-shadow: 0 4px 12px rgba(22,141,152,.2); }
.bk-summary-next:disabled { color: #fff; background: #a9d8dc; cursor: not-allowed; }
.bk-summary-next-mobile { display: none; }
.bk-footer { margin-top: 24px; }
.bk-footer .bk-next {
  max-width: 360px;
  height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 10px;
  background: #117983;
  letter-spacing: normal;
  font-size: 14px;
  font-weight: 600;
  box-shadow: none;
}
.bk-note { background: #e5f5f6; border-color: #c7e9ec; }
.bk-note-icon { display: inline-flex; color: #147f89; }
.bk-note-title, .bk-note-text { color: #285762; }
.bk-pay-icon { display: inline-flex; color: #147f89; }
.bk-before-title { display: flex; align-items: center; gap: 8px; color: #0f2a33; }

@media (max-width: 900px) {
  .bk-header { height: 64px; }
  .bk-header-inner { padding: 0 16px; }
  .bk-content { padding: 16px 16px 32px; }
  .bk-stepper-card { margin-bottom: 20px; padding: 16px; }
  .bk-stepper-item { gap: 4px; }
  .bk-stepper-label { display: none; }
  .bk-stepper-item.current .bk-stepper-label { display: block; font-size: 12px; }
  .bk-stepper-item:not(:last-child)::after { left: calc(50% + 17px); right: calc(-50% + 17px); }
  .bk-service-layout { grid-template-columns: minmax(0, 1fr); }
  .bk-heading { font-size: 20px; }
  .bk-svc { min-height: 0; gap: 11px; padding: 13px 12px; }
  .bk-svc-icon { width: 42px; height: 42px; flex-basis: 42px; }
  .bk-svc-body { gap: 4px; }
  .bk-svc-name { font-size: 15px; }
  .bk-svc-desc { font-size: 13px; }
  .bk-svc-choice { flex-direction: column-reverse; gap: 7px; }
  .bk-svc-price { font-size: 14px; }
  .bk-svc-price small { font-size: 11px; }
  .bk-summary {
    position: fixed;
    z-index: 9;
    left: 12px;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    width: auto;
    padding: 12px;
    border-radius: 14px;
    box-shadow: 0 8px 28px rgba(15,42,51,.16);
  }
  .bk-summary-heading, .bk-summary-list, .bk-summary-details > .bk-summary-note { display: none; }
  .bk-summary-empty, .bk-summary-service { min-height: 0; max-width: calc(100% - 130px); gap: 9px; }
  .bk-summary-icon { display: none; }
  .bk-summary-name { font-size: 14px; }
  .bk-summary-price, .bk-summary-empty .bk-summary-note { font-size: 12px; }
  .bk-summary-next {
    position: absolute;
    top: 10px;
    right: 10px;
    width: auto;
    min-width: 118px;
    height: 42px;
    margin: 0;
    padding: 0 12px;
  }
  .bk-summary-next-desktop { display: none; }
  .bk-summary-next-mobile { display: inline; }
  .bk-footer { margin-top: 20px; }
  .bk-app:has(.bk-summary) .bk-content { padding-bottom: 112px; }
  .bk-two { grid-template-columns: 1fr; }
}

@media (max-width: 390px) {
  .bk-svc { gap: 8px; padding: 11px 9px; }
  .bk-svc-icon { width: 38px; height: 38px; flex-basis: 38px; }
  .bk-svc-meta { gap: 8px; }
  .bk-summary-next { min-width: 104px; }
}

/* Monthly drop-off calendar */
.bk-schedule-layout {
  display: grid;
  grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
  align-items: start;
  gap: 24px;
}
.bk-calendar-card {
  width: 100%;
  max-width: 420px;
  padding: 20px;
  border: 1px solid #d5eef1;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(15,42,51,.06);
}
.bk-calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.bk-calendar-header h3 {
  color: #0f2a33;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
}
.bk-calendar-nav { display: flex; gap: 8px; }
.bk-calendar-nav button {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #d5eef1;
  border-radius: 50%;
  color: #147f89;
  background: #fff;
  cursor: pointer;
}
.bk-calendar-nav button:hover:not(:disabled) { background: #e5f5f6; }
.bk-calendar-nav button:disabled { color: #9aadb2; cursor: not-allowed; }
.bk-calendar-nav button:focus-visible,
.bk-calendar-day:focus-visible {
  outline: 3px solid rgba(20,127,137,.42);
  outline-offset: 2px;
}
.bk-calendar-grid { display: flex; flex-direction: column; gap: 4px; }
.bk-calendar-weekdays, .bk-calendar-week {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  justify-items: center;
  align-items: center;
}
.bk-calendar-weekdays { margin-bottom: 4px; }
.bk-calendar-weekdays > span {
  color: #5e7780;
  font-size: 13px;
  font-weight: 500;
  text-align: center;
}
.bk-calendar-cell, .bk-calendar-empty {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bk-calendar-day {
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  color: #0f2a33;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background .16s ease, color .16s ease, box-shadow .16s ease;
}
.bk-calendar-day:hover:not([aria-disabled="true"]):not(.selected) { background: #e5f5f6; }
.bk-calendar-day.today { box-shadow: inset 0 0 0 1px #147f89; }
.bk-calendar-day.selected {
  color: #fff;
  background: #117983;
  box-shadow: 0 3px 8px rgba(17,121,131,.24);
  font-weight: 600;
}
.bk-calendar-day.unavailable {
  color: #738990;
  background: transparent;
  cursor: not-allowed;
}
.bk-calendar-day.unavailable:hover { background: transparent; }
.bk-calendar-selection {
  min-height: 20px;
  margin-top: 16px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  color: #5e7780;
  font-size: 13px;
  line-height: 1.45;
}
.bk-calendar-selection svg { flex: 0 0 auto; color: #147f89; }
.bk-time-panel { min-width: 0; }
.bk-time-panel .bk-label {
  margin: 0 0 12px;
  color: #0f2a33;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.bk-time-panel .bk-times { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.bk-time-panel .bk-time {
  min-height: 46px;
  padding: 10px;
  border: 1px solid #d5eef1;
  border-radius: 10px;
  color: #0f2a33;
  background: #fff;
  box-shadow: none;
  font-size: 14px;
  font-weight: 500;
}
.bk-time-panel .bk-time.selected { border-color: #117983; color: #fff; background: #117983; }
.bk-time-panel .bk-time:disabled {
  border-color: #e3eff0;
  color: #627b84;
  background: #edf5f6;
  cursor: not-allowed;
  box-shadow: none;
}
.bk-time-panel .bk-time:focus-visible { outline: 3px solid rgba(20,127,137,.42); outline-offset: 2px; }

@media (max-width: 900px) {
  .bk-schedule-layout { grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .bk-calendar-card {
    width: calc(100% + 16px);
    max-width: none;
    margin: 0 -8px;
    padding: 16px 12px;
  }
  .bk-calendar-cell, .bk-calendar-empty { width: 100%; height: auto; aspect-ratio: 1; }
  .bk-calendar-day { width: 100%; height: 100%; min-width: 40px; min-height: 40px; }
  .bk-calendar-selection { margin-top: 12px; }
  .bk-time-panel .bk-times { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.bk-flow-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 24px;
  align-items: start;
  width: 100%;
}
.bk-flow-main { width: 100%; min-width: 0; }
.bk-service-section { width: 100%; }
.bk-summary {
  position: sticky;
  top: 96px;
  width: 100%;
  min-width: 0;
  padding: 20px;
  border-radius: 12px;
}
.bk-summary-content { min-width: 0; }
.bk-summary-service { min-width: 0; }
.bk-summary-service > div { min-width: 0; }
.bk-summary-name { overflow-wrap: anywhere; }
.bk-summary-list { margin-top: 16px; }
.bk-summary-list > div {
  display: grid;
  grid-template-columns: minmax(92px, .75fr) minmax(0, 1fr);
  align-items: start;
  gap: 10px;
}
.bk-summary-list dd { overflow-wrap: anywhere; }
.bk-summary-list .is-empty,
.bk-summary-price.is-empty,
.bk-summary-name.is-empty { color: #607982; font-weight: 400; }
.bk-summary-costs { margin-top: 16px; padding-top: 12px; border-top: 1px solid #e3eff0; }
.bk-summary-costs > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  color: #3b5560;
  font-size: 13px;
}
.bk-summary-costs strong { color: #0f2a33; font-weight: 600; }
.bk-summary-costs .bk-summary-estimate {
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px solid #e3eff0;
  color: #0f2a33;
  font-size: 15px;
  font-weight: 600;
}
.bk-summary-costs .bk-summary-estimate strong { color: #117983; font-size: 20px; }
.bk-summary-note { color: #607982; }
.bk-summary-next {
  width: 100%;
  max-width: none;
  height: 48px;
  margin-top: 18px;
  border: 0;
  border-radius: 10px;
  color: #fff;
  background: #117983;
  box-shadow: none;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: normal;
}
.bk-summary-next:hover:not(:disabled) { background: #0f6f78; box-shadow: 0 4px 12px rgba(22,141,152,.2); }
.bk-summary-next:disabled { color: #fff; background: #a9d8dc; cursor: not-allowed; }
.bk-summary-back {
  width: 100%;
  margin-top: 10px;
  padding: 8px;
  border: 0;
  color: #117983;
  background: transparent;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.bk-summary-back:hover { text-decoration: underline; }
.bk-summary-mobile-total { display: none; }

.bk-schedule-layout {
  grid-template-columns: minmax(360px, 400px) minmax(0, 1fr);
  gap: 24px;
  width: 100%;
}
.bk-calendar-card {
  width: 100%;
  min-width: 360px;
  max-width: 400px;
  margin: 0;
}
.bk-time-panel { min-width: 0; }
.bk-time-panel .bk-label { margin: 0 0 12px; }
.bk-time-panel .bk-times {
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
}
.bk-time-panel .bk-time {
  min-width: 0;
  height: 48px;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid #d5eef1;
  border-radius: 10px;
  color: #0f2a33;
  background: #fff;
  text-align: left;
}
.bk-time-panel .bk-time svg { flex: 0 0 auto; color: #117983; }
.bk-time-panel .bk-time-value { font-size: 14px; font-weight: 600; white-space: nowrap; }
.bk-time-panel .bk-time-period { margin-left: auto; color: #607982; font-size: 12px; white-space: nowrap; }
.bk-time-panel .bk-time.selected { border-color: #117983; color: #fff; background: #117983; }
.bk-time-panel .bk-time.selected svg,
.bk-time-panel .bk-time.selected .bk-time-period { color: #fff; }
.bk-calendar-selection { color: #607982; }

.bk-details-stack { display: flex; flex-direction: column; gap: 16px; width: 100%; }
.bk-details-stack .bk-card,
.bk-review-card,
.bk-before {
  width: 100%;
  padding: 20px;
  border: 1px solid #d5eef1;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(15,42,51,.06);
}
.bk-card-heading {
  display: block;
  margin: 0 0 4px;
  color: #0f2a33;
  font-size: 16px;
  font-weight: 600;
}
.bk-card-helper { margin-bottom: 16px; color: #607982; font-size: 13px; line-height: 1.45; }
.bk-counter-row { display: flex; align-items: center; gap: 12px; }
.bk-counter { justify-content: flex-start; gap: 14px; }
.bk-counter button { width: 36px; height: 36px; font-size: 20px; }
.bk-counter output { min-width: 48px; color: #0f2a33; font-size: 24px; }
.bk-counter-unit { color: #3b5560; font-size: 14px; }
.bk-textarea-wrap { position: relative; }
.bk-textarea { min-height: 96px; padding-bottom: 30px; border-color: #d5eef1; }
.bk-character-count {
  position: absolute;
  right: 12px;
  bottom: 10px;
  color: #607982;
  font-size: 12px;
}
.bk-addons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.bk-addon {
  min-width: 0;
  min-height: 82px;
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 22px;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #d5eef1;
  border-radius: 12px;
  background: #fff;
}
.bk-addon.selected { border: 2px solid #168d98; background: #f0f9fa; }
.bk-addon-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: #117983;
  background: #e5f5f6;
}
.bk-addon-body { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.bk-addon-name { color: #0f2a33; font-size: 14px; font-weight: 600; }
.bk-addon-price { color: #607982; font-size: 12px; }
.bk-addon .bk-check {
  width: 22px;
  height: 22px;
  border-color: #8da3aa;
}
.bk-addon.selected .bk-check { border-color: #117983; background: #117983; }

.bk-note {
  width: 100%;
  max-width: 100%;
  min-height: 0;
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid #117983;
  border-radius: 10px;
  background: #e5f5f6;
}
.bk-note-title { margin-bottom: 2px; color: #0f2a33; font-size: 14px; font-weight: 600; }
.bk-note-text { color: #3b5560; font-size: 13px; line-height: 1.4; }
.bk-pay-list { display: flex; flex-direction: column; gap: 12px; }
.bk-pay {
  width: 100%;
  height: 72px;
  min-height: 72px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border: 1px solid #d5eef1;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(15,42,51,.04);
}
.bk-pay.selected { border: 2px solid #168d98; background: #f0f9fa; }
.bk-pay-icon {
  width: 40px;
  height: 40px;
  display: inline-flex;
  flex: 0 0 40px;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: #fff;
  background: #117983;
}
.bk-pay-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.bk-pay-title { color: #0f2a33; font-size: 16px; font-weight: 600; }
.bk-pay-desc {
  overflow: hidden;
  color: #607982;
  font-size: 13px;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bk-pay > .bk-radio { flex: 0 0 22px; align-self: center; order: initial; border-color: #718890; }
.bk-pay.selected > .bk-radio { border-color: #117983; background: #117983; }

.bk-review-card { display: flex; flex-direction: column; gap: 16px; }
.bk-review-group { width: 100%; }
.bk-review-group h3 {
  margin-bottom: 8px;
  color: #0f2a33;
  font-size: 15px;
  font-weight: 600;
}
.bk-review-group dl { width: 100%; max-width: 560px; }
.bk-review-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  padding: 6px 0;
  border-bottom: 1px solid #eef2f5;
}
.bk-review-row dt { color: #607982; font-size: 13px; }
.bk-review-row dd { color: #0f2a33; font-size: 13px; font-weight: 600; text-align: right; overflow-wrap: anywhere; }
.bk-review-row dd.is-empty { color: #607982; font-weight: 400; }
.bk-notes-view { margin-top: 4px; color: #3b5560; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
.bk-before { margin-top: 16px; padding: 16px 20px; background: #f5fbfb; }
.bk-before-title { margin-bottom: 10px; color: #0f2a33; font-size: 15px; font-weight: 600; }
.bk-before ul { display: flex; flex-direction: column; gap: 8px; }
.bk-before li { display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 0; color: #3b5560; font-size: 13px; line-height: 1.45; }
.bk-before li::before { content: none; }
.bk-before li svg { flex: 0 0 16px; margin-top: 1px; color: #117983; }

@media (max-width: 900px) {
  .bk-flow-grid { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .bk-content { padding-bottom: 112px; }
  .bk-summary {
    position: fixed;
    z-index: 20;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    left: 12px;
    width: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px;
    border-radius: 12px;
    box-shadow: 0 8px 28px rgba(15,42,51,.16);
  }
  .bk-summary-heading,
  .bk-summary-content,
  .bk-summary-back { display: none; }
  .bk-summary-mobile-total { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .bk-summary-mobile-total span { color: #607982; font-size: 12px; }
  .bk-summary-mobile-total strong { color: #0f2a33; font-size: 18px; }
  .bk-summary-next { width: auto; min-width: 150px; height: 44px; margin: 0; padding: 0 14px; }
  .bk-schedule-layout { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .bk-calendar-card { width: 100%; min-width: 0; max-width: 400px; margin: 0; }
}
@media (max-width: 520px) {
  .bk-addons { grid-template-columns: minmax(0, 1fr); }
  .bk-summary-next { min-width: 132px; font-size: 13px; }
  .bk-pay { gap: 10px; padding: 10px 12px; }
  .bk-pay-icon { width: 36px; height: 36px; flex-basis: 36px; }
}

.bk-page-content:not(.is-service-step) {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
}
.bk-page-content:not(.is-service-step) .bk-heading { font-size: 18px; }
.bk-page-content:not(.is-service-step) .bk-two,
.bk-page-content:not(.is-service-step) .bk-stack { gap: 12px; }
.bk-page-content:not(.is-service-step) .bk-card,
.bk-page-content:not(.is-service-step) .bk-before {
  min-height: 0;
  padding: 14px 16px;
  border-radius: 10px;
}
.bk-page-content:not(.is-service-step) .bk-label { font-size: 15px; }
.bk-page-content:not(.is-service-step) .bk-hint,
.bk-page-content:not(.is-service-step) .bk-lead { font-size: 13px; }

.bk-schedule-layout { grid-template-columns: 340px minmax(0, 1fr); gap: 12px; }
.bk-calendar-card {
  width: 340px;
  min-width: 0;
  max-width: 340px;
  padding: 14px;
}
.bk-calendar-nav button { width: 40px; height: 40px; }
.bk-calendar-cell,
.bk-calendar-empty,
.bk-calendar-day {
  width: 38px;
  height: 38px;
  min-width: 38px;
  min-height: 38px;
}
.bk-calendar-selection { font-size: 13px; }
.bk-time-panel .bk-times {
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
}
.bk-time-panel .bk-time {
  height: 40px;
  min-height: 0;
  padding: 0 12px;
  border-radius: 10px;
  font-size: 14px;
}

.bk-counter { gap: 12px; }
.bk-counter button { width: 32px; height: 32px; font-size: 18px; }
.bk-counter output { min-width: 42px; font-size: 20px; }
.bk-addons { display: flex; flex-direction: column; gap: 8px; }
.bk-addon {
  height: 44px;
  min-height: 0;
  display: flex;
  gap: 12px;
  padding: 8px 10px;
  border: 1.5px solid #e1e9ee;
  border-radius: 10px;
  background: #f8fbfc;
}
.bk-addon.selected { border-color: #2fb3c8; background: #eefafc; }
.bk-addon-name { flex: 1; min-width: 0; font-size: 14px; }
.bk-addon-price { color: #1c8ea4; font-size: 13px; }
.bk-addon .bk-check { width: 20px; height: 20px; border-color: #cdd8df; background: #fff; }
.bk-addon.selected .bk-check { border-color: #2fb3c8; background: #2fb3c8; }
.bk-textarea { min-height: 72px; }
.bk-totals .bk-line { padding: 4px 0; }
.bk-totals .bk-line.total { padding-top: 8px; }

.bk-note { padding: 10px 14px; border-color: #c7e9ec; background: #e5f5f6; }
.bk-note-title,
.bk-note-text { font-size: 13px; }
.bk-note-title,
.bk-note-text { color: #285762; }
.bk-pay-list { gap: 12px; }
.bk-pay {
  height: auto;
  min-height: 0;
  flex-direction: row;
  align-items: center;
  padding: 14px;
  border: 2px solid transparent;
  border-radius: 10px;
  color: #1c2b36;
  background: #fff;
  box-shadow: 0 4px 14px rgba(20,50,70,.08);
}
.bk-pay.selected { border-color: #168d98; background: #f2fbfd; }
.bk-pay-icon {
  width: auto;
  height: auto;
  flex-basis: auto;
  color: #147f89;
  background: transparent;
}
.bk-pay-icon svg { width: 20px; height: 20px; }
.bk-pay-body { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.bk-pay-title { font-size: 15px; }
.bk-pay-desc { color: #6f7d89; font-size: 13px; }
.bk-pay > .bk-radio { align-self: center; order: initial; }

.bk-rows .bk-row { min-height: 40px; padding: 8px 0; }
.bk-row dt,
.bk-row dd { font-size: 14px; }
.bk-before {
  border: 1px solid #cfe9f0;
  border-radius: 10px;
  background: #eef8fb;
  box-shadow: none;
}
.bk-before-title { margin-bottom: 8px; font-size: 15px; }
.bk-before li {
  position: relative;
  display: block;
  margin: 0 0 6px;
  padding-left: 16px;
  color: #4b6270;
  font-size: 14px;
  line-height: 1.4;
}
.bk-before li::before {
  content: "•";
  position: absolute;
  left: 3px;
  color: #2fb3c8;
  font-weight: 800;
}
.bk-before li svg { display: none; }
.bk-footer .bk-next {
  width: auto;
  min-width: 200px;
  max-width: none;
  height: 44px;
  font-size: 15px;
}

.bk-summary {
  position: sticky;
  top: 96px;
  width: 380px;
  padding: 20px;
  border: 1px solid #d5eef1;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(15,42,51,.06);
}
.bk-summary-list > div { display: flex; justify-content: space-between; gap: 12px; }
.bk-summary-note { color: #5e7780; }
.bk-summary-next {
  width: 100%;
  max-width: none;
  height: 48px;
  margin-top: 20px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 0;
  border-radius: 10px;
  color: #fff;
  background: #117983;
  box-shadow: none;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: normal;
}
.bk-summary-next:hover:not(:disabled) { background: #0f6f78; box-shadow: 0 4px 12px rgba(22,141,152,.2); }
.bk-summary-next:disabled { color: #fff; background: #a9d8dc; cursor: not-allowed; }

@media (max-width: 900px) {
  .bk-schedule-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .bk-calendar-card { width: 340px; max-width: 100%; margin: 0; }
  .bk-calendar-cell,
  .bk-calendar-empty,
  .bk-calendar-day { width: 38px; height: 38px; }
  .bk-content { padding-bottom: 32px; }
  .bk-summary {
    position: fixed;
    z-index: 9;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    left: 12px;
    width: auto;
    padding: 12px;
    border-radius: 14px;
    box-shadow: 0 8px 28px rgba(15,42,51,.16);
  }
  .bk-summary-heading,
  .bk-summary-list,
  .bk-summary-details > .bk-summary-note { display: none; }
  .bk-summary-empty,
  .bk-summary-service { min-height: 0; max-width: calc(100% - 130px); gap: 9px; }
  .bk-summary-icon { display: none; }
  .bk-summary-name { font-size: 14px; }
  .bk-summary-price,
  .bk-summary-empty .bk-summary-note { font-size: 12px; }
  .bk-summary-next {
    position: absolute;
    top: 10px;
    right: 10px;
    width: auto;
    min-width: 118px;
    height: 42px;
    margin: 0;
    padding: 0 12px;
  }
  .bk-summary-next-desktop { display: none; }
  .bk-summary-next-mobile { display: inline; }
}
@media (min-width: 1024px) {
  .bk-pay-list { display: grid; grid-template-columns: repeat(3, 1fr); align-items: stretch; }
}

.bk-page-content.is-schedule-step { max-width: none; }
.bk-schedule-content {
  width: 100%;
  padding-left: calc(10% - 1px);
  box-sizing: border-box;
}
.bk-schedule-layout {
  display: flex;
  align-items: flex-start;
  gap: 32px;
  width: 100%;
  margin: 0;
}
.bk-schedule-layout .bk-calendar-card {
  flex: 0 0 460px;
  width: 460px;
  min-width: 460px;
  max-width: 460px;
  padding: 24px;
}
.bk-schedule-layout .bk-time-panel {
  flex: 1;
  min-width: 0;
  max-width: 560px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.bk-calendar-header h3 { font-size: 18px; }
.bk-calendar-grid { gap: 6px; }
.bk-calendar-weekdays > span { font-size: 14px; }
.bk-calendar-cell,
.bk-calendar-empty { width: 52px; height: 52px; }
.bk-calendar-day {
  width: 48px;
  height: 48px;
  min-width: 48px;
  min-height: 48px;
  font-size: 16px;
}
.bk-calendar-selection { font-size: 14px; }
.bk-schedule-layout .bk-time-panel .bk-label { margin: 0 0 12px; }
.bk-schedule-layout .bk-time-panel .bk-times {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.bk-schedule-layout .bk-time-panel .bk-time {
  width: 100%;
  height: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 10px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
}
.bk-schedule-layout .bk-time-panel .bk-time svg { width: 15px; height: 15px; flex: 0 0 15px; }
.bk-schedule-actions {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 10px;
}
.bk-schedule-next {
  width: auto;
  min-width: 160px;
  max-width: 220px;
  height: 44px;
  margin-top: 0;
  padding: 0 24px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
}
.bk-schedule-next:disabled { color: #fff; background: #a9d8dc; box-shadow: none; }
@media (max-width: 767px) {
  .bk-schedule-layout { flex-direction: column; gap: 16px; }
  .bk-schedule-content { padding-left: 0; }
  .bk-schedule-layout .bk-calendar-card {
    flex: 0 0 auto;
    width: 100%;
    min-width: 0;
    max-width: none;
    padding: 12px 0;
  }
  .bk-schedule-layout .bk-calendar-header,
  .bk-schedule-layout .bk-calendar-selection { padding-right: 16px; padding-left: 16px; }
  .bk-schedule-layout .bk-calendar-cell,
  .bk-schedule-layout .bk-calendar-empty { width: 100%; height: auto; aspect-ratio: 1; }
  .bk-schedule-layout .bk-calendar-day { width: 40px; height: 40px; min-width: 40px; min-height: 40px; }
  .bk-schedule-layout .bk-time-panel { flex: 0 0 auto; width: 100%; max-width: none; }
  .bk-schedule-layout .bk-time-panel .bk-times { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.bk-payment-page {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 0 24px;
  box-sizing: border-box;
}
.bk-payment-page > .bk-heading { text-align: left; }
.bk-payment-page .bk-note {
  width: 100%;
  max-width: 100%;
  padding: 10px 14px;
  box-sizing: border-box;
}
.bk-payment-page .bk-pay-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
  overflow: visible;
}
.bk-payment-page .bk-pay {
  display: flex;
  flex-direction: row;
  align-items: center;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  height: auto;
  min-height: 72px;
  padding: 8px 14px;
  box-sizing: border-box;
  border: 1px solid #d5eef1;
  border-radius: 10px;
  color: #0f2a33;
  background: #fff;
  box-shadow: none;
}
.bk-payment-page .bk-pay:hover:not(.selected) { background: #e5f5f6; }
.bk-payment-page .bk-pay.selected { border: 2px solid #168d98; background: #f0f9fa; }
.bk-payment-page .bk-pay-icon {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: #147f89;
  background: #e5f5f6;
}
.bk-payment-page .bk-pay-icon svg { width: 20px; height: 20px; }
.bk-payment-page .bk-pay-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
}
.bk-payment-page .bk-pay-title { color: #0f2a33; font-size: 15px; font-weight: 600; }
.bk-payment-page .bk-pay-desc {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  color: #6f7d89;
  font-size: 13px;
  line-height: 1.3;
  overflow-wrap: anywhere;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
.bk-payment-page .bk-pay > .bk-radio {
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  align-self: center;
  order: initial;
}
.bk-payment-page .bk-payment-actions { display: flex; justify-content: flex-end; margin-top: 24px; }
.bk-payment-page .bk-payment-next {
  width: auto;
  min-width: 200px;
  max-width: none;
  height: 44px;
  font-size: 15px;
}
@media (max-width: 767px) {
  .bk-payment-page { padding: 0; }
  .bk-payment-page .bk-payment-next { width: 100%; }
}
@media (max-width: 767px) {
  .bk-svc-grid { margin-left: 0; }
}

@media (min-width: 768px) {
  .bk-content {
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 24px 24px 48px;
    box-sizing: border-box;
  }
  .bk-page-content.is-service-step { width: 100%; max-width: none; }
  .bk-stepper-label { display: block; }
  .bk-service-layout { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .bk-svc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    grid-auto-rows: 1fr;
    gap: 20px;
    width: 100%;
    margin: 0;
  }
  .bk-svc {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    min-height: 440px;
    height: 100%;
    padding: 0 0 56px;
    overflow: hidden;
    border-radius: 16px !important;
    text-align: left;
  }
  .bk-svc-icon {
    position: relative;
    display: flex;
    flex: 0 0 200px;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 200px;
    overflow: hidden;
    border-radius: 0 !important;
    background: #fff;
  }
  .bk-svc-icon > svg { width: 48px; height: 48px; }
  .bk-svc-icon > img:not(.bk-svc-photo) {
    width: 160px !important;
    height: 160px !important;
    max-width: 100%;
    object-fit: contain;
  }
  .bk-svc-photo { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; min-height: 0; object-fit: cover; }
  .bk-svc-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 9px;
    min-width: 0;
    padding: 16px 18px 0;
  }
  .bk-svc-title-row { min-height: 22px; align-items: flex-start; }
  .bk-svc-name { font-size: 16px; line-height: 1.35; }
  .bk-svc-desc {
    display: -webkit-box;
    min-height: 3.9em;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.3;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
  .bk-svc-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .bk-svc-eta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 8px;
    border-radius: 999px !important;
    color: #147f89;
    background: #e8f6f7;
    font-size: 12px;
  }
  .bk-svc-eta svg { flex: 0 0 auto; }
  .bk-svc-minimum { color: #607982; font-size: 12px; }
  .bk-svc-price {
    display: block;
    margin-top: auto;
    color: #117983;
    font-size: 18px;
    font-weight: 700;
  }
  .bk-svc-price small { font-size: 12px; font-weight: 500; }
  .bk-svc-choice {
    position: absolute;
    right: 18px;
    bottom: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .bk-radio { width: 22px; height: 22px; border-radius: 50% !important; }
  .bk-stepper-card { border-radius: 14px !important; }
  .bk-summary {
    position: static;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    width: 100%;
    margin: 0;
    border-radius: 14px !important;
  }
  .bk-summary-heading { display: block; flex: 0 0 100%; margin: 0; }
  .bk-summary-empty,
  .bk-summary-details { display: block; flex: 1 1 300px; max-width: none; }
  .bk-summary-icon { display: inline-flex; }
  .bk-summary-list { display: block; }
  .bk-summary-details > .bk-summary-note { display: block; }
  .bk-summary-next {
    position: static;
    flex: 0 0 240px;
    width: auto;
    min-width: 220px;
    margin: 0;
    border-radius: 10px !important;
  }
  .bk-summary-next-desktop { display: inline; }
  .bk-summary-next-mobile { display: none; }
}

@media (max-width: 767px) {
  .bk-header {
    height: 76px;
    padding: 0;
    border-radius: 0 0 18px 18px !important;
    box-shadow: 0 6px 18px rgba(15, 42, 51, .12);
  }
  .bk-header-inner { padding: 0 10px; }
  .bk-content { padding: 16px 12px 184px; box-sizing: border-box; }
  .bk-page-content.is-service-step { width: 100%; max-width: none; }
  .bk-stepper-card {
    margin: 0 0 20px;
    padding: 12px 8px;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  .bk-stepper { gap: 2px; }
  .bk-stepper-item { gap: 6px; min-width: 0; }
  .bk-stepper-circle { width: 26px; height: 26px; flex-basis: 26px; font-size: 12px; }
  .bk-stepper-label { display: block; font-size: 9px; line-height: 1.2; text-align: center; }
  .bk-stepper-item.current .bk-stepper-label { display: block; font-size: 9px; }
  .bk-service-layout { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .bk-heading { margin-bottom: 12px; font-size: 16px; }
  .bk-svc-grid { display: flex; flex-direction: column; gap: 9px; width: 100%; margin: 0; }
  .bk-svc {
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    min-height: 88px;
    padding: 9px;
    border-radius: 14px !important;
    text-align: left;
  }
  .bk-svc-icon {
    position: relative;
    display: flex;
    flex: 0 0 68px;
    align-items: center;
    justify-content: center;
    width: 68px;
    height: 68px;
    overflow: hidden;
    border-radius: 9px !important;
    background: #fff;
  }
  .bk-svc-icon > svg { width: 34px; height: 34px; }
  .bk-svc-icon > img:not(.bk-svc-photo) {
    width: 52px !important;
    height: 52px !important;
    max-width: 100%;
    object-fit: contain;
  }
  .bk-svc-photo { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; min-height: 0; object-fit: cover; }
  .bk-svc-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    padding: 0 32px 0 0;
  }
  .bk-svc-title-row { min-width: 0; align-items: center; gap: 4px; }
  .bk-svc-name { font-size: 13px; line-height: 1.25; }
  .bk-popular { padding: 3px 5px; border-radius: 999px !important; font-size: 8px; }
  .bk-svc-desc {
    display: -webkit-box;
    overflow: hidden;
    font-size: 11px;
    line-height: 1.25;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .bk-svc-meta { display: flex; align-items: center; gap: 5px; margin-top: 1px; }
  .bk-svc-eta { display: inline-flex; align-items: center; gap: 4px; color: #147f89; font-size: 10px; }
  .bk-svc-eta svg { width: 12px; height: 12px; flex: 0 0 auto; }
  .bk-svc-meta > .bk-svc-minimum { display: none; }
  .bk-svc-price { display: block; margin-top: 1px; color: #117983; font-size: 12px; font-weight: 700; }
  .bk-svc-price small { font-size: 10px; font-weight: 500; }
  .bk-svc-choice {
    position: absolute;
    top: 50%;
    right: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: translateY(-50%);
  }
  .bk-radio { width: 19px; height: 19px; border-radius: 50% !important; }
  .bk-summary {
    position: fixed;
    z-index: 20;
    top: auto;
    right: 8px;
    bottom: max(8px, env(safe-area-inset-bottom));
    left: 8px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 8px;
    width: auto;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }
  .bk-summary-heading,
  .bk-summary-list,
  .bk-summary-details > .bk-summary-note { display: none; }
  .bk-summary-empty,
  .bk-summary-service {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 72px;
    max-width: none;
    padding: 11px 14px;
    border: 1px solid #d5eef1;
    border-radius: 14px !important;
    background: #fff;
    box-shadow: 0 4px 16px rgba(15, 42, 51, .06);
  }
  .bk-summary-icon { display: none; }
  .bk-summary-state { margin: 0 0 2px; color: #607982; font-size: 11px; }
  .bk-summary-name { margin: 0; color: #0f2a33; font-size: 13px; }
  .bk-summary-price,
  .bk-summary-empty .bk-summary-note { margin: 2px 0 0; color: #607982; font-size: 11px; }
  .bk-summary-next {
    position: static;
    flex: 0 0 auto;
    width: 100%;
    min-width: 0;
    height: 44px;
    margin: 0;
    padding: 0 14px;
    border-radius: 10px !important;
  }
  .bk-summary-next-desktop { display: none; }
  .bk-summary-next-mobile { display: inline; }
}

@media (max-width: 380px) {
  .bk-svc-grid { gap: 6px; }
  .bk-svc { gap: 8px; padding: 7px; }
  .bk-svc-icon { flex-basis: 58px; width: 58px; height: 58px; }
  .bk-svc-body { gap: 2px; padding-right: 28px; }
  .bk-svc-name { font-size: 12px; }
  .bk-svc-desc {
    font-size: 10px;
    line-height: 1.15;
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .bk-svc-meta { margin-top: 0; }
  .bk-svc-eta { font-size: 9px; }
  .bk-svc-price { font-size: 11px; }
}

.bk-app .bk-title { font-size: 24px; }
.bk-app .bk-sub { font-size: 14px; }
.bk-app .bk-heading { font-size: 22px; line-height: 1.3; }
.bk-app .bk-lead { font-size: 16px; line-height: 1.5; }
.bk-app .bk-page-content:not(.is-service-step) .bk-heading { font-size: 22px; }
.bk-app .bk-page-content:not(.is-service-step) .bk-lead { font-size: 16px; line-height: 1.5; }
.bk-app .bk-page-content:not(.is-service-step) .bk-hint { font-size: 14px; }
.bk-app .bk-stepper-label { font-size: 14px; }
.bk-app .bk-stepper-circle { font-size: 14px; }
.bk-app .bk-label { font-size: 16px; }
.bk-app .bk-hint { font-size: 14px; line-height: 1.45; }
.bk-app .bk-svc-name { font-size: 18px; }
.bk-app .bk-popular { font-size: 12px; }
.bk-app .bk-svc-desc { font-size: 15px; }
.bk-app .bk-svc-eta,
.bk-app .bk-svc-minimum { font-size: 14px; }
.bk-app .bk-svc-price { font-size: 20px; }
.bk-app .bk-svc-price small { font-size: 14px; }
.bk-app .bk-summary-heading { font-size: 20px; }
.bk-app .bk-summary-state { font-size: 14px; }
.bk-app .bk-summary-name { font-size: 16px; }
.bk-app .bk-summary-price { font-size: 15px; }
.bk-app .bk-summary-note { font-size: 14px; }
.bk-app .bk-summary-list dt,
.bk-app .bk-summary-list dd { font-size: 14px; }
.bk-app .bk-calendar-header h3 { font-size: 20px; }
.bk-app .bk-calendar-weekdays > span { font-size: 15px; }
.bk-app .bk-calendar-day { font-size: 16px; }
.bk-app .bk-calendar-selection { font-size: 14px; }
.bk-app .bk-time-panel .bk-label { font-size: 17px; }
.bk-app .bk-time-panel .bk-time,
.bk-app .bk-time-panel .bk-time-value { font-size: 16px; }
.bk-app .bk-time-panel .bk-time-period { font-size: 14px; }
.bk-app .bk-counter button { font-size: 22px; }
.bk-app .bk-counter output { font-size: 26px; }
.bk-app .bk-counter-unit { font-size: 15px; }
.bk-app .bk-counter .bk-weight-input {
  width: 108px;
  padding: 6px 8px;
  border: 1.5px solid #dbe4ea;
  border-radius: 10px;
  background: #fff;
  color: #0f2a33;
  font: inherit;
  font-size: 26px;
  font-weight: 800;
  text-align: center;
}
.bk-app .bk-counter .bk-weight-input:focus-visible {
  outline: 3px solid rgba(28, 142, 164, 0.25);
  border-color: #1c8ea4;
}
.bk-app .bk-counter .bk-weight-input[aria-invalid="true"] { border-color: #b42318; }
.bk-app .bk-counter .bk-weight-input::-webkit-outer-spin-button,
.bk-app .bk-counter .bk-weight-input::-webkit-inner-spin-button {
  margin: 0;
  -webkit-appearance: none;
}
.bk-app .bk-counter .bk-weight-input { -moz-appearance: textfield; }
.bk-app .bk-weight-error { margin: 8px 0 0; color: #b42318; font-size: 14px; }
.bk-app .bk-addon-name { font-size: 15px; }
.bk-app .bk-addon-price { font-size: 14px; }
.bk-app .bk-totals .bk-line { font-size: 15px; }
.bk-app .bk-totals .bk-line.total { font-size: 18px; }
.bk-app .bk-totals .bk-line.total b { font-size: 22px; }
.bk-app .bk-quote { font-size: 13px; }
.bk-app .bk-note-title { font-size: 16px; }
.bk-app .bk-note-text { font-size: 15px; }
.bk-app .bk-pay-title { font-size: 17px; }
.bk-app .bk-pay-desc { font-size: 15px; }
.bk-app .bk-row dt { font-size: 15px; }
.bk-app .bk-row dd { font-size: 16px; }
.bk-app .bk-row dd small { font-size: 13px; }
.bk-app .bk-notes-view { font-size: 15px; }
.bk-app .bk-before-title { font-size: 17px; }
.bk-app .bk-before li { font-size: 15px; }
.bk-app .bk-next { font-size: 16px; }

@media (max-width: 767px) {
  .bk-app .bk-title { font-size: 22px; }
  .bk-app .bk-sub { font-size: 13px; }
  .bk-app .bk-heading { font-size: 20px; }
  .bk-app .bk-lead { font-size: 14px; }
  .bk-app .bk-page-content:not(.is-service-step) .bk-heading { font-size: 20px; }
  .bk-app .bk-page-content:not(.is-service-step) .bk-lead { font-size: 14px; }
  .bk-app .bk-page-content:not(.is-service-step) .bk-hint { font-size: 13px; }
  .bk-app .bk-stepper-label { font-size: 11px; }
  .bk-app .bk-stepper-item.current .bk-stepper-label { font-size: 11px; }
  .bk-app .bk-stepper-circle { font-size: 13px; }
  .bk-app .bk-label { font-size: 15px; }
  .bk-app .bk-hint { font-size: 13px; }
  .bk-app .bk-svc-name { font-size: 15px; }
  .bk-app .bk-popular { font-size: 10px; }
  .bk-app .bk-svc-desc {
    font-size: 12px;
    line-height: 1.3;
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .bk-app .bk-svc-eta,
  .bk-app .bk-svc-minimum { font-size: 11px; }
  .bk-app .bk-svc-price { font-size: 14px; }
  .bk-app .bk-svc-price small { font-size: 12px; }
  .bk-app .bk-summary-state { font-size: 12px; }
  .bk-app .bk-summary-name { font-size: 15px; }
  .bk-app .bk-summary-price,
  .bk-app .bk-summary-empty .bk-summary-note { font-size: 13px; }
  .bk-app .bk-calendar-header h3 { font-size: 19px; }
  .bk-app .bk-calendar-weekdays > span { font-size: 14px; }
  .bk-app .bk-calendar-day { font-size: 15px; }
  .bk-app .bk-calendar-selection { font-size: 14px; }
  .bk-app .bk-time-panel .bk-label { font-size: 16px; }
  .bk-app .bk-time-panel .bk-time,
  .bk-app .bk-time-panel .bk-time-value { font-size: 15px; }
  .bk-app .bk-time-panel .bk-time-period { font-size: 13px; }
  .bk-app .bk-counter .bk-weight-input { width: 96px; font-size: 23px; }
  .bk-app .bk-weight-error { font-size: 13px; }
  .bk-app .bk-addon-name { font-size: 14px; }
  .bk-app .bk-addon-price { font-size: 13px; }
  .bk-app .bk-pay-title { font-size: 16px; }
  .bk-app .bk-pay-desc { font-size: 14px; }
  .bk-app .bk-row dt { font-size: 14px; }
  .bk-app .bk-row dd { font-size: 15px; }
  .bk-app .bk-before li { font-size: 14px; }
  .bk-app .bk-next { font-size: 15px; }
}

@media (max-width: 380px) {
  .bk-app .bk-stepper-label { font-size: 10px; }
  .bk-app .bk-stepper-item.current .bk-stepper-label { font-size: 10px; }
  .bk-app .bk-svc-name { font-size: 13px; }
  .bk-app .bk-svc-desc { font-size: 11px; }
  .bk-app .bk-svc-eta { font-size: 10px; }
  .bk-app .bk-svc-price { font-size: 13px; }
}

.bk-app {
  min-height: 0;
  padding-bottom: 12px;
  background:
    radial-gradient(ellipse at 86% 4%, rgba(116, 215, 210, 0.34), transparent 34rem),
    linear-gradient(155deg, #f8ffff 0%, #e5f5f2 48%, #f8fcfb 100%);
  color: #12304a;
}

.bk-header {
  width: min(calc(100% - 32px), 1360px);
  height: auto;
  min-height: 66px;
  margin: 12px auto 0;
  border: 1px solid rgba(143, 190, 195, 0.38);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 12px 30px rgba(18, 68, 78, 0.09);
  backdrop-filter: blur(16px);
}

.bk-header-inner {
  max-width: none;
  padding: 10px 18px;
}

.bk-header-copy { text-align: left; }
.bk-title { color: #12304a; font-size: 20px; font-weight: 750; }
.bk-sub { color: #66808d; }

.bk-back {
  color: #117d8d;
  background: #e8f7f6;
}

.bk-back:hover { background: #d7efed; }

.bk-avatar {
  color: #117d8d;
  background: #e8f7f6;
}

.bk-content {
  width: min(100%, 1360px);
  padding: 22px clamp(14px, 2.5vw, 34px) 12px;
}

.bk-stepper-card,
.bk-calendar-card,
.bk-summary,
.bk-card,
.bk-before {
  border: 1px solid rgba(143, 190, 195, 0.38);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.93);
  box-shadow: 0 12px 30px rgba(18, 68, 78, 0.07);
  backdrop-filter: blur(12px);
}

.bk-stepper-card { padding: 20px 24px; }
.bk-stepper-item.done .bk-stepper-circle,
.bk-stepper-item.current .bk-stepper-circle { background: #1596aa; }
.bk-stepper-item.current .bk-stepper-circle { box-shadow: 0 0 0 4px rgba(21, 150, 170, 0.16); }
.bk-stepper-item.done:not(:last-child)::after { background: #1596aa; }
.bk-stepper-item.current .bk-stepper-label { color: #117d8d; }

.bk-heading { color: #12304a; font-weight: 750; letter-spacing: -0.02em; }
.bk-lead,
.bk-hint { color: #66808d; }

.bk-service-layout { grid-template-columns: minmax(0, 1fr) minmax(280px, 360px); }
.bk-svc-grid { margin-left: 0; }
.bk-svc {
  border-color: rgba(143, 190, 195, 0.42);
  border-radius: 17px;
  box-shadow: 0 7px 20px rgba(18, 68, 78, 0.06);
}
.bk-svc.selected { border-color: #1596aa; background: #f0fbfa; }
.bk-svc-icon,
.bk-summary-icon { background: #e8f7f6; color: #1596aa; }
.bk-svc-name,
.bk-summary-name,
.bk-summary-heading { color: #12304a; }
.bk-svc-price,
.bk-summary-price { color: #12889a; }
.bk-radio { border-color: #b7d0d4; }
.bk-svc.selected .bk-radio { border-color: #1596aa; background: #1596aa; }
.bk-summary { top: 92px; }

.bk-calendar-card,
.bk-time-panel { border-radius: 20px; }
.bk-calendar-nav button,
.bk-time {
  border-radius: 12px;
}
.bk-calendar-day.selected,
.bk-time.selected {
  border-color: #1596aa;
  background: #1596aa;
}
.bk-calendar-day:focus-visible,
.bk-time:focus-visible {
  outline: 3px solid rgba(21, 150, 170, 0.3);
}

.bk-counter button,
.bk-check,
.bk-addon,
.bk-textarea,
.bk-pay {
  border-radius: 14px;
}
.bk-counter button { background: #e4f6f4; color: #117d8d; }
.bk-addon { border-color: #deebec; background: #f8fcfb; }
.bk-addon.selected { border-color: #1596aa; background: #eef9f8; }
.bk-addon.selected .bk-check { border-color: #1596aa; background: #1596aa; }
.bk-textarea { border-color: #d2e6e8; background: #fbfefe; color: #12304a; }
.bk-note { border-radius: 16px; }
.bk-pay {
  border-color: rgba(143, 190, 195, 0.42);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 8px 20px rgba(18, 68, 78, 0.06);
}
.bk-pay.selected { border-color: #1596aa; background: #effaf9; }
.bk-pay-icon { color: #1596aa; }
.bk-radio-dot { background: #1596aa; }
.bk-row dd.accent,
.bk-row.total dd { color: #12889a; }
.bk-before { background: rgba(237, 249, 248, 0.94); }
.bk-before-title { color: #12304a; }
.bk-before li::before { color: #1596aa; }
.bk-next,
.bk-summary-next,
.bk-footer .bk-next {
  border-radius: 12px;
  background: linear-gradient(135deg, #1596aa, #117d8d);
  box-shadow: 0 8px 18px rgba(21, 150, 170, 0.2);
}
.bk-next:hover:not(:disabled),
.bk-summary-next:hover:not(:disabled),
.bk-footer .bk-next:hover:not(:disabled) {
  background: #0e7180;
  box-shadow: 0 10px 22px rgba(21, 150, 170, 0.24);
}

@media (max-width: 900px) {
  .bk-header {
    width: calc(100% - 22px);
    min-height: 60px;
    margin-top: 10px;
  }

  .bk-content {
    width: 100%;
    padding: 16px 12px calc(164px + env(safe-area-inset-bottom, 0px));
  }

  .bk-stepper-card { padding: 16px 12px; }
  .bk-service-layout { grid-template-columns: minmax(0, 1fr); }
  .bk-summary {
    z-index: 25;
    bottom: calc(82px + env(safe-area-inset-bottom, 0px));
    border-radius: 16px;
    box-shadow: 0 12px 28px rgba(18, 68, 78, 0.16);
  }
  .bk-app:has(.bk-summary) .bk-content {
    padding-bottom: calc(176px + env(safe-area-inset-bottom, 0px));
  }
  .bk-pay-list { grid-template-columns: 1fr; }
  .bk-pay { flex-direction: row; align-items: center; }
  .bk-pay > .bk-radio { align-self: center; order: 0; }
}

@media (max-width: 520px) {
  .bk-content { padding-right: 10px; padding-left: 10px; }
  .bk-stepper-label { font-size: 10px; }
  .bk-svc { border-radius: 15px; }
  .bk-svc-name { font-size: 14px; }
  .bk-svc-desc { font-size: 11px; }
  .bk-pay { padding: 12px; }
  .bk-summary {
    left: 10px;
    right: 10px;
    bottom: calc(82px + env(safe-area-inset-bottom, 0px));
    width: auto;
  }
}

.bk-payment-page .bk-pay {
  border-radius: 15px;
  box-shadow: 0 5px 16px rgba(18, 68, 78, 0.045);
  transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}

.bk-payment-page .bk-pay:hover:not(.selected) {
  border-color: #b7dfe2;
  box-shadow: 0 8px 20px rgba(18, 68, 78, 0.08);
  transform: translateY(-1px);
}

.bk-payment-page .bk-pay.selected {
  border-color: #1596aa;
  background: linear-gradient(110deg, #effaf9, #f8fdfd);
  box-shadow: 0 0 0 2px rgba(21, 150, 170, 0.1);
}

.bk-payment-page .bk-pay--gcash .bk-pay-icon {
  color: #1264d8;
  background: #eaf2ff;
}

.bk-payment-page .bk-pay--maya .bk-pay-icon {
  color: #087c56;
  background: #e8f8f0;
}

/* LaundryGo mobile booking system */
.customer-portal--mobile-frame .bk-app {
  --bk-teal: #1aa1a9;
  --bk-teal-dark: #14868d;
  --bk-teal-soft: #e6f6f7;
  --bk-page: #f1f5f9;
  --bk-border: #e6ecee;
  --bk-divider: #f1f5f9;
  --bk-text: #1e293b;
  --bk-muted: #64748b;
  --bk-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  width: 100%;
  max-width: 430px;
  min-height: 100dvh;
  margin: 0 auto;
  padding: 0;
  background: var(--bk-page);
  color: var(--bk-text);
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.customer-portal--mobile-frame:has(.bk-app) .bk-header {
  position: relative;
  top: auto;
  z-index: 1;
  width: 100%;
  min-height: 0;
  height: auto;
  margin: 0;
  padding: calc(16px + env(safe-area-inset-top, 0px)) 20px 20px;
  border: 0;
  border-radius: 0 0 24px 24px;
  background: #1aa1a9;
  color: #fff;
  box-shadow: none;
  backdrop-filter: none;
}

.customer-portal--mobile-frame:has(.bk-app) .bk-header-inner {
  display: block;
  width: 100%;
  max-width: none;
  height: auto;
  margin: 0;
  padding: 0;
}

.customer-portal--mobile-frame .bk-header-controls,
.customer-portal--mobile-frame .bk-header-actions {
  display: flex;
  align-items: center;
}

.customer-portal--mobile-frame .bk-header-controls {
  justify-content: space-between;
}

.customer-portal--mobile-frame .bk-header-actions { gap: 10px; }

.customer-portal--mobile-frame .bk-back,
.customer-portal--mobile-frame .bk-notifications,
.customer-portal--mobile-frame .bk-avatar {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 50%;
  cursor: pointer;
}

.customer-portal--mobile-frame .bk-notifications {
  width: 34px;
  height: 34px;
  flex-basis: 34px;
}

.customer-portal--mobile-frame .bk-back,
.customer-portal--mobile-frame .bk-notifications {
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
}

.customer-portal--mobile-frame .bk-avatar {
  border-color: #fff;
  background: #fff;
  color: #14868d;
  font-size: 12px;
  font-weight: 700;
}

.customer-portal--mobile-frame .bk-header-copy {
  min-width: 0;
  margin-top: 18px;
  text-align: left;
}

.customer-portal--mobile-frame .bk-title {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.25;
}

.customer-portal--mobile-frame .bk-sub {
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.86);
  font-size: 12px;
  line-height: 1.35;
}

.customer-portal--mobile-frame .bk-content {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 16px 16px calc(132px + env(safe-area-inset-bottom, 0px));
}

.customer-portal--mobile-frame:has(.bk-app) .bk-app:has(.bk-summary) .bk-content {
  padding-bottom: 20px !important;
}

@media (min-width: 600px) {
  #root .customer-portal.customer-portal--mobile-frame:has(.bk-summary) .bk-content {
    padding-bottom: 20px !important;
  }
}

@media (max-width: 599px) {
  #root .customer-portal.customer-portal--mobile-frame:has(.bk-summary) .bk-content {
    padding-bottom: calc(102px + env(safe-area-inset-bottom, 0px)) !important;
  }
}

.customer-portal--mobile-frame .bk-page-content,
.customer-portal--mobile-frame .bk-page-content:not(.is-service-step) {
  width: 100%;
  max-width: none;
  margin: 0;
}

.customer-portal--mobile-frame .bk-stepper-card {
  width: 100%;
  margin: 0 0 20px;
  padding: 12px 8px;
  border: 1px solid var(--bk-border);
  border-radius: 16px;
  background: #fff;
  box-shadow: var(--bk-shadow);
  backdrop-filter: none;
}

.customer-portal--mobile-frame .bk-stepper {
  display: flex;
  width: 100%;
  margin: 0;
}

.customer-portal--mobile-frame .bk-stepper-item {
  position: relative;
  z-index: 0;
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.customer-portal--mobile-frame .bk-stepper-item:not(:last-child)::after {
  top: 12px;
  right: calc(-50% + 15px);
  left: calc(50% + 15px);
  z-index: -1;
  height: 2px;
  background: #e2e8f0;
}

.customer-portal--mobile-frame .bk-stepper-item.done:not(:last-child)::after {
  background: var(--bk-teal);
}

.customer-portal--mobile-frame .bk-stepper-circle {
  width: 26px;
  height: 26px;
  background: #e2e8f0;
  color: var(--bk-muted);
  font-size: 11px;
  font-weight: 600;
}

.customer-portal--mobile-frame .bk-stepper-item.current .bk-stepper-circle,
.customer-portal--mobile-frame .bk-stepper-item.done .bk-stepper-circle {
  background: var(--bk-teal);
  color: #fff;
  box-shadow: none;
}

.customer-portal--mobile-frame .bk-stepper-label,
.customer-portal--mobile-frame .bk-stepper-item.current .bk-stepper-label {
  display: block;
  color: var(--bk-muted);
  font-size: 9px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
}

.customer-portal--mobile-frame .bk-stepper-item.current .bk-stepper-label {
  color: var(--bk-teal-dark);
  font-weight: 700;
}

.customer-portal--mobile-frame .bk-heading {
  margin: 0 0 12px;
  color: var(--bk-text);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.3;
}

.customer-portal--mobile-frame .bk-lead {
  margin: -4px 0 14px;
  color: var(--bk-muted);
  font-size: 13px;
}

.customer-portal--mobile-frame .bk-surface,
.customer-portal--mobile-frame .bk-card,
.customer-portal--mobile-frame .bk-summary,
.customer-portal--mobile-frame .bk-calendar-card,
.customer-portal--mobile-frame .bk-time-panel,
.customer-portal--mobile-frame .bk-before {
  border: 1px solid var(--bk-border);
  border-radius: 16px;
  background: #fff;
  box-shadow: var(--bk-shadow);
  backdrop-filter: none;
}

.customer-portal--mobile-frame .bk-service-layout,
.customer-portal--mobile-frame .bk-two,
.customer-portal--mobile-frame .bk-schedule-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  width: 100%;
}

.customer-portal--mobile-frame .bk-service-section,
.customer-portal--mobile-frame .bk-stack,
.customer-portal--mobile-frame .bk-time-panel {
  min-width: 0;
  width: 100%;
}

.customer-portal--mobile-frame .bk-svc-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  width: 100%;
  max-width: none;
  margin: 0;
}

.customer-portal--mobile-frame .bk-svc {
  display: flex;
  min-height: 0;
  align-items: center;
  gap: 11px;
  padding: 12px;
  overflow: hidden;
  border: 1px solid var(--bk-border);
  border-radius: 14px;
  background: #fff;
  box-shadow: var(--bk-shadow);
}

.customer-portal--mobile-frame .bk-svc.selected {
  border-color: var(--bk-teal);
  background: #f5fcfc;
}

.customer-portal--mobile-frame .bk-svc-icon {
  width: 68px;
  height: 68px;
  flex: 0 0 68px;
  overflow: hidden;
  border-radius: 9px !important;
  background: #fff;
}
.customer-portal--mobile-frame .bk-svc-body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  padding: 0;
}

.customer-portal--mobile-frame .bk-svc-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.customer-portal--mobile-frame .bk-svc-name {
  color: var(--bk-text);
  font-size: 14px;
  font-weight: 600;
}

.customer-portal--mobile-frame .bk-svc-desc {
  display: -webkit-box;
  overflow: hidden;
  color: var(--bk-muted);
  font-size: 11px;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.customer-portal--mobile-frame .bk-popular {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--bk-teal-soft);
  color: var(--bk-teal-dark);
  font-size: 9px;
  font-weight: 600;
}

.customer-portal--mobile-frame .bk-svc-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 1px;
}

.customer-portal--mobile-frame .bk-svc-meta > span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--bk-muted);
  font-size: 10px;
}

.customer-portal--mobile-frame .bk-svc-price {
  color: var(--bk-teal-dark);
  font-size: 13px;
  font-weight: 700;
}

.customer-portal--mobile-frame .bk-svc-price small {
  font-size: 10px;
  font-weight: 500;
}

.customer-portal--mobile-frame .bk-svc-choice { flex: 0 0 auto; }

.customer-portal--mobile-frame .bk-radio {
  width: 20px;
  height: 20px;
  border: 1px solid #cbd5e1;
  background: #fff;
}

.customer-portal--mobile-frame .bk-svc.selected .bk-radio {
  border-color: var(--bk-teal);
  background: var(--bk-teal);
}

.customer-portal--mobile-frame:has(.bk-app) .bk-summary {
  position: static !important;
  inset: auto !important;
  top: auto !important;
  right: auto !important;
  bottom: auto !important;
  left: auto !important;
  display: block;
  width: 100% !important;
  min-width: 0;
  z-index: auto !important;
  margin: 0;
  padding: 16px !important;
  border-radius: 16px;
}

.customer-portal--mobile-frame .bk-summary-heading {
  margin: 0 0 12px;
  color: var(--bk-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.customer-portal--mobile-frame .bk-summary-empty,
.customer-portal--mobile-frame .bk-summary-service {
  display: flex;
  min-height: 0;
  max-width: none;
  align-items: center;
  gap: 10px;
}

.customer-portal--mobile-frame .bk-summary-icon {
  display: inline-flex;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 12px;
  background: var(--bk-teal-soft);
  color: var(--bk-teal-dark);
}

.customer-portal--mobile-frame .bk-summary-name {
  color: var(--bk-text);
  font-size: 14px;
  font-weight: 600;
}

.customer-portal--mobile-frame .bk-summary-price {
  margin-top: 2px;
  color: var(--bk-teal-dark);
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-summary-list {
  display: block;
  margin: 12px 0 0;
  padding: 8px 0 0;
  border-top: 1px solid var(--bk-divider);
}

.customer-portal--mobile-frame .bk-summary-list > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 0;
}

.customer-portal--mobile-frame .bk-summary-list dt,
.customer-portal--mobile-frame .bk-summary-list dd {
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-summary-list dt { color: var(--bk-muted); }
.customer-portal--mobile-frame .bk-summary-list dd { color: var(--bk-text); font-weight: 600; }

.customer-portal--mobile-frame .bk-summary-details > .bk-summary-note {
  display: block;
  margin-top: 8px;
  color: var(--bk-muted);
  font-size: 11px;
}

.customer-portal--mobile-frame .bk-next,
.customer-portal--mobile-frame .bk-summary-next,
.customer-portal--mobile-frame .bk-footer .bk-next {
  width: 100%;
  max-width: none;
  min-height: 48px;
  height: 48px;
  margin-top: 14px;
  padding: 0 16px;
  border: 0;
  border-radius: 12px;
  background: var(--bk-teal);
  color: #fff;
  box-shadow: none;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0;
}

.customer-portal--mobile-frame .bk-next:hover:not(:disabled),
.customer-portal--mobile-frame .bk-summary-next:hover:not(:disabled) {
  background: var(--bk-teal-dark);
  box-shadow: none;
}

.customer-portal--mobile-frame .bk-next:disabled,
.customer-portal--mobile-frame .bk-summary-next:disabled {
  background: #cbd5e1;
  color: #fff;
  box-shadow: none;
}

.customer-portal--mobile-frame .bk-summary-next {
  position: static;
  min-width: 0;
  margin-top: 14px;
}

.customer-portal--mobile-frame .bk-summary-next-desktop { display: inline; }
.customer-portal--mobile-frame .bk-summary-next-mobile { display: none; }

.customer-portal--mobile-frame .bk-calendar-card {
  width: 100%;
  min-width: 0;
  max-width: none;
  margin: 0;
  padding: 14px;
}

.customer-portal--mobile-frame .bk-calendar-header { margin-bottom: 12px; }
.customer-portal--mobile-frame .bk-calendar-header h3 { color: var(--bk-text); font-size: 15px; }
.customer-portal--mobile-frame .bk-calendar-nav { gap: 6px; }

.customer-portal--mobile-frame .bk-calendar-nav button {
  width: 34px;
  height: 34px;
  border-color: var(--bk-border);
  color: var(--bk-teal-dark);
}

.customer-portal--mobile-frame .bk-calendar-grid { gap: 3px; }

.customer-portal--mobile-frame .bk-calendar-weekdays > span {
  color: var(--bk-muted);
  font-size: 10px;
}

.customer-portal--mobile-frame .bk-calendar-cell,
.customer-portal--mobile-frame .bk-calendar-empty {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
}

.customer-portal--mobile-frame .bk-calendar-day {
  width: 100%;
  height: 100%;
  min-width: 36px;
  min-height: 36px;
  color: var(--bk-text);
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-calendar-day.today { box-shadow: inset 0 0 0 1px var(--bk-teal); }

.customer-portal--mobile-frame .bk-calendar-day.selected,
.customer-portal--mobile-frame .bk-time.selected {
  border-color: var(--bk-teal);
  background: var(--bk-teal);
  color: #fff;
}

.customer-portal--mobile-frame .bk-calendar-day.unavailable { color: #cbd5e1; }

.customer-portal--mobile-frame .bk-calendar-selection {
  min-height: 0;
  margin-top: 10px;
  color: var(--bk-muted);
  font-size: 11px;
}

.customer-portal--mobile-frame .bk-calendar-selection svg { color: var(--bk-teal); }
.customer-portal--mobile-frame .bk-time-panel { padding: 14px; }

.customer-portal--mobile-frame .bk-time-panel .bk-label {
  margin: 0 0 10px;
  color: var(--bk-text);
  font-size: 14px;
}

.customer-portal--mobile-frame .bk-time-panel .bk-times {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.customer-portal--mobile-frame .bk-time-panel .bk-time {
  min-height: 44px;
  height: auto;
  justify-content: center;
  padding: 8px;
  border: 1px solid var(--bk-border);
  border-radius: 10px;
  background: #fff;
  color: var(--bk-text);
  box-shadow: none;
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-time-panel .bk-time.selected {
  border-color: var(--bk-teal);
  background: var(--bk-teal);
  color: #fff;
}

.customer-portal--mobile-frame .bk-time-panel .bk-time:disabled {
  border-color: var(--bk-border);
  background: #f8fafc;
  color: #94a3b8;
}

.customer-portal--mobile-frame .bk-schedule-actions,
.customer-portal--mobile-frame .bk-payment-actions {
  margin-top: 14px;
}

.customer-portal--mobile-frame .bk-card {
  min-height: 0;
  padding: 16px;
}

.customer-portal--mobile-frame .bk-label {
  color: var(--bk-text);
  font-size: 13px;
  font-weight: 600;
}

.customer-portal--mobile-frame .bk-label.flat { margin-bottom: 12px; }

.customer-portal--mobile-frame .bk-hint,
.customer-portal--mobile-frame .bk-lead {
  color: var(--bk-muted);
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-counter { justify-content: center; gap: 18px; }

.customer-portal--mobile-frame .bk-counter button {
  width: 40px;
  height: 40px;
  border: 1px solid var(--bk-border);
  border-radius: 12px;
  background: var(--bk-teal-soft);
  color: var(--bk-teal-dark);
}

.customer-portal--mobile-frame .bk-counter output {
  color: var(--bk-text);
  font-size: 24px;
}

.customer-portal--mobile-frame .bk-textarea {
  width: 100%;
  border: 1px solid var(--bk-border);
  border-radius: 12px;
  background: #fff;
  color: var(--bk-text);
  font: inherit;
  font-size: 13px;
}

.customer-portal--mobile-frame .bk-addons { display: flex; flex-direction: column; gap: 8px; }

.customer-portal--mobile-frame .bk-addon {
  min-height: 48px;
  padding: 10px;
  border: 1px solid var(--bk-border);
  border-radius: 12px;
  background: #fff;
}

.customer-portal--mobile-frame .bk-addon.selected {
  border-color: var(--bk-teal);
  background: #f5fcfc;
}

.customer-portal--mobile-frame .bk-addon.selected .bk-check {
  border-color: var(--bk-teal);
  background: var(--bk-teal);
}

.customer-portal--mobile-frame .bk-addon-name { color: var(--bk-text); font-size: 13px; }
.customer-portal--mobile-frame .bk-addon-price { color: var(--bk-teal-dark); font-size: 11px; }

.customer-portal--mobile-frame .bk-totals .bk-line {
  padding: 8px 0;
  border-bottom: 1px solid var(--bk-divider);
  color: var(--bk-muted);
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-totals .bk-line.total {
  border-top: 0;
  border-bottom: 0;
  color: var(--bk-text);
  font-size: 14px;
}

.customer-portal--mobile-frame .bk-totals .bk-line.total b {
  color: var(--bk-teal-dark);
  font-size: 18px;
}

.customer-portal--mobile-frame .bk-note {
  margin-bottom: 14px;
  padding: 12px;
  border: 1px solid #c9e8ea;
  border-radius: 12px;
  background: var(--bk-teal-soft);
}

.customer-portal--mobile-frame .bk-note-icon { color: var(--bk-teal-dark); }
.customer-portal--mobile-frame .bk-note-title { color: var(--bk-text); font-size: 13px; }
.customer-portal--mobile-frame .bk-note-text { color: var(--bk-muted); font-size: 12px; }

.customer-portal--mobile-frame .bk-pay-list { display: flex; flex-direction: column; gap: 10px; }

.customer-portal--mobile-frame .bk-pay {
  display: flex;
  width: 100%;
  min-height: 0;
  height: auto;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--bk-border);
  border-radius: 14px;
  background: #fff;
  box-shadow: var(--bk-shadow);
}

.customer-portal--mobile-frame .bk-pay.selected {
  border: 1px solid var(--bk-teal);
  background: #f5fcfc;
}

.customer-portal--mobile-frame .bk-pay-icon {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  margin-top: 1px;
  border-radius: 11px;
  background: var(--bk-teal-soft);
  color: var(--bk-teal-dark);
}

.customer-portal--mobile-frame .bk-pay-body {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  padding: 0 4px 4px 0;
}

.customer-portal--mobile-frame .bk-pay-title { color: var(--bk-text); font-size: 14px; }

.customer-portal--mobile-frame .bk-pay-desc {
  display: block;
  max-width: 100%;
  overflow: visible;
  color: var(--bk-muted);
  font-size: 11px;
  line-height: 1.45;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.customer-portal--mobile-frame .bk-pay > .bk-radio {
  width: 22px;
  height: 22px;
  flex: 0 0 22px;
  align-self: flex-start;
  margin-top: 1px;
}

.customer-portal--mobile-frame .bk-payment-page .bk-pay--maya .bk-pay-icon {
  background: var(--bk-teal-soft);
  color: var(--bk-teal-dark);
}

.customer-portal--mobile-frame .bk-payment-page .bk-pay--gcash .bk-pay-icon {
  background: #eaf2ff;
  color: #1264d8;
}

.customer-portal--mobile-frame .bk-row {
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--bk-divider);
}

.customer-portal--mobile-frame .bk-row dt { color: var(--bk-muted); font-size: 12px; }
.customer-portal--mobile-frame .bk-row dd { color: var(--bk-text); font-size: 12px; }
.customer-portal--mobile-frame .bk-row dd.accent { color: var(--bk-teal-dark); }
.customer-portal--mobile-frame .bk-row.total dt { color: var(--bk-text); font-size: 14px; }
.customer-portal--mobile-frame .bk-row.total dd { color: var(--bk-teal-dark); font-size: 18px; }

.customer-portal--mobile-frame .bk-before {
  margin-top: 0;
  padding: 16px;
}

.customer-portal--mobile-frame .bk-before-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  color: var(--bk-text);
  font-size: 14px;
}

.customer-portal--mobile-frame .bk-before li {
  margin: 0 0 7px;
  padding-left: 16px;
  color: var(--bk-muted);
  font-size: 12px;
}

.customer-portal--mobile-frame .bk-before li::before { color: var(--bk-teal); }
.customer-portal--mobile-frame .bk-footer { margin-top: 16px; }
.customer-portal--mobile-frame .bk-footer .bk-next { margin-top: 0; }
.customer-portal--mobile-frame .bk-payment-actions .bk-next { margin-top: 0; }

@media (max-width: 360px) {
  .customer-portal--mobile-frame .bk-content { padding-right: 12px; padding-left: 12px; }
  .customer-portal--mobile-frame .bk-stepper-card { padding-right: 5px; padding-left: 5px; }
  .customer-portal--mobile-frame .bk-stepper-label { font-size: 8px; }
  .customer-portal--mobile-frame .bk-svc { gap: 8px; padding: 10px; }
  .customer-portal--mobile-frame .bk-svc-icon { width: 38px; height: 38px; flex-basis: 38px; }
  .customer-portal--mobile-frame .bk-svc-meta { gap: 5px; }
}

.bk-app .bk-header {
  min-height: 0;
  padding: 12px 18px 14px;
  border-radius: 0 0 20px 20px;
  background: linear-gradient(115deg, #1d9eae 0%, #28b2be 56%, #4bc5ce 100%);
  box-shadow: 0 6px 16px rgba(20, 91, 103, .14);
}

.bk-app .bk-header-inner { max-width: 393px; }
.bk-app .bk-header-controls { margin-bottom: 10px; }
.bk-app .bk-back,
.bk-app .bk-notifications,
.bk-app .bk-avatar {
  width: 34px;
  height: 34px;
  border: 1px solid rgba(255, 255, 255, .4);
  border-radius: 50%;
  background: rgba(255, 255, 255, .18);
  color: #fff;
}
.bk-app .bk-avatar { font-size: 12px; font-weight: 700; }
.bk-app .bk-title { color: #fff; font-size: 20px; font-weight: 750; }
.bk-app .bk-sub { margin-top: 3px; color: rgba(255, 255, 255, .88); font-size: 11px; }

.bk-app .bk-content {
  max-width: 393px;
  padding: 12px 16px calc(120px + env(safe-area-inset-bottom, 0px));
}

.bk-app .bk-stepper-card {
  margin-bottom: 14px;
  padding: 11px 8px;
  border: 1px solid #e8eef0;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(30, 41, 59, .07);
}

.bk-app .bk-stepper { gap: 0; }
.bk-app .bk-stepper-item { min-width: 0; gap: 5px; }
.bk-app .bk-stepper-item:not(:last-child)::after {
  top: 12px;
  left: calc(50% + 15px);
  right: calc(-50% + 15px);
}
.bk-app .bk-stepper-circle {
  width: 25px;
  height: 25px;
  border-width: 1px;
  font-size: 10px;
}
.bk-app .bk-stepper-label {
  display: block;
  max-width: 64px;
  overflow: hidden;
  color: #76899b;
  font-size: 8px;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bk-app .bk-stepper-item.current .bk-stepper-label { color: #168d98; font-weight: 700; }

.bk-app .bk-page-content > .bk-service-layout,
.bk-app .bk-schedule-content,
.bk-app .bk-payment-page { gap: 12px; }
.bk-app .bk-heading {
  margin-bottom: 10px;
  color: #17314b;
  font-size: 17px;
  font-weight: 750;
}
.bk-app .bk-lead { margin: -4px 0 10px; color: #657b8c; font-size: 11px; line-height: 1.4; }

.bk-app .bk-svc-grid {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.bk-app .bk-svc {
  position: relative;
  display: flex;
  flex-direction: row !important;
  align-items: center;
  min-height: 86px;
  height: auto;
  gap: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid #e3eaed;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(30, 41, 59, .06);
}
.bk-app .bk-svc.selected {
  border-color: #25aab7;
  background: #f5fcfc;
  box-shadow: 0 0 0 2px rgba(37, 170, 183, .1);
}
.bk-app .bk-svc-icon {
  position: relative;
  width: 78px;
  height: 70px;
  flex: 0 0 78px;
  align-self: center;
  border-radius: 0;
  background: #f5f9fa;
}
.bk-app .bk-svc-photo { padding: 0; object-fit: cover; }
.bk-app .bk-svc-body {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  padding: 8px 29px 8px 10px;
}
.bk-app .bk-svc-title-row { display: flex; min-height: 0; flex-wrap: nowrap; align-items: center; gap: 4px; }
.bk-app .bk-svc-name {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  color: #183047;
  font-size: 11px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bk-app .bk-svc-desc {
  display: -webkit-box;
  overflow: hidden;
  color: #6d7f8e;
  font-size: 10px;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.bk-app .bk-svc-eta { display: inline-flex; align-items: center; gap: 4px; color: #81919d; font-size: 8px; }
.bk-app .bk-svc-eta svg { width: 11px; height: 11px; }
.bk-app .bk-svc-minimum,
.bk-app .bk-popular { display: none; }
.bk-app .bk-svc-meta { display: flex; margin-top: 0; }
.bk-app .bk-svc-price { flex: 0 0 auto; margin: 0; color: #1aa5b4; font-size: 10px; font-weight: 750; }
.bk-app .bk-svc-price small { color: #718692; font-size: 7px; font-weight: 500; }
.bk-app .bk-svc-choice {
  position: absolute;
  top: 50%;
  right: 8px;
  display: flex;
  flex: 0 0 auto;
  justify-content: center;
  padding: 0;
  transform: translateY(-50%);
}
.bk-app .bk-svc-choice .bk-radio { width: 19px; height: 19px; }

.bk-app .bk-summary {
  min-height: 0;
  margin-top: 2px;
  padding: 13px;
  border: 1px solid #e6edef;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 3px 10px rgba(30, 41, 59, .06);
}
.bk-app .bk-summary-heading { margin-bottom: 9px; color: #17314b; font-size: 13px; }
.bk-app .bk-summary-empty { min-height: 55px; }
.bk-app .bk-summary-name { font-size: 13px; }
.bk-app .bk-summary-note { font-size: 10px; }
.bk-app .bk-summary-next,
.bk-app .bk-schedule-next,
.bk-app .bk-payment-next,
.bk-app .bk-footer .bk-next {
  width: 100%;
  min-height: 45px;
  margin-top: 11px;
  border-radius: 13px;
  background: #24a8b7;
  box-shadow: 0 4px 10px rgba(30, 159, 174, .18);
  color: #fff;
  font-size: 12px;
}

.bk-app .bk-schedule-layout { grid-template-columns: minmax(0, 1fr); gap: 10px; }
.bk-app .bk-calendar-card,
.bk-app .bk-time-panel {
  width: 100%;
  min-width: 0;
  max-width: none;
  margin: 0;
  padding: 13px;
  border: 1px solid #e7edef;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 3px 10px rgba(30, 41, 59, .06);
}
.bk-app .bk-time-panel .bk-label {
  margin: 0;
  color: #17314b;
  font-size: 12px;
  font-weight: 750;
  text-transform: uppercase;
}
.bk-app .bk-calendar-header,
.bk-app .bk-calendar-grid,
.bk-app .bk-calendar-selection { display: flex !important; }
.bk-app .bk-calendar-header { align-items: center; margin-bottom: 12px; }
.bk-app .bk-calendar-header h3 { color: #17314b; font-size: 17px; font-weight: 800; }
.bk-app .bk-calendar-grid { flex-direction: column; gap: 5px; }
.bk-app .bk-calendar-weekdays,
.bk-app .bk-calendar-week { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
.bk-app .bk-calendar-weekdays > span { min-width: 0; color: #718696; font-size: 11px; font-weight: 700; }
.bk-app .bk-calendar-cell,
.bk-app .bk-calendar-empty { width: 100%; height: auto; aspect-ratio: 1; }
.bk-app .bk-calendar-day { width: 100%; height: 100%; min-width: 0; min-height: 36px; border-radius: 12px; font-size: 13px; }
.bk-app .bk-calendar-day.selected { border: 0; background: linear-gradient(135deg, #25b7c4, #168cae); color: #fff; }
.bk-app .bk-calendar-selection { align-items: center; margin-top: 12px; color: #718696; font-size: 12px; }
.bk-app .bk-calendar-grid { animation: bkCalendarSlide .18s ease-out; }
@keyframes bkCalendarSlide { from { opacity: .45; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
.bk-app .bk-time-panel { padding: 13px; }
.bk-app .bk-time-panel .bk-label { margin-bottom: 10px; }
.bk-app .bk-time-panel .bk-times { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.bk-app .bk-time-panel .bk-time {
  min-height: 43px;
  justify-content: flex-start;
  padding: 8px 11px;
  border: 1px solid #e4edef;
  border-radius: 11px;
  background: #fff;
  color: #3a5265;
  font-size: 11px;
}
.bk-app .bk-time-panel .bk-time.selected { border-color: #22a8b7; background: linear-gradient(135deg, #25b7c4, #168cae); color: #fff; }
.bk-app .bk-time-panel .bk-time:disabled { background: #f7f9fa; color: #a7b2ba; }
.bk-app .bk-schedule-actions { margin-top: 2px; }

.bk-app .bk-payment-page .bk-note {
  display: flex;
  gap: 9px;
  margin: 0 0 13px;
  padding: 11px;
  border: 1px solid #a8e7ed;
  border-radius: 13px;
  background: #e6f9fb;
}
.bk-app .bk-payment-page .bk-note-icon { flex: 0 0 auto; color: #168d98; }
.bk-app .bk-payment-page .bk-note-title { color: #17314b; font-size: 11px; font-weight: 750; }
.bk-app .bk-payment-page .bk-note-text { color: #5e7583; font-size: 10px; line-height: 1.45; }
.bk-app .bk-pay-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border: 1px solid #e7edef;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 3px 10px rgba(30, 41, 59, .06);
}
.bk-app .bk-pay {
  min-height: 61px;
  align-items: center;
  gap: 10px;
  padding: 9px;
  border: 1px solid #e8eef0;
  border-radius: 12px;
  background: #fff;
  box-shadow: none;
}
.bk-app .bk-pay.selected { border-color: #22a8b7; background: #f2fbfc; }
.bk-app .bk-pay-icon { width: 34px; height: 34px; flex-basis: 34px; border-radius: 10px; }
.bk-app .bk-pay-icon svg { width: 19px; height: 19px; }
.bk-app .bk-pay-body { gap: 3px; padding: 0; }
.bk-app .bk-pay-title { color: #1c344b; font-size: 12px; font-weight: 700; }
.bk-app .bk-pay-desc { color: #728390; font-size: 9px; line-height: 1.35; }
.bk-app .bk-pay > .bk-radio { width: 19px; height: 19px; flex-basis: 19px; align-self: center; margin: 0; }
.bk-app .bk-payment-actions { margin-top: 2px; }

.bk-app .bk-pay:disabled { opacity: .68; cursor: not-allowed; box-shadow: none; }
.bk-app .bk-pay.unavailable { opacity: .72; cursor: help; }
.bk-app .bk-pay.unavailable:hover { box-shadow: none; transform: none; }

/* Keep the calendar and available time slots centered in the mobile booking pane. */
.bk-app .bk-schedule-content {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 393px;
  padding-inline: 0 !important;
  margin-inline: auto;
  box-sizing: border-box;
  align-items: stretch;
}
.bk-app .bk-schedule-content > .bk-heading,
.bk-app .bk-schedule-content > .bk-lead {
  width: 100%;
  text-align: center;
}
.bk-app .bk-schedule-layout {
  display: grid;
  width: 100%;
  max-width: 393px;
  margin-inline: auto;
  justify-items: center;
}
.bk-app .bk-schedule-layout > .bk-calendar-card,
.bk-app .bk-schedule-layout > .bk-time-panel {
  width: 100%;
  justify-self: center;
}
.bk-app .bk-calendar-grid,
.bk-app .bk-calendar-weekdays,
.bk-app .bk-calendar-week,
.bk-app .bk-time-panel .bk-times {
  width: 100%;
}

@media (max-width: 360px) {
  .bk-app .bk-content { padding-right: 12px; padding-left: 12px; }
  .bk-app .bk-svc-icon { width: 68px; flex-basis: 68px; }
  .bk-app .bk-date-strip { gap: 3px; }
  .bk-app .bk-date-option { min-height: 54px; }
}
`;
