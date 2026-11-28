import { useEffect, useMemo, useRef, useState } from "react";
import { AdminPage, Field, Icon, useStore, useToastState } from "./AdminUI";
import { getSettings, saveSettings, validateSettingsForm } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  Shop Settings: business information, hours,      ║
   ║  payment details + live customer preview          ║
   ╚═══════════════════════════════════════════════════╝ */

const KEY_FIELDS = ["businessName","phone","email","address","open","close",
  "acceptingBookings","gcashNumber","mayaNumber",
  "notifyNewOrder","notifyPayment","notifyReady"];

export default function ShopSettings() {
  const saved = useStore(getSettings);
  const [toastEl, toast] = useToastState();

  const [form, setForm]         = useState(saved);
  const [touched, setTouched]   = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving]     = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [previewTick, setPreviewTick] = useState(0);
  const formRef = useRef(null);

  /* Errors from the same validator as before */
  const errors = useMemo(() => validateSettingsForm(form), [form]);
  const dirty  = KEY_FIELDS.some((k) => form[k] !== saved[k]);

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

  const toggle = (f) => (e) => setForm((prev) => ({ ...prev, [f]: e.target.checked }));

  function discard() {
    setForm(saved);
    setTouched({});
    setSubmitted(false);
    setServerErrors({});
  }

  function submit(e) {
    e.preventDefault();
    setSubmitted(true);

    const first = Object.keys(errors)[0];
    if (first) {
      const box = document.getElementById("st-" + first);
      if (box) box.focus();
      toast("Please fix the errors first.", "error");
      return;
    }

    setSaving(true);
    const result = saveSettings(form);
    setSaving(false);
    if (!result.ok) {
      setServerErrors(result.errors || {});
      toast(result.error || "Please fix the errors first.", "error");
      return;
    }
    setForm(getSettings());
    setTouched({});
    setSubmitted(false);
    toast("Settings saved.");
  }

  const hoursOk = !errors.open && !errors.close;

  return (
    <AdminPage
      title="Shop Settings"
      subtitle="Business information, opening hours and how customers pay."
    >
      <form
        id="settings-form"
        onSubmit={submit}
        noValidate
        ref={formRef}
        className="ss-form"
      >
        <div className="ss-layout">

          {/* ═════════ LEFT: form cards ═════════ */}
          <div className="ss-left">

            {/* ── Business information ─────────── */}
            <section className="ss-card">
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
            <section className="ss-card">
              <header className="ss-card-head">
                <span className="ss-head-tile" style={{ background: "#FEF0D0" }} aria-hidden="true">
                  <Icon name="clock" size={18} style={{ color: "#92400E" }} />
                </span>
                <div>
                  <h2 className="ss-card-title">Operating hours</h2>
                  <p className="ss-card-hint">
                    {hoursOk
                      ? "Customers can drop off from " + fmtTime(form.open) + " to " + fmtTime(form.close) + "."
                      : "Choose the opening and closing time."}
                  </p>
                </div>
              </header>

              <div className="ss-fields">
                <div className="ss-field">
                  <Field id="st-open" label="Opens at" type="time"
                    error={show("open")} value={form.open}
                    onChange={set("open")} onBlur={blur("open")} />
                </div>
                <div className="ss-field">
                  <Field id="st-close" label="Closes at" type="time"
                    error={show("close")} value={form.close}
                    onChange={set("close")} onBlur={blur("close")} />
                </div>
              </div>

              {/* Accepting bookings — tinted row with real toggle */}
              <div className="ss-bookings-row">
                <div className="ss-bookings-text">
                  <span className="ss-bookings-title">Accepting new bookings</span>
                  <span className="ss-bookings-desc">Turn this off when the shop is full or closed.</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!!form.acceptingBookings}
                  aria-label="Accepting new bookings"
                  className={"ss-toggle" + (form.acceptingBookings ? " ss-toggle-on" : "")}
                  onClick={() => {
                    if (form.acceptingBookings) setConfirmOff(true);
                    else setForm((f) => ({ ...f, acceptingBookings: true }));
                  }}
                >
                  <span className="ss-toggle-knob" aria-hidden="true" />
                </button>
              </div>

              {/* Confirmation popover for turning OFF */}
              {confirmOff && (
                <div className="ss-confirm" role="dialog" aria-label="Turn off bookings">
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

              {/* Notification switches (kept) */}
              <div className="ss-notif-block">
                <h3 className="ss-subtitle">Notifications</h3>
                <Switch id="st-notifyNewOrder" label="New orders" hint="When a customer places a booking."
                  checked={form.notifyNewOrder} onChange={toggle("notifyNewOrder")} />
                <Switch id="st-notifyPayment" label="Payments" hint="When a payment needs to be confirmed."
                  checked={form.notifyPayment} onChange={toggle("notifyPayment")} />
                <Switch id="st-notifyReady" label="Ready for pickup" hint="When an order is ready for the customer."
                  checked={form.notifyReady} onChange={toggle("notifyReady")} />
              </div>
            </section>

            {/* ── Payment details ──────────────── */}
            <section className="ss-card">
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
                  <label className="ss-pay-label maya" htmlFor="st-mayaNumber">Maya</label>
                  <div className="ss-pay-input-wrap">
                    <input
                      id="st-mayaNumber"
                      type="text"
                      inputMode="tel"
                      placeholder="09XX XXX XXXX"
                      className={"ss-input" + (show("mayaNumber") ? " ss-input-err" : "")}
                      aria-describedby={show("mayaNumber") ? "st-mayaNumber-err" : undefined}
                      value={form.mayaNumber}
                      onChange={setPhone("mayaNumber")}
                      onBlur={blur("mayaNumber")}
                    />
                    {show("mayaNumber") && (
                      <p className="ss-err" id="st-mayaNumber-err" role="alert">{show("mayaNumber")}</p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ═════════ RIGHT: customer preview ═════════ */}
          <aside className="ss-preview" aria-live="polite">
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
                    {form.open && form.close && (
                      <li>
                        <Icon name="clock" size={15} />
                        <span>{fmtTime(form.open)} - {fmtTime(form.close)}</span>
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
                      {form.mayaNumber && <span className="ss-chip maya">Maya</span>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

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
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = (form.open || "0:0").split(":").map(Number);
  const [ch, cm] = (form.close || "0:0").split(":").map(Number);
  const openMin = (oh || 0) * 60 + (om || 0);
  const closeMin = (ch || 0) * 60 + (cm || 0);

  let pill;
  if (!form.acceptingBookings) {
    pill = { cls: "off",   text: "Not accepting bookings" };
  } else if (nowMin >= openMin && nowMin < closeMin) {
    pill = { cls: "open",  text: "Open now - Accepting bookings" };
  } else {
    pill = { cls: "closed", text: "Closed - Opens at " + fmtTime(form.open) };
  }
  return (
    <span className={"ss-pv-status " + pill.cls}>
      <span className="ss-pv-status-dot" aria-hidden="true" />
      {pill.text}
    </span>
  );
}

/* ---------- On / off switch (kept for notifications) ---------- */
function Switch({ id, label, hint, checked, onChange }) {
  return (
    <label className="ad-switch" htmlFor={id}>
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input id={id} type="checkbox" role="switch" checked={!!checked} onChange={onChange} />
      <i aria-hidden="true" />
    </label>
  );
}

function doNothing() {}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC (unchanged)                       ║
   ╚═══════════════════════════════════════════════════╝ */

// "19:00" becomes "7:00 PM"
function fmtTime(value) {
  const [h, m] = (value || "").split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "—";
  return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
}
