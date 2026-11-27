import { useEffect, useMemo, useState } from "react";
import { AdminPage, Field, useStore, useToastState } from "./AdminUI";
import { getSettings, saveSettings, validateSettingsForm } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Shop Settings: business information, hours,      ║
   ║  payment details and notifications                ║
   ╚═══════════════════════════════════════════════════╝ */

export default function ShopSettings() {
  const saved = useStore(getSettings);
  const [toastEl, toast] = useToastState();

  const [form, setForm] = useState(saved);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  // All checks run here, every time the person types
  const errors = useMemo(() => validateSettingsForm(form), [form]);
  const dirty = Object.keys(saved).some((k) => form[k] !== saved[k]);

  const show = (field) => ((touched[field] || submitted) && errors[field]) || serverErrors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  // Warn the person if they try to leave with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setServerErrors((s) => ({ ...s, [field]: undefined }));
  };

  // Phone boxes only accept digits, +, spaces, brackets and dashes
  const setPhone = (field) => (e) => {
    const value = e.target.value.replace(/[^\d+\s()-]/g, "").slice(0, 16);
    setForm((f) => ({ ...f, [field]: value }));
    setServerErrors((s) => ({ ...s, [field]: undefined }));
  };

  const toggle = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.checked }));

  function cancel() {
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

    const result = saveSettings(form);
    if (!result.ok) {
      setServerErrors(result.errors || {});
      toast(result.error || "Please fix the errors first.", "error");
      return;
    }
    setForm(getSettings()); // shows the cleaned-up values (for example, phone numbers)
    setTouched({});
    setSubmitted(false);
    toast("Settings saved.");
  }

  const hoursOk = !errors.open && !errors.close;

  return (
    <AdminPage title="Shop Settings" subtitle="Business information, opening hours and how customers pay.">
      <form onSubmit={submit} noValidate className="ad-settings">
        {/* Business information */}
        <section className="ad-card">
          <h2>Business information</h2>
          <p className="ad-section-hint">Customers see this on their app.</p>
          <div className="ad-form-grid">
            <div className="full">
              <Field id="st-businessName" label="Business name" error={show("businessName")} maxLength={60} autoComplete="organization" value={form.businessName} onChange={set("businessName")} onBlur={blur("businessName")} />
            </div>
            <Field id="st-phone" label="Mobile number" placeholder="09XX XXX XXXX" inputMode="tel" error={show("phone")} autoComplete="tel" value={form.phone} onChange={setPhone("phone")} onBlur={blur("phone")} />
            <Field id="st-email" label="Email" type="email" inputMode="email" autoCapitalize="none" error={show("email")} maxLength={100} autoComplete="email" value={form.email} onChange={set("email")} onBlur={blur("email")} />
            <div className="full">
              <Field id="st-address" label="Address" error={show("address")} maxLength={120} autoComplete="street-address" value={form.address} onChange={set("address")} onBlur={blur("address")} />
            </div>
          </div>
        </section>

        {/* Operating hours */}
        <section className="ad-card">
          <h2>Operating hours</h2>
          <p className="ad-section-hint">{hoursOk ? "Customers can drop off from " + fmtTime(form.open) + " to " + fmtTime(form.close) + "." : "Choose the opening and closing time."}</p>
          <div className="ad-form-grid">
            <Field id="st-open" label="Opens at" type="time" error={show("open")} value={form.open} onChange={set("open")} onBlur={blur("open")} />
            <Field id="st-close" label="Closes at" type="time" error={show("close")} value={form.close} onChange={set("close")} onBlur={blur("close")} />
          </div>
          <Switch id="st-accepting" label="Accepting new bookings" hint="Turn this off when the shop is full or closed." checked={form.acceptingBookings} onChange={toggle("acceptingBookings")} />
        </section>

        {/* Payment details */}
        <section className="ad-card">
          <h2>Payment details</h2>
          <p className="ad-section-hint">Customers send their GCash or Maya payment to these numbers. Leave a box empty if you do not use it.</p>
          <div className="ad-form-grid">
            <Field id="st-gcashNumber" label="GCash number" placeholder="09XX XXX XXXX" inputMode="tel" error={show("gcashNumber")} value={form.gcashNumber} onChange={setPhone("gcashNumber")} onBlur={blur("gcashNumber")} />
            <Field id="st-mayaNumber" label="Maya number" placeholder="09XX XXX XXXX" inputMode="tel" error={show("mayaNumber")} value={form.mayaNumber} onChange={setPhone("mayaNumber")} onBlur={blur("mayaNumber")} />
          </div>
        </section>

        {/* Notifications */}
        <section className="ad-card">
          <h2>Notification settings</h2>
          <p className="ad-section-hint">Choose what you want to be told about.</p>
          <Switch id="st-notifyNewOrder" label="New orders" hint="When a customer places a booking." checked={form.notifyNewOrder} onChange={toggle("notifyNewOrder")} />
          <Switch id="st-notifyPayment" label="Payments" hint="When a payment needs to be confirmed." checked={form.notifyPayment} onChange={toggle("notifyPayment")} />
          <Switch id="st-notifyReady" label="Ready for pickup" hint="When an order is ready for the customer." checked={form.notifyReady} onChange={toggle("notifyReady")} />
        </section>

        {/* Save bar */}
        {dirty && (
          <div className="ad-savebar" role="region" aria-label="Unsaved changes">
            <span>You have unsaved changes.</span>
            <div className="ad-btn-row" style={{ margin: 0 }}>
              <button type="button" className="ad-btn ghost small" onClick={cancel}>
                Cancel
              </button>
              <button type="submit" className="ad-btn primary small">
                Save changes
              </button>
            </div>
          </div>
        )}
      </form>

      {toastEl}
    </AdminPage>
  );
}

/* ---------- On / off switch ---------- */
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

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

// "19:00" becomes "7:00 PM"
function fmtTime(value) {
  const [h, m] = (value || "").split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "—";
  return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
}
