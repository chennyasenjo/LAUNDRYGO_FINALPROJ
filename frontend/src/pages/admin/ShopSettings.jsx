import { useEffect, useMemo, useRef, useState } from "react";
import { AdminPage, Field, Icon, useToastState } from "./AdminUI";
import { getAdminShopSettings, saveAdminShopSettings } from "../../services/shopSettingsService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  Shop Settings: business information, hours,      ║
   ║  payment details + live customer preview          ║
   ╚═══════════════════════════════════════════════════╝ */

const EMPTY_SETTINGS = {
  businessName: "",
  phone: "",
  email: "",
  address: "",
  acceptingBookings: true,
  gcashNumber: "",
  gcashAccountName: "",
  gcashQrImageUrl: "",
  logoUrl: "",
  coverUrl: "",
  notifyNewOrder: true,
  notifyPayment: true,
  notifyReady: true,
  schedule: [],
  closures: [],
  shopNotice: "",
  loyalty: { enabled: false, ordersNeeded: "", reward: "" },
  promotion: { enabled: false, title: "", description: "", discountPercent: "", startsOn: "", endsOn: "" },
  bookingRules: {
    ordersPerDay: "",
    maximumWeightKg: "",
    minimumOrderKg: "",
    sameDayCutoff: "",
    autoApproveReturningCustomers: false,
  },
  staffPermissions: {
    approveOrders: true,
    confirmPayments: true,
    editServicePrices: true,
    viewReports: true,
  },
};

export default function ShopSettings() {
  const [toastEl, toast] = useToastState();
  const [form, setForm]         = useState(EMPTY_SETTINGS);
  const [saved, setSaved]       = useState(null);
  const [updatedBy, setUpdatedBy] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [touched, setTouched]   = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving]     = useState(false);
  const [loading, setLoading]   = useState(true);
  const [loadError, setLoadError] = useState("");
  const [confirmOff, setConfirmOff] = useState(false);
  const [previewTick, setPreviewTick] = useState(0);
  const [activeSection, setActiveSection] = useState("hours");
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    getAdminShopSettings().then((result) => {
      if (!active) return;
      setForm(result.settings);
      setSaved(result.settings);
      setUpdatedBy((previous) => result.lastUpdatedBy || previous);
      setUpdatedAt((previous) => result.lastUpdatedAt || previous);
      setLoading(false);
    }).catch((error) => {
      if (!active) return;
      setLoadError(error.message || "Unable to load shop settings.");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const errors = useMemo(() => validateForm(form), [form]);
  const dirty = saved !== null && JSON.stringify(form) !== JSON.stringify(saved);

  const show = (f) => ((touched[f] || submitted) && errors[f]) || serverErrors[f];
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }));

  /* Warn before leaving with unsaved changes (existing behavior, kept) */
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* Refresh the preview's "open now" pill once a minute */
  useEffect(() => {
    const t = setInterval(() => setPreviewTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const set = (f) => (e) => {
    setForm((prev) => ({ ...prev, [f]: e.target.value }));
    setServerErrors((s) => ({ ...s, [f]: undefined }));
  };
  const setPhone = (f) => (e) => {
    const v = e.target.value.replace(/[^\d+\s()-]/g, "").slice(0, 16);
    setForm((prev) => ({ ...prev, [f]: v }));
    setServerErrors((s) => ({ ...s, [f]: undefined }));
  };

  /* Booking toggle — ask before turning OFF */
  function requestBookingsOff() {
    if (!form.acceptingBookings) return;
    setConfirmOff(true);
  }
  function doBookingsOff() {
    setForm((f) => ({ ...f, acceptingBookings: false }));
    setConfirmOff(false);
  }

  const toggle = (f) => (checked) => setForm((prev) => ({ ...prev, [f]: checked }));
  const setNested = (group, field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [group]: { ...prev[group], [field]: value } }));
    setServerErrors((prev) => ({ ...prev, [`${group}.${field}`]: undefined }));
  };
  const toggleNested = (group, field) => (checked) => {
    setForm((prev) => ({ ...prev, [group]: { ...prev[group], [field]: checked } }));
    setServerErrors((prev) => ({ ...prev, [`${group}.${field}`]: undefined }));
  };

  function discard() {
    setForm(saved);
    setTouched({});
    setSubmitted(false);
    setServerErrors({});
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);

    const first = Object.keys(errors)[0];
    if (first) {
      const section = first.startsWith("bookingRules.")
        ? "booking-rules"
        : first.startsWith("staffPermissions.")
          ? "staff"
          : first.startsWith("loyalty.") || first.startsWith("promotion.")
            ? "promotions"
            : ["gcashNumber", "gcashAccountName", "gcashQrImageUrl"].includes(first)
              ? "payments"
              : ["schedule", "closures"].includes(first)
                ? "hours"
                : "business";
      setActiveSection(section);
      window.setTimeout(() => {
        const box = document.getElementById("st-" + first);
        if (box) box.focus();
      }, 0);
      toast("Please fix the errors first.", "error");
      return;
    }

    setSaving(true);
    try {
      const result = await saveAdminShopSettings(form);
      setForm(result.settings);
      setSaved(result.settings);
      setUpdatedBy(result.lastUpdatedBy);
      setUpdatedAt(result.lastUpdatedAt);
      setTouched({});
      setSubmitted(false);
      setServerErrors({});
      window.dispatchEvent(new Event("lg-shop-settings-updated"));
      toast("Settings saved.");
    } catch (error) {
      setServerErrors(error.fieldErrors || {});
      toast(error.message || "Unable to save shop settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  function updateSchedule(index, key, value) {
    setForm((prev) => ({
      ...prev,
      schedule: prev.schedule.map((day, dayIndex) =>
        dayIndex === index ? { ...day, [key]: value } : day),
    }));
    setServerErrors((prev) => ({ ...prev, schedule: undefined }));
  }

  function updateClosure(index, key, value) {
    setForm((prev) => ({
      ...prev,
      closures: prev.closures.map((closure, closureIndex) =>
        closureIndex === index ? { ...closure, [key]: value } : closure),
    }));
  }

  if (loading) {
    return <AdminPage title="Shop Settings" subtitle="Loading saved shop settings…">{toastEl}</AdminPage>;
  }
  if (loadError) {
    return (
      <AdminPage title="Shop Settings" subtitle="Business information, hours and booking rules.">
        <div className="ss-load-error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="ad-btn primary small" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
        {toastEl}
      </AdminPage>
    );
  }

  const hoursOk = !errors.schedule;

  return (
    <AdminPage
      title="Shop Settings"
      subtitle="Business information, opening hours and how customers pay."
      showNotifications={false}
    >
      <form
        id="settings-form"
        onSubmit={submit}
        noValidate
        ref={formRef}
        className="ss-form"
        data-active-section={activeSection}
      >
        <fieldset className="ss-fieldset" disabled={saving}>
        <div className={"ss-bookings-banner" + (form.acceptingBookings ? "" : " is-off")}>
          <div className="ss-bookings-banner-copy">
            <span className="ss-bookings-banner-dot" aria-hidden="true" />
            <div>
              <strong>Accepting new bookings</strong>
              <span><PreviewStatus form={form} tick={previewTick} /></span>
            </div>
          </div>
          <Switch
            id="st-acceptingBookings"
            label="Accepting new bookings"
            checked={form.acceptingBookings}
            onChange={(checked) => {
              if (!checked) requestBookingsOff();
              else setForm((current) => ({ ...current, acceptingBookings: true }));
            }}
          />
          {confirmOff && (
            <div className="ss-confirm ss-confirm-banner" role="dialog" aria-label="Turn off bookings">
              <p>Customers won't be able to place new bookings. Turn off?</p>
              <div className="ss-confirm-btns">
                <button type="button" className="ad-btn ghost small" onClick={() => setConfirmOff(false)}>
                  Keep on
                </button>
                <button type="button" className="ad-btn danger solid small" onClick={doBookingsOff}>
                  Turn off
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="ss-layout">

          <nav className="ss-nav" aria-label="Shop settings sections">
            {[
              ["business", "Business"],
              ["hours", "Hours"],
              ["notifications", "Notifications"],
              ["payments", "Payments"],
              ["promotions", "Promotions"],
              ["booking-rules", "Booking rules"],
              ["staff", "Staff permissions"],
            ].map(([section, label]) => (
              <button
                key={section}
                type="button"
                className={"ss-nav-item" + (activeSection === section ? " is-active" : "")}
                aria-current={activeSection === section ? "page" : undefined}
                onClick={() => setActiveSection(section)}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* ═════════ Main settings panel ═════════ */}
          <div className="ss-left">

            {/* ── Business information ─────────── */}
            <section className="ss-card" data-settings-section="business">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#CFF0F7" }} aria-hidden="true">
                  <Icon name="building-store" size={18} style={{ color: "#0E4F6B" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Business information</h2>
                  <p className="ss-card-hint">Customers see this on their app.</p>
                </div>
              </header>

              <div className="ss-fields">
                <div className="ss-field full">
                  <Field id="st-businessName" label="Business name" placeholder="LaundryGo Laundry Shop"
                    error={show("businessName")} maxLength={60} autoComplete="organization"
                    value={form.businessName} onChange={set("businessName")} onBlur={blur("businessName")} />
                </div>
                <div className="ss-field">
                  <Field id="st-phone" label="Mobile number" placeholder="09XX XXX XXXX"
                    inputMode="tel" error={show("phone")} autoComplete="tel"
                    value={form.phone} onChange={setPhone("phone")} onBlur={blur("phone")} />
                </div>
                <div className="ss-field">
                  <Field id="st-email" label="Email" type="email" inputMode="email"
                    autoCapitalize="none" error={show("email")} maxLength={100} autoComplete="email"
                    value={form.email} onChange={set("email")} onBlur={blur("email")} />
                </div>
                <div className="ss-field full">
                  <Field id="st-address" label="Address" placeholder="Street, city"
                    error={show("address")} maxLength={120} autoComplete="street-address"
                    value={form.address} onChange={set("address")} onBlur={blur("address")} />
                </div>
              </div>
            </section>

            {/* ── Operating hours ──────────────── */}
            <section className="ss-card" data-settings-section="hours">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#FEF0D0" }} aria-hidden="true">
                  <Icon name="clock" size={18} style={{ color: "#92400E" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Operating hours</h2>
                  <p className="ss-card-hint">
                    {hoursOk
                      ? "Set the weekly opening hours and planned closures."
                      : errors.schedule}
                  </p>
                </div>
                <button
                  type="button"
                  className="ad-btn ghost small ss-copy-hours"
                  onClick={() => {
                    const monday = form.schedule.find((day) => day.day === "Monday");
                    if (!monday) return;
                    setForm((previous) => ({
                      ...previous,
                      schedule: previous.schedule.map((day) => ({
                        ...day,
                        isClosed: monday.isClosed,
                        opensAt: monday.opensAt,
                        closesAt: monday.closesAt,
                      })),
                    }));
                    setServerErrors((previous) => ({ ...previous, schedule: undefined }));
                  }}
                >
                  Copy Monday to all
                </button>
              </header>

              <div className="ss-schedule-columns" aria-hidden="true">
                <span>Day</span><span>Opens</span><span>Closes</span>
              </div>
              <div className="ss-schedule-list">
                {form.schedule.map((day, index) => (
                  <div className="ss-schedule-day" key={day.day}>
                    <div className="ss-schedule-day-head">
                      <strong>{day.day}</strong>
                      <Switch
                        id={`st-schedule-${day.day}`}
                        label={`Open ${day.day}`}
                        checked={!day.isClosed}
                        onChange={(checked) => updateSchedule(index, "isClosed", !checked)}
                      />
                    </div>
                    {!day.isClosed && (
                      <div className="ss-schedule-times">
                        <div className="ss-field">
                          <label className="ss-sr-only" htmlFor={`st-open-${day.day}`}>Opens {day.day}</label>
                          <input
                            id={`st-open-${day.day}`}
                            className="ss-input"
                            type="time"
                            value={day.opensAt || ""}
                            onChange={(event) => updateSchedule(index, "opensAt", event.target.value)}
                          />
                        </div>
                        <div className="ss-field">
                          <label className="ss-sr-only" htmlFor={`st-close-${day.day}`}>Closes {day.day}</label>
                          <input
                            id={`st-close-${day.day}`}
                            className={"ss-input" + (show("schedule") ? " ss-input-err" : "")}
                            type="time"
                            value={day.closesAt || ""}
                            onChange={(event) => updateSchedule(index, "closesAt", event.target.value)}
                          />
                        </div>
                      </div>
                    )}
                    {day.isClosed && <span className="ss-schedule-closed">Closed</span>}
                  </div>
                ))}
                {show("closures") && <p className="ss-err" role="alert">{show("closures")}</p>}
              </div>
              {show("schedule") && <p className="ss-err" role="alert">{show("schedule")}</p>}

              <div className="ss-closures">
                <div className="ss-subhead">
                  <div>
                    <h3>Planned closures</h3>
                    <p className="ss-card-hint">Add dates when the shop will be closed.</p>
                  </div>
                  <button
                    type="button"
                    className="ad-btn ghost small"
                    onClick={() => setForm((prev) => ({ ...prev, closures: [...prev.closures, { date: "", label: "" }] }))}
                  >
                    Add closure
                  </button>
                </div>
                {form.closures.map((closure, index) => (
                  <div className="ss-closure-row" key={`${closure.date}-${index}`}>
                    <input
                      className="ss-input"
                      type="date"
                      aria-label="Closure date"
                      value={closure.date}
                      onChange={(event) => updateClosure(index, "date", event.target.value)}
                    />
                    <input
                      className="ss-input"
                      type="text"
                      maxLength={100}
                      aria-label="Closure description"
                      placeholder="Reason (optional)"
                      value={closure.label}
                      onChange={(event) => updateClosure(index, "label", event.target.value)}
                    />
                    <button
                      type="button"
                      className="ad-btn ghost small"
                      aria-label="Remove closure"
                      onClick={() => setForm((prev) => ({
                        ...prev,
                        closures: prev.closures.filter((_, closureIndex) => closureIndex !== index),
                      }))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

            </section>

            {/* ── Notifications ─────────────────── */}
            <section className="ss-card" data-settings-section="notifications">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#CCFBF1" }} aria-hidden="true">
                  <Icon name="bell" size={18} style={{ color: "#115E59" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Notifications</h2>
                  <p className="ss-card-hint">Choose which shop events should send alerts.</p>
                </div>
              </header>

              <div className="ss-switch-list">
                <Switch id="st-notifyNewOrder" label="New orders" hint="When a customer places a booking."
                  checked={form.notifyNewOrder} onChange={toggle("notifyNewOrder")} />
                <Switch id="st-notifyPayment" label="Payments" hint="When a payment needs to be confirmed."
                  checked={form.notifyPayment} onChange={toggle("notifyPayment")} />
                <Switch id="st-notifyReady" label="Ready for pickup" hint="When an order is ready for the customer."
                  checked={form.notifyReady} onChange={toggle("notifyReady")} />
              </div>
            </section>

            {/* ── Payment details ──────────────── */}
            <section className="ss-card" data-settings-section="payments">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#D1FAE5" }} aria-hidden="true">
                  <Icon name="wallet" size={18} style={{ color: "#065F46" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Payment details</h2>
                  <p className="ss-card-hint">Leave a box empty if you don't use it.</p>
                </div>
              </header>

              <div className="ss-fields">
                <div className="ss-field">
                  <label className="ss-pay-label gcash" htmlFor="st-gcashNumber">GCash</label>
                  <div className="ss-pay-input-wrap">
                    <input
                      id="st-gcashNumber"
                      type="text"
                      inputMode="tel"
                      placeholder="09XX XXX XXXX"
                      className={"ss-input" + (show("gcashNumber") ? " ss-input-err" : "")}
                      aria-describedby={show("gcashNumber") ? "st-gcashNumber-err" : undefined}
                      value={form.gcashNumber}
                      onChange={setPhone("gcashNumber")}
                      onBlur={blur("gcashNumber")}
                    />
                    {show("gcashNumber") && (
                      <p className="ss-err" id="st-gcashNumber-err" role="alert">{show("gcashNumber")}</p>
                    )}
                  </div>
                </div>
                <div className="ss-field">
                  <label className="ss-label" htmlFor="st-gcashAccountName">GCash account name</label>
                  <input
                    id="st-gcashAccountName"
                    type="text"
                    autoComplete="name"
                    placeholder="Account holder name"
                    className={"ss-input" + (show("gcashAccountName") ? " ss-input-err" : "")}
                    aria-describedby={show("gcashAccountName") ? "st-gcashAccountName-err" : undefined}
                    value={form.gcashAccountName}
                    onChange={set("gcashAccountName")}
                    onBlur={blur("gcashAccountName")}
                  />
                  {show("gcashAccountName") && (
                    <p className="ss-err" id="st-gcashAccountName-err" role="alert">{show("gcashAccountName")}</p>
                  )}
                </div>
                <div className="ss-field">
                  <label className="ss-label" htmlFor="st-gcashQrImageUrl">GCash QR image URL</label>
                  <input
                    id="st-gcashQrImageUrl"
                    type="text"
                    autoComplete="off"
                    maxLength={2048}
                    placeholder="https://example.com/gcash-qr.png"
                    className={"ss-input" + (show("gcashQrImageUrl") ? " ss-input-err" : "")}
                    aria-describedby={show("gcashQrImageUrl") ? "st-gcashQrImageUrl-err" : "st-gcashQrImageUrl-hint"}
                    value={form.gcashQrImageUrl}
                    onChange={set("gcashQrImageUrl")}
                    onBlur={blur("gcashQrImageUrl")}
                  />
                  {show("gcashQrImageUrl") ? (
                    <p className="ss-err" id="st-gcashQrImageUrl-err" role="alert">{show("gcashQrImageUrl")}</p>
                  ) : (
                    <p className="ss-hint" id="st-gcashQrImageUrl-hint">
                      Optional. Use a public HTTPS image URL or a path such as /images/gcash-qr.png.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="ss-card" data-settings-section="promotions">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#CCFBF1" }} aria-hidden="true">
                  <Icon name="gift" size={18} style={{ color: "#115E59" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Promotions and loyalty</h2>
                  <p className="ss-card-hint">Control customer rewards and the active promotion.</p>
                </div>
              </header>
              <div className="ss-switch-list">
                <Switch id="st-loyalty-enabled" label="Loyalty rewards"
                  checked={form.loyalty.enabled} onChange={toggleNested("loyalty", "enabled")} />
              </div>
              <div className="ss-fields ss-settings-fields">
                <div className="ss-field">
                  <label htmlFor="st-loyalty-orders">Orders needed</label>
                  <input id="st-loyalty-orders" className="ss-input" type="number" min="1" step="1"
                    value={form.loyalty.ordersNeeded} onChange={setNested("loyalty", "ordersNeeded")} />
                  {show("loyalty.ordersNeeded") && <p className="ss-err" role="alert">{show("loyalty.ordersNeeded")}</p>}
                </div>
                <div className="ss-field">
                  <label htmlFor="st-loyalty-reward">Reward</label>
                  <input id="st-loyalty-reward" className="ss-input" type="text" maxLength={120}
                    value={form.loyalty.reward} onChange={setNested("loyalty", "reward")} />
                  {show("loyalty.reward") && <p className="ss-err" role="alert">{show("loyalty.reward")}</p>}
                </div>
              </div>

              <div className="ss-subsection">
                <div className="ss-switch-list">
                  <Switch id="st-promotion-enabled" label="Promotion is active"
                    hint="The customer banner appears only within the start and end dates."
                    checked={form.promotion.enabled} onChange={toggleNested("promotion", "enabled")} />
                </div>
                <div className="ss-fields ss-settings-fields">
                  <div className="ss-field">
                    <label htmlFor="st-promotion-title">Title</label>
                    <input id="st-promotion-title" className="ss-input" type="text" maxLength={80}
                      value={form.promotion.title} onChange={setNested("promotion", "title")} />
                    {show("promotion.title") && <p className="ss-err" role="alert">{show("promotion.title")}</p>}
                  </div>
                  <div className="ss-field">
                    <label htmlFor="st-promotion-discount">Discount (%)</label>
                    <input id="st-promotion-discount" className="ss-input" type="number" min="0.01" max="100" step="0.01"
                      value={form.promotion.discountPercent} onChange={setNested("promotion", "discountPercent")} />
                    {show("promotion.discountPercent") && <p className="ss-err" role="alert">{show("promotion.discountPercent")}</p>}
                  </div>
                  <div className="ss-field full">
                    <label htmlFor="st-promotion-description">Description</label>
                    <input id="st-promotion-description" className="ss-input" type="text" maxLength={160}
                      value={form.promotion.description} onChange={setNested("promotion", "description")} />
                  </div>
                  <div className="ss-field">
                    <label htmlFor="st-promotion-starts">Starts on</label>
                    <input id="st-promotion-starts" className="ss-input" type="date"
                      value={form.promotion.startsOn} onChange={setNested("promotion", "startsOn")} />
                    {show("promotion.startsOn") && <p className="ss-err" role="alert">{show("promotion.startsOn")}</p>}
                  </div>
                  <div className="ss-field">
                    <label htmlFor="st-promotion-ends">Ends on</label>
                    <input id="st-promotion-ends" className="ss-input" type="date"
                      value={form.promotion.endsOn} onChange={setNested("promotion", "endsOn")} />
                    {show("promotion.endsOn") && <p className="ss-err" role="alert">{show("promotion.endsOn")}</p>}
                  </div>
                </div>
              </div>
            </section>

            <section className="ss-card" data-settings-section="booking-rules">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#FEF0D0" }} aria-hidden="true">
                  <Icon name="sliders" size={18} style={{ color: "#92400E" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Booking rules</h2>
                  <p className="ss-card-hint">Limits are checked by the booking API.</p>
                </div>
              </header>
              <div className="ss-fields ss-settings-fields">
                <NumberField id="st-orders-per-day" label="Orders per day" min="1" step="1"
                  value={form.bookingRules.ordersPerDay} error={show("bookingRules.ordersPerDay")}
                  onChange={setNested("bookingRules", "ordersPerDay")} />
                <NumberField id="st-max-weight" label="Maximum weight (kg)" min="0.5" max="50" step="0.01"
                  value={form.bookingRules.maximumWeightKg} error={show("bookingRules.maximumWeightKg")}
                  onChange={setNested("bookingRules", "maximumWeightKg")} />
                <NumberField id="st-minimum-order" label="Minimum order (kg)" min="0.5" max="50" step="0.01"
                  value={form.bookingRules.minimumOrderKg} error={show("bookingRules.minimumOrderKg")}
                  onChange={setNested("bookingRules", "minimumOrderKg")} />
                <div className="ss-field">
                  <label htmlFor="st-same-day-cutoff">Same-day cutoff</label>
                  <input id="st-same-day-cutoff" className="ss-input" type="time"
                    value={form.bookingRules.sameDayCutoff}
                    onChange={setNested("bookingRules", "sameDayCutoff")} />
                  {show("bookingRules.sameDayCutoff") && <p className="ss-err" role="alert">{show("bookingRules.sameDayCutoff")}</p>}
                </div>
              </div>
              <div className="ss-switch-list ss-settings-switches">
                <Switch id="st-auto-approve" label="Auto-approve returning customers"
                  hint="Returning customers are automatically marked as received."
                  checked={form.bookingRules.autoApproveReturningCustomers}
                  onChange={toggleNested("bookingRules", "autoApproveReturningCustomers")} />
              </div>
            </section>

            <section className="ss-card" data-settings-section="staff">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#CFF0F7" }} aria-hidden="true">
                  <Icon name="users" size={18} style={{ color: "#0E4F6B" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Staff permissions</h2>
                  <p className="ss-card-hint">Changes are enforced by the API and recorded in the Audit Log.</p>
                </div>
              </header>
              <div className="ss-switch-list">
                <Switch id="st-permission-approve" label="Approve orders"
                  checked={form.staffPermissions.approveOrders}
                  onChange={toggleNested("staffPermissions", "approveOrders")} />
                <Switch id="st-permission-payments" label="Confirm payments"
                  checked={form.staffPermissions.confirmPayments}
                  onChange={toggleNested("staffPermissions", "confirmPayments")} />
                <Switch id="st-permission-prices" label="Edit service prices"
                  checked={form.staffPermissions.editServicePrices}
                  onChange={toggleNested("staffPermissions", "editServicePrices")} />
                <Switch id="st-permission-reports" label="View reports"
                  checked={form.staffPermissions.viewReports}
                  onChange={toggleNested("staffPermissions", "viewReports")} />
              </div>
            </section>

            <section className="ss-card" data-settings-section="business">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#D1FAE5" }} aria-hidden="true">
                  <Icon name="message-square" size={18} style={{ color: "#065F46" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Shop notice</h2>
                  <p className="ss-card-hint">Shown in the customer dashboard's shop information card.</p>
                </div>
              </header>
              <div className="ss-field">
                <label htmlFor="st-shop-notice">Notice <span>{form.shopNotice.length}/160</span></label>
                <textarea id="st-shop-notice" className="ss-input ss-textarea" rows="3" maxLength={160}
                  value={form.shopNotice} onChange={set("shopNotice")} />
                {show("shopNotice") && <p className="ss-err" role="alert">{show("shopNotice")}</p>}
              </div>
            </section>
          </div>

          {/* ═════════ Customer preview ═════════ */}
          <aside className="ss-preview" aria-live="polite" data-settings-section="business">
            <div className="ss-preview-inner">
              <div className="ss-preview-hd">
                <span className="ss-preview-label">Customer preview</span>
                <span className="ss-preview-note">Updates as you type</span>
              </div>

              <div className="ss-preview-panel">
                <div className="ss-preview-card">
                  {/* Shop identity */}
                  <div className="ss-pv-head">
                    <span className="ss-pv-tile" aria-hidden="true">
                      <Icon name="wash-machine" size={22} />
                    </span>
                    <div className="ss-pv-id">
                      <span className="ss-pv-name">
                        {form.businessName || "Your shop name"}
                      </span>
                      <PreviewStatus form={form} tick={previewTick} />
                    </div>
                  </div>

                  {/* Info rows */}
                  <ul className="ss-pv-rows">
                    {getTodaySchedule(form.schedule) && (
                      <li>
                        <Icon name="clock" size={15} />
                        <span>{formatSchedule(getTodaySchedule(form.schedule))}</span>
                      </li>
                    )}
                    {form.address && (
                      <li>
                        <Icon name="map-pin" size={15} />
                        <span>{form.address}</span>
                      </li>
                    )}
                    {form.phone && (
                      <li>
                        <Icon name="phone" size={15} />
                        <span>{form.phone}</span>
                      </li>
                    )}
                    {form.email && (
                      <li>
                        <Icon name="envelope" size={15} />
                        <span>{form.email}</span>
                      </li>
                    )}
                  </ul>

                  {/* Pay-with chips */}
                  <div className="ss-pv-pay">
                    <span className="ss-pv-pay-label">Pay with</span>
                    <div className="ss-pv-chips">
                      <span className="ss-chip cash">Cash</span>
                      {form.gcashNumber && <span className="ss-chip gcash">GCash</span>}
                    </div>
                  </div>
                  {form.shopNotice && (
                    <div className="ss-pv-notice">{form.shopNotice}</div>
                  )}
                  {isPromotionActive(form.promotion) && (
                    <div className="ss-pv-promo">
                      <strong>{form.promotion.title}</strong>
                      <span>
                        {form.promotion.discountPercent}% off
                        {form.promotion.description ? ` · ${form.promotion.description}` : ""}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <p className="ss-last-updated">
                {updatedBy && updatedAt
                  ? `Last updated by ${updatedBy}, ${new Date(updatedAt).toLocaleString()}`
                  : "No settings changes have been logged yet."}
              </p>
            </div>
          </aside>
        </div>
        </fieldset>

        {/* ═════════ Save bar ═════════ */}
        {dirty && (
          <div className="ss-savebar" role="region" aria-label="Unsaved changes">
            <span className="ss-savebar-dot" aria-hidden="true" />
            <span className="ss-savebar-text">You have unsaved changes</span>
            <div className="ss-savebar-btns">
              <button type="button" className="ad-btn ghost small" onClick={discard} disabled={saving}>
                Discard
              </button>
              <button type="submit" className="ad-btn primary small" disabled={saving}>
                {saving ? (
                  <>
                    <Icon name="spinner" size={14} className="ss-spin" /> Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </button>
            </div>
          </div>
        )}
      </form>

      {toastEl}
    </AdminPage>
  );
}

/* ── Status pill computed from current (unsaved) form ── */
function PreviewStatus({ form, tick }) {
  void tick; // re-render trigger
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const schedule = getTodaySchedule(form.schedule);
  const [oh, om] = (schedule?.opensAt || "0:0").split(":").map(Number);
  const [ch, cm] = (schedule?.closesAt || "0:0").split(":").map(Number);
  const openMin = (oh || 0) * 60 + (om || 0);
  const closeMin = (ch || 0) * 60 + (cm || 0);

  let pill;
  if (!form.acceptingBookings) {
    pill = { cls: "off",   text: "Not accepting bookings" };
  } else if (!schedule || schedule.isClosed) {
    pill = { cls: "closed", text: "Closed today" };
  } else if (nowMin >= openMin && nowMin < closeMin) {
    pill = { cls: "open",  text: "Open now - Accepting bookings" };
  } else {
    pill = { cls: "closed", text: "Closed - Opens at " + fmtTime(schedule.opensAt) };
  }
  return (
    <span className={"ss-pv-status " + pill.cls}>
      <span className="ss-pv-status-dot" aria-hidden="true" />
      {pill.text}
    </span>
  );
}

/* ---------- Settings switch ---------- */
function Switch({ id, label, hint, checked, onChange }) {
  return (
    <div className="ss-switch-row">
      <div className="ss-bookings-text">
        <span className="ss-bookings-title">{label}</span>
        {hint && <span className="ss-bookings-desc">{hint}</span>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={!!checked}
        aria-label={label}
        className={"ss-toggle" + (checked ? " ss-toggle-on" : "")}
        onClick={() => onChange(!checked)}
      >
        <span className="ss-toggle-knob" aria-hidden="true" />
      </button>
    </div>
  );
}

function NumberField({ id, label, min, max, step, value, error, onChange }) {
  return (
    <div className="ss-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className={"ss-input" + (error ? " ss-input-err" : "")}
        type="number" min={min} max={max} step={step} value={value} onChange={onChange} />
      {error && <p className="ss-err" role="alert">{error}</p>}
    </div>
  );
}

function validateForm(form) {
  const errors = {};
  const phone = String(form.phone || "").replace(/[\s()-]/g, "").replace(/^\+63/, "0");
  if (String(form.businessName || "").trim().length < 2 || form.businessName.trim().length > 60)
    errors.businessName = "Enter a name with 2 to 60 characters.";
  if (!/^09\d{9}$/.test(phone)) errors.phone = "Enter a valid mobile number (09XX XXX XXXX).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email || "").trim()))
    errors.email = "Enter a valid email address.";
  if (String(form.address || "").trim().length < 5 || form.address.trim().length > 120)
    errors.address = "Enter an address with 5 to 120 characters.";
  if (form.gcashNumber && !/^09\d{9}$/.test(String(form.gcashNumber).replace(/[\s()-]/g, "").replace(/^\+63/, "0")))
    errors.gcashNumber = "Enter a valid Philippine mobile number.";
  if (form.gcashNumber && !String(form.gcashAccountName || "").trim())
    errors.gcashAccountName = "Enter the GCash account name.";
  if (String(form.gcashAccountName || "").length > 120)
    errors.gcashAccountName = "GCash account name must be 120 characters or fewer.";
  if (!form.gcashNumber && String(form.gcashAccountName || "").trim())
    errors.gcashNumber = "Enter a GCash number for this account name.";
  const gcashQrImageUrl = String(form.gcashQrImageUrl || "").trim();
  if (gcashQrImageUrl.length > 2048
    || (gcashQrImageUrl && !(/^https?:\/\/\S+$/i.test(gcashQrImageUrl)
      || (gcashQrImageUrl.startsWith("/") && !gcashQrImageUrl.startsWith("//")))))
    errors.gcashQrImageUrl = "Enter an HTTP(S) image URL or a site-relative image path.";
  if (String(form.shopNotice || "").length > 160)
    errors.shopNotice = "Shop notice must be 160 characters or fewer.";

  const days = new Set();
  for (const day of form.schedule) {
    if (!day.day || days.has(day.day.toLowerCase())) {
      errors.schedule = "Set a unique schedule for every weekday.";
      break;
    }
    days.add(day.day.toLowerCase());
    if (!day.isClosed && (
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(day.opensAt || "")
      || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(day.closesAt || "")
      || day.closesAt <= day.opensAt
    )) {
      errors.schedule = `${day.day} must close after it opens.`;
      break;
    }
  }
  if (days.size !== 7) errors.schedule = "Set a schedule for all seven days.";
  const closureDates = form.closures.map((closure) => closure.date).filter(Boolean);
  if (closureDates.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date)) || new Set(closureDates).size !== closureDates.length)
    errors.closures = "Each closure needs a unique valid date.";

  const positiveFields = [
    ["bookingRules.ordersPerDay", form.bookingRules.ordersPerDay, true],
    ["bookingRules.maximumWeightKg", form.bookingRules.maximumWeightKg, true],
    ["bookingRules.minimumOrderKg", form.bookingRules.minimumOrderKg, true],
  ];
  for (const [field, value, optional] of positiveFields) {
    if (value === "" && optional) continue;
    if (!Number.isFinite(Number(value)) || Number(value) <= 0)
      errors[field] = "Enter a number greater than 0.";
  }
  if (Number(form.bookingRules.maximumWeightKg) > 50)
    errors["bookingRules.maximumWeightKg"] = "Maximum weight cannot exceed 50 kg.";
  if (Number(form.bookingRules.minimumOrderKg) < 0.5)
    errors["bookingRules.minimumOrderKg"] = "Minimum order must be at least 0.5 kg.";
  if (Number(form.bookingRules.minimumOrderKg) > Number(form.bookingRules.maximumWeightKg))
    errors["bookingRules.maximumWeightKg"] = "Maximum weight must be at least the minimum order.";
  if (form.loyalty.enabled) {
    if (!Number.isInteger(Number(form.loyalty.ordersNeeded)) || Number(form.loyalty.ordersNeeded) <= 0)
      errors["loyalty.ordersNeeded"] = "Orders needed must be a whole number greater than 0.";
    if (!String(form.loyalty.reward || "").trim())
      errors["loyalty.reward"] = "Enter the loyalty reward.";
  }
  if (form.promotion.enabled) {
    if (!String(form.promotion.title || "").trim())
      errors["promotion.title"] = "Enter a promotion title.";
    if (!Number.isFinite(Number(form.promotion.discountPercent)) || Number(form.promotion.discountPercent) <= 0 || Number(form.promotion.discountPercent) > 100)
      errors["promotion.discountPercent"] = "Enter a discount from 0.01 to 100%.";
    if (!form.promotion.startsOn || !form.promotion.endsOn)
      errors["promotion.startsOn"] = "Enter the promotion start and end dates.";
    else if (form.promotion.endsOn < form.promotion.startsOn)
      errors["promotion.endsOn"] = "End date must be on or after the start date.";
  }
  if (form.bookingRules.sameDayCutoff && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.bookingRules.sameDayCutoff))
    errors["bookingRules.sameDayCutoff"] = "Enter a valid cutoff time.";
  return errors;
}

function getTodaySchedule(schedule) {
  return schedule?.find((day) => {
    const weekday = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })).getDay();
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekday] === day.day;
  });
}

function formatSchedule(schedule) {
  if (schedule.isClosed) return "Closed today";
  return `${fmtTime(schedule.opensAt)} - ${fmtTime(schedule.closesAt)}`;
}

function isPromotionActive(promotion) {
  const today = new Date().toLocaleDateString("en-CA");
  return promotion.enabled && promotion.startsOn && promotion.endsOn
    && promotion.startsOn <= today && promotion.endsOn >= today;
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC (unchanged)                       ║
   ╚═══════════════════════════════════════════════════╝ */

// "19:00" becomes "7:00 PM"
function fmtTime(value) {
  const [h, m] = (value || "").split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "—";
  return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
}
