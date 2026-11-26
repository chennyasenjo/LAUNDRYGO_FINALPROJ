import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

/* =====================================================================
   CustomerOrders.jsx  –  LaundryGo "Book Laundry" (5 steps in one component)
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Route:  <Route path="/book" element={<Booking />} />
   On submit it goes to /orders and passes the new booking in router
   state (MyOrders.jsx picks it up and adds it as "Pending Approval").

   Photos: set `image` on each service (e.g. "/images/wash-fold.jpg").
   Without one, a colored placeholder with the emoji is shown.
   ===================================================================== */

const STEPS = ["Service", "Schedule", "Details", "Payment", "Summary"];

const NEXT_LABEL = [
  "NEXT: CHOOSE SCHEDULE",
  "NEXT: LAUNDRY DETAILS",
  "NEXT: SELECT PAYMENT METHOD",
  "NEXT: REVIEW BOOKING",
  "SUBMIT BOOKING",
];

const SERVICES = [
  { id: "wash-dry-fold", name: "Wash, Dry & Fold", price: 30, eta: "24 hours", emoji: "✨", image: "", tint: "linear-gradient(135deg,#f9c5d1,#8fb8e8)", desc: "Everyday clothes washed, dried, and neatly folded." },
  { id: "wash-dry-press", name: "Wash, Dry & Press", price: 50, eta: "24–48 hours", emoji: "👔", image: "", tint: "linear-gradient(135deg,#a9b8d6,#5f7fb0)", desc: "Clothes washed, dried, and pressed for a ready-to-wear finish." },
  { id: "heavy-laundry", name: "Heavy Laundry", price: 40, eta: "24–48 hours", emoji: "🛏️", image: "", tint: "linear-gradient(135deg,#9aa5ae,#4b5963)", desc: "For bedsheets, towels, tablecloths, and other household laundry." },
  { id: "comforter-curtains", name: "Comforter & Curtains", price: 70, eta: "", emoji: "🧺", image: "", tint: "linear-gradient(135deg,#8cc7d9,#3f8fb0)", desc: "Special care for bulky bedding and curtains." },
];

const TIME_SLOTS = ["8:00 AM", "10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM"];

const ADDONS = [
  { id: "downy", name: "Fabric Conditioner / Downy", price: 15 },
  { id: "rinse", name: "Extra Rinse", price: 10 },
  { id: "stain", name: "Stain Treatment", price: 20 },
];

const PAYMENTS = [
  { id: "cash", emoji: "💰", label: "Cash", title: "💰 Pay with cash.", desc: "The final amount will be shown once your laundry has been weighed, and payment will be collected when you pick up your laundry." },
  { id: "gcash", emoji: "📱", label: "GCash", title: "📱 Pay via GCash.", desc: "You'll receive a payment link or QR code once your laundry has been weighed. Payment must be completed before pickup." },
  { id: "maya", emoji: "💚", label: "Maya", title: "💚 Pay via Maya.", desc: "You'll receive a payment link or QR code once your laundry has been weighed. Payment must be completed before pickup." },
];

const MIN_WEIGHT = 3;
const peso = (n) => `₱${Number(n).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

/* Next 15 days, starting today */
const buildDays = () =>
  Array.from({ length: 15 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return {
      key,
      wd: d.toLocaleDateString("en-US", { weekday: "short" }),
      day: d.getDate(),
      label: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    };
  });

const Check = ({ size = 12, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

export default function CustomerOrders() {
  const navigate = useNavigate();
  const days = useMemo(buildDays, []);

  const [step, setStep] = useState(0); // 0–4
  const [form, setForm] = useState({
    serviceId: "",
    date: "",
    time: "",
    weight: MIN_WEIGHT,
    bags: null,
    notes: "",
    addons: [],
    payment: "",
  });

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const toggleAddon = (id) =>
    setForm((f) => ({
      ...f,
      addons: f.addons.includes(id) ? f.addons.filter((a) => a !== id) : [...f.addons, id],
    }));

  // Scroll to top whenever the step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  /* ---------- Derived values ---------- */
  const service = SERVICES.find((s) => s.id === form.serviceId);
  const dateObj = days.find((d) => d.key === form.date);
  const payment = PAYMENTS.find((p) => p.id === form.payment);
  const chosenAddons = ADDONS.filter((a) => form.addons.includes(a.id));

  const { base, addonsTotal, total } = useMemo(() => {
    const b = service ? service.price * form.weight : 0;
    const a = chosenAddons.reduce((sum, x) => sum + x.price, 0);
    return { base: b, addonsTotal: a, total: b + a };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, form.weight, form.addons]);

  const canNext = [
    !!form.serviceId,
    !!form.date && !!form.time,
    form.weight >= MIN_WEIGHT,
    !!form.payment,
    true,
  ][step];

  /* ---------- Navigation ---------- */
  const back = () => (step === 0 ? navigate("/services") : setStep((s) => s - 1));

  const next = () => {
    if (!canNext) return;
    if (step < 4) return setStep((s) => s + 1);
    submit();
  };

  const submit = () => {
    // TODO: send to your API, e.g. const { id } = await api.createBooking(form);
    const id = `LG-${String(Date.now()).slice(-4)}`;
    navigate("/orders", {
      state: {
        newBooking: {
          id,
          price: `~${peso(total)}`,
          details: `~${form.weight} kg · ${service.name}`,
          status: "Pending Approval",
          statusClass: "pending",
          completed: false,
        },
      },
    });
  };

  const paymentNote = payment
    ? payment.id === "cash"
      ? "Payment in cash will be collected when you pick up your laundry."
      : `Payment via ${payment.label} will be collected after the final amount is confirmed.`
    : "Payment will be collected after the final amount is confirmed.";

  return (
    <>
      <style>{css}</style>

      <div className="bk-app">
        {/* Header */}
        <header className="bk-header">
          <div className="bk-header-inner">
            <div className="bk-header-top">
              <button type="button" className="bk-back" aria-label="Go back" onClick={back}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button type="button" className="bk-avatar" aria-label="Profile" onClick={() => navigate("/profile")}>MS</button>
            </div>
            <h1 className="bk-title">Book Laundry</h1>
            <p className="bk-sub">Step {step + 1} of 5 — {STEPS[step]}</p>
          </div>
        </header>

        <main className="bk-content">
          {/* Stepper */}
          <ol className="bk-stepper" aria-label="Booking progress">
            {STEPS.map((label, i) => {
              const st = i < step ? "done" : i === step ? "current" : "todo";
              return (
                <li key={label} className={`bk-stepper-item ${st}`} aria-current={st === "current" ? "step" : undefined}>
                  <span className="bk-stepper-circle">{st === "done" ? <Check size={13} color="#fff" /> : i + 1}</span>
                  <span className="bk-stepper-label">{label}</span>
                </li>
              );
            })}
          </ol>

          {/* ---------------- STEP 1: SERVICE ---------------- */}
          {step === 0 && (
            <section>
              <h2 className="bk-heading">Select a Service</h2>
              <div className="bk-svc-grid" role="radiogroup" aria-label="Services">
                {SERVICES.map((s) => {
                  const on = form.serviceId === s.id;
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      key={s.id}
                      className={`bk-svc${on ? " selected" : ""}`}
                      onClick={() => update("serviceId", s.id)}
                    >
                      <span
                        className="bk-svc-photo"
                        style={s.image ? { backgroundImage: `url(${s.image})` } : { background: s.tint }}
                      >
                        {!s.image && <span className="bk-svc-emoji">{s.emoji}</span>}
                      </span>
                      <span className="bk-svc-body">
                        <span className="bk-svc-name">{s.name}</span>
                        <span className="bk-svc-desc">{s.desc}</span>
                        <span className="bk-svc-price">{peso(s.price)}/kg</span>
                      </span>
                      <span className="bk-radio">{on && <span className="bk-radio-dot" />}</span>
                    </button>
                  );
                })}
              </div>

              <div className="bk-selbox" aria-live="polite">
                <p className="bk-selbox-small">{service ? "Selected service" : "No service selected yet"}</p>
                <p className="bk-selbox-title">{service ? service.name : "Choose a service"}</p>
                <p className="bk-selbox-text">
                  {service
                    ? `${peso(service.price)}/kg${service.eta ? ` · Est. ${service.eta}` : ""}`
                    : "Pricing will appear here after selection"}
                </p>
              </div>
            </section>
          )}

          {/* ---------------- STEP 2: SCHEDULE ---------------- */}
          {step === 1 && (
            <section>
              <h2 className="bk-heading">Drop-off Schedule</h2>
              <p className="bk-lead">LaundryGo is drop-off only. Select your preferred date and time.</p>

              <h3 className="bk-label">Select Date</h3>
              <div className="bk-dates" role="radiogroup" aria-label="Drop-off date">
                {days.map((d) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.date === d.key}
                    key={d.key}
                    className={`bk-date${form.date === d.key ? " selected" : ""}`}
                    onClick={() => update("date", d.key)}
                  >
                    <span className="bk-date-wd">{d.wd}</span>
                    <span className="bk-date-num">{d.day}</span>
                  </button>
                ))}
              </div>

              <h3 className="bk-label">Select Time Slot</h3>
              <div className="bk-times" role="radiogroup" aria-label="Time slot">
                {TIME_SLOTS.map((t) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.time === t}
                    key={t}
                    className={`bk-time${form.time === t ? " selected" : ""}`}
                    onClick={() => update("time", t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ---------------- STEP 3: DETAILS ---------------- */}
          {step === 2 && (
            <section>
              <h2 className="bk-heading">Laundry Details</h2>
              <div className="bk-two">
                <div className="bk-stack">
                  <div className="bk-card">
                    <h3 className="bk-label flat">Estimated Laundry Weight (kg)</h3>
                    <div className="bk-counter">
                      <button type="button" aria-label="Decrease weight" disabled={form.weight <= MIN_WEIGHT} onClick={() => update("weight", Math.max(MIN_WEIGHT, form.weight - 0.5))}>−</button>
                      <output aria-live="polite">{form.weight}</output>
                      <button type="button" aria-label="Increase weight" onClick={() => update("weight", form.weight + 0.5)}>+</button>
                    </div>
                    <p className="bk-hint">Minimum {MIN_WEIGHT} kg charge applies. Actual price set after weighing.</p>
                  </div>

                  <div className="bk-card">
                    <h3 className="bk-label flat">Number of Bags / Items (optional)</h3>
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
                    <h3 className="bk-label flat">Optional Add-ons</h3>
                    <div className="bk-addons">
                      {ADDONS.map((a) => {
                        const on = form.addons.includes(a.id);
                        return (
                          <button type="button" role="checkbox" aria-checked={on} key={a.id} className={`bk-addon${on ? " selected" : ""}`} onClick={() => toggleAddon(a.id)}>
                            <span className="bk-check">{on && <Check size={12} color="#fff" />}</span>
                            <span className="bk-addon-name">{a.name}</span>
                            <span className="bk-addon-price">{peso(a.price)}/load</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bk-card bk-totals">
                    <div className="bk-line">
                      <span>Base ({form.weight} kg × {peso(service?.price ?? 0)}/kg)</span>
                      <b>{peso(base)}</b>
                    </div>
                    <div className="bk-line">
                      <span>Add-ons</span>
                      <b>+{peso(addonsTotal)}</b>
                    </div>
                    <div className="bk-line total">
                      <span>Estimated Total</span>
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
            <section>
              <h2 className="bk-heading">Preferred Payment Method</h2>
              <div className="bk-note" role="note">
                <span className="bk-note-icon" aria-hidden="true">💡</span>
                <div>
                  <p className="bk-note-title">For reference only</p>
                  <p className="bk-note-text">
                    You are selecting your preferred payment method. No payment is collected now. The final amount will be calculated after your laundry is weighed by our staff.
                  </p>
                </div>
              </div>

              <div className="bk-pay-list" role="radiogroup" aria-label="Payment method">
                {PAYMENTS.map((p) => {
                  const on = form.payment === p.id;
                  return (
                    <button type="button" role="radio" aria-checked={on} key={p.id} className={`bk-pay${on ? " selected" : ""}`} onClick={() => update("payment", p.id)}>
                      <span className="bk-pay-icon" aria-hidden="true">{p.emoji}</span>
                      <span className="bk-pay-body">
                        <span className="bk-pay-title">{p.title}</span>
                        <span className="bk-pay-desc">{p.desc}</span>
                      </span>
                      <span className="bk-radio">{on && <span className="bk-radio-dot" />}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* ---------------- STEP 5: SUMMARY ---------------- */}
          {step === 4 && (
            <section>
              <h2 className="bk-heading">Review Your Booking</h2>
              <div className="bk-two">
                <div className="bk-card">
                  <dl className="bk-rows">
                    <Row k="Service" v={service?.name} />
                    <Row k="Rate" v={service ? `${peso(service.price)}/kg` : "—"} />
                    <Row k="Estimated Laundry Weight" v={`${form.weight} kg`} sub="(Based on your input)" />
                    <Row k="Fulfillment Option" v="Drop-off at store" />
                    <Row k="Drop-off Date" v={dateObj?.label} />
                    <Row k="Drop-off Time" v={form.time} />
                    <Row k="Bags / Items" v={form.bags ?? "Not specified"} />
                    <Row k="Add-ons" v={chosenAddons.length ? chosenAddons.map((a) => a.name).join(", ") : "None"} />
                    <Row k="Preferred Payment" v={payment ? `${payment.emoji} ${payment.label}` : "—"} accent />
                    <Row k="Add-ons Total" v={peso(addonsTotal)} />
                    <Row k="Estimated Total" v={peso(total)} total />
                  </dl>
                  {form.notes && <p className="bk-notes-view"><b>Instructions:</b> {form.notes}</p>}
                  <p className="bk-hint center">Final price will be based on the actual weight measured by our staff.</p>
                </div>

                <div className="bk-before">
                  <h3 className="bk-before-title">📋 Before you submit</h3>
                  <ul>
                    <li>Drop off your laundry at LaundryGo on your selected date &amp; time.</li>
                    <li>The final price will be calculated after the owner weighs your laundry.</li>
                    <li>{paymentNote}</li>
                    <li>Your booking is pending until the owner approves it.</li>
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* Footer button */}
          <div className="bk-footer">
            <button type="button" className="bk-next" disabled={!canNext} onClick={next}>
              {NEXT_LABEL[step]}
            </button>
          </div>
        </main>
      </div>
    </>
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
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #root { min-height: 100%; }

body {
  font-family: "Inter", "Segoe UI", Roboto, Arial, sans-serif;
  background: #f1f6f9;
  color: #1c2b36;
  -webkit-font-smoothing: antialiased;
}

button { font-family: inherit; color: inherit; }
ol, ul { list-style: none; }
button:focus-visible, textarea:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.bk-app { min-height: 100vh; width: 100%; }

/* Header */
.bk-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 20px 20px 22px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.bk-header-inner { max-width: 820px; margin: 0 auto; }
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
.bk-content { max-width: 820px; margin: 0 auto; padding: 18px 16px 40px; }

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

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .bk-header { padding: 28px 32px 28px; border-radius: 0 0 36px 36px; }
  .bk-title { font-size: 28px; }
  .bk-sub { font-size: 14px; }

  .bk-content { padding: 26px 32px 56px; }
  .bk-stepper-label { font-size: 12px; }
  .bk-heading { font-size: 20px; }
  .bk-lead { font-size: 14px; }

  .bk-svc-grid { grid-template-columns: repeat(2, 1fr); gap: 16px; }
  .bk-svc-photo { width: 38%; }
  .bk-times { grid-template-columns: repeat(3, 1fr); }
  .bk-date { width: 62px; }

  .bk-card { padding: 20px; }
  .bk-pay { padding: 18px; }
  .bk-row dt, .bk-row dd { font-size: 14px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .bk-header-inner, .bk-content { max-width: 1000px; }
  .bk-header { padding: 32px 48px 32px; border-radius: 0 0 40px 40px; }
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
  * { transition: none !important; scroll-behavior: auto !important; }
}
`;
