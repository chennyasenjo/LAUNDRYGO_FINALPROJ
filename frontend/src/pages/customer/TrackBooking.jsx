import { useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";

/* =====================================================================
   TrackBooking.jsx  –  LaundryGo "Booking Details" screen
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Route:  <Route path="/orders/:id" element={<TrackBooking />} />
   ===================================================================== */

/* ---------- Order progress steps (in order) ---------- */
const STEPS = [
  { key: "received", label: "Received", emoji: "📦", done: "Laundry dropped off at store", active: "Customer dropped off laundry at the store", pending: "Waiting for drop-off" },
  { key: "weighed", label: "Weighed", emoji: "⚖️", done: "Final weight confirmed: {weight}", active: "Weighing your laundry", pending: "Laundry will be weighed" },
  { key: "paid", label: "Paid", emoji: "💸", done: "Final total paid: {total}", active: "Waiting for your payment", pending: "Payment after weighing" },
  { key: "washing", label: "Washing", emoji: "🧺", done: "Washing finished", active: "Your laundry is now washing.", pending: "Laundry will be washed" },
  { key: "drying", label: "Drying", emoji: "🌬️", done: "Drying finished", active: "Your laundry is now drying.", pending: "Laundry is drying" },
  { key: "folding", label: "Folding", emoji: "🧴", done: "Folding finished", active: "Your laundry is now being folded.", pending: "Laundry is being folded" },
  { key: "ready", label: "Ready for Pickup", emoji: "🛍️", done: "Picked up", active: "Your laundry is ready!", pending: "Cleaned — awaiting pickup" },
  { key: "released", label: "Released", emoji: "👋", done: "Laundry released to you", active: "Releasing your laundry", pending: "Laundry is released" },
];

/* ---------- Sample data (swap for your API) ---------- */
const BOOKINGS = {
  "LG-2001": {
    id: "LG-2001",
    service: "Wash, Dry & Fold",
    dropDate: "Mon, Sep 7",
    dropTime: "8:00 AM",
    estWeight: "6 kg (estimate)",
    items: 2,
    estTotal: "₱180",
    preferredPayment: "💙 GCash",
    finalWeight: "6.2 kg (actual)",
    finalWeightShort: "6.2 kg",
    finalTotal: "₱310",
    paid: true,
    paidVia: "GCash",
    currentStep: 3, // index in STEPS → 3 = Washing
  },
};

const bannerText = {
  washing: ["Your laundry is now washing.", "Sit back and relax — we will update you when it is done!"],
  drying: ["Your laundry is now drying.", "Almost there — we will update you when it is done!"],
  folding: ["Your laundry is being folded.", "Nearly done — we will update you soon!"],
  ready: ["Your laundry is ready!", "Show your QR code at the store to pick it up."],
  released: ["Laundry released.", "Thank you for choosing LaundryGo!"],
};

const navItems = [
  { label: "Home", icon: "home", path: "/dashboard" },
  { label: "Orders", icon: "orders", path: "/orders" },
  { label: "Services", icon: "services", path: "/services" },
  { label: "Alerts", icon: "alerts", path: "/alerts" },
  { label: "Profile", icon: "profile", path: "/profile" },
];

const NavIcon = ({ type }) => {
  const p = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (type) {
    case "home":
      return (
        <svg {...p}>
          <path d="M3 11l9-8 9 8" />
          <path d="M5 10v10h14V10" />
          <path d="M10 20v-6h4v6" />
        </svg>
      );
    case "orders":
      return (
        <svg {...p} fill="currentColor" stroke="none">
          <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
          <path d="M8 12h8M8 16h8M8 8h4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "services":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l3 3 5-6" />
        </svg>
      );
    case "alerts":
      return (
        <svg {...p}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      );
    case "profile":
      return (
        <svg {...p}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      );
    default:
      return null;
  }
};

const Check = ({ size = 12, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

export default function TrackBooking() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { id } = useParams();

  const booking = BOOKINGS[id] || BOOKINGS["LG-2001"];
  const current = booking.currentStep;

  // Which step's details are shown in the highlighted card
  const [selected, setSelected] = useState(0);

  const fill = (text) =>
    text.replace("{weight}", booking.finalWeightShort).replace("{total}", booking.finalTotal);

  const stepState = (i) => (i < current ? "done" : i === current ? "active" : "pending");

  const stepsLeft = useMemo(() => STEPS.length - current, [current]);
  const [bannerTitle, bannerSub] = bannerText[STEPS[current].key] || ["Tracking your laundry.", ""];
  const sel = STEPS[selected];
  const selState = stepState(selected);

  const infoRows = [
    ["Booking ID", booking.id],
    ["Service", booking.service],
    ["Drop-off Date", booking.dropDate],
    ["Drop-off Time", booking.dropTime],
    ["Estimated Weight", booking.estWeight],
    ["Bags / Items", booking.items],
    ["Estimated Total", booking.estTotal],
    ["Preferred Payment", booking.preferredPayment, "accent"],
    ["Final Weight", booking.finalWeight, "accent"],
    ["Final Total", booking.finalTotal, "accent"],
    ["Payment", booking.paid ? `✓ PAID via ${booking.paidVia}` : "Unpaid", booking.paid ? "paid" : "unpaid"],
  ];

  return (
    <>
      <style>{css}</style>

      <div className="tb-app">
        {/* Navigation: bottom bar on phone/tablet, left sidebar on desktop */}
        <nav className="tb-nav" aria-label="Main navigation">
          <div className="tb-nav-brand">
            <div className="tb-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="#2fb3c8" strokeWidth="1.8">
                <rect x="4" y="3" width="16" height="18" rx="3" />
                <circle cx="12" cy="13" r="4" />
                <circle cx="8" cy="6.5" r="0.8" fill="#2fb3c8" />
              </svg>
            </div>
            <span>LaundryGo</span>
          </div>
          {navItems.map((item) => {
            const active = item.path === "/orders" ? pathname.startsWith("/orders") : pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`tb-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <NavIcon type={item.icon} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="tb-main">
          {/* Header */}
          <header className="tb-header">
            <div className="tb-header-inner">
              <div className="tb-header-top">
                <button type="button" className="tb-icon-btn" aria-label="Go back" onClick={() => navigate("/orders")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <div className="tb-header-actions">
                  <button type="button" className="tb-icon-btn small" aria-label="Notifications" onClick={() => navigate("/alerts")}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9z" />
                      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                    </svg>
                  </button>
                  <button type="button" className="tb-avatar" aria-label="Profile" onClick={() => navigate("/profile")}>MS</button>
                </div>
              </div>
              <h1 className="tb-title">Booking Details</h1>
              <p className="tb-sub">#{booking.id}</p>
            </div>
          </header>

          <main className="tb-content">
            {/* Status banner */}
            <section className="tb-banner" role="status">
              <span className="tb-banner-emoji" aria-hidden="true">🧺</span>
              <div>
                <p className="tb-banner-title">
                  <span className="tb-banner-dot" />
                  {bannerTitle}
                </p>
                <p className="tb-banner-text">{bannerSub}</p>
              </div>
            </section>

            {/* Stepper */}
            <section className="tb-stepper-wrap" aria-label="Order stages">
              <ol className="tb-stepper">
                {STEPS.map((s, i) => {
                  const st = stepState(i);
                  return (
                    <li key={s.key} className={`tb-stepper-item ${st}${i === selected ? " selected" : ""}`}>
                      <button type="button" className="tb-dot" onClick={() => setSelected(i)} aria-label={`${s.label}: ${st}`} aria-current={i === selected ? "step" : undefined}>
                        {st === "done" ? <Check size={11} color="#fff" /> : st === "active" ? <span className="tb-dot-core" /> : null}
                      </button>
                      <span className="tb-stepper-label">{s.label}</span>
                    </li>
                  );
                })}
              </ol>
            </section>

            <div className="tb-columns">
              {/* LEFT: selected step + booking info */}
              <div className="tb-col">
                <section className={`tb-selected ${selState}`}>
                  <span className="tb-selected-check">{selState === "done" || selState === "active" ? <Check size={16} /> : sel.emoji}</span>
                  <div className="tb-selected-body">
                    <p className="tb-selected-title">{selected === 0 ? "Laundry Received" : sel.label}</p>
                    <p className="tb-selected-text">{selState === "done" ? fill(sel.done) : selState === "active" ? fill(sel.active) : fill(sel.pending)}</p>
                  </div>
                  <span className="tb-badge">{selected === current ? "CURRENT" : selState === "done" ? "DONE" : "UPCOMING"}</span>
                </section>

                <section className="tb-card">
                  <h2 className="tb-card-heading">Booking Information</h2>
                  <dl className="tb-info">
                    {infoRows.map(([label, value, tone]) => (
                      <div className="tb-info-row" key={label}>
                        <dt>{label}</dt>
                        <dd className={tone || ""}>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

              {/* RIGHT: timeline */}
              <div className="tb-col">
                <section className="tb-card">
                  <div className="tb-progress-head">
                    <div>
                      <h2 className="tb-progress-title">Order Progress</h2>
                      <p className="tb-progress-service">{booking.service}</p>
                    </div>
                    <span className="tb-steps-pill">{stepsLeft} steps</span>
                  </div>

                  <ol className="tb-timeline">
                    {STEPS.map((s, i) => {
                      const st = stepState(i);
                      return (
                        <li key={s.key} className={`tb-tl-item ${st}`}>
                          <span className="tb-tl-icon" aria-hidden="true">
                            {st === "pending" ? <span className="tb-tl-num">{i + 1}</span> : null}
                            <span className="tb-tl-emoji">{s.emoji}</span>
                          </span>
                          <div className="tb-tl-body">
                            <p className="tb-tl-title">{s.label}</p>
                            <p className="tb-tl-text">{st === "done" ? fill(s.done) : st === "active" ? fill(s.active) : fill(s.pending)}</p>
                          </div>
                          {st === "done" && <span className="tb-tl-tag done">✓ DONE</span>}
                          {st === "active" && <span className="tb-tl-tag active">ACTIVE</span>}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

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

button { font-family: inherit; }
ol, ul { list-style: none; }
button:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.tb-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 88px; }
.tb-main { width: 100%; }

/* Header */
.tb-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 22px 20px 20px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.tb-header-inner { max-width: 1100px; margin: 0 auto; }
.tb-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.tb-header-actions { display: flex; align-items: center; gap: 10px; }

.tb-icon-btn {
  width: 38px; height: 38px;
  border-radius: 50%; border: none;
  background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: background 0.2s ease;
}
.tb-icon-btn:hover { background: rgba(255, 255, 255, 0.32); }
.tb-icon-btn.small { width: 34px; height: 34px; }

.tb-avatar {
  width: 36px; height: 36px;
  border-radius: 50%; border: none;
  background: #fff; color: #1c7d90;
  font-size: 12px; font-weight: 800;
  cursor: pointer;
}

.tb-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.tb-sub { font-size: 12px; opacity: 0.92; }

/* Content */
.tb-content { max-width: 1100px; margin: 0 auto; padding: 18px 16px 0; }

/* Banner */
.tb-banner {
  display: flex; align-items: center; gap: 12px;
  background: #e8f1ff;
  border: 1px solid #c7dcfb;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 16px;
}
.tb-banner-emoji { font-size: 30px; line-height: 1; }
.tb-banner-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 13px; font-weight: 800; color: #1d4ed8;
}
.tb-banner-dot { width: 9px; height: 9px; border-radius: 50%; background: #3b82f6; flex-shrink: 0; }
.tb-banner-text { font-size: 12px; color: #3b66b0; margin-top: 3px; line-height: 1.4; }

/* Stepper */
.tb-stepper-wrap { overflow-x: auto; padding: 4px 0 14px; margin-bottom: 4px; scrollbar-width: none; }
.tb-stepper-wrap::-webkit-scrollbar { display: none; }
.tb-stepper { display: flex; min-width: 560px; }
.tb-stepper-item {
  position: relative; flex: 1;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
}
.tb-stepper-item:not(:last-child)::after {
  content: ""; position: absolute;
  top: 11px; left: calc(50% + 14px); right: calc(-50% + 14px);
  height: 2px; background: #d3dde4;
}
.tb-stepper-item.done:not(:last-child)::after { background: #16a34a; }

.tb-dot {
  width: 24px; height: 24px; border-radius: 50%;
  border: 2px solid #cdd8df; background: #fff;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; z-index: 1;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.tb-dot:hover { transform: scale(1.1); }
.tb-stepper-item.done .tb-dot { background: #16a34a; border-color: #16a34a; }
.tb-stepper-item.active .tb-dot { border-color: #3b82f6; background: #fff; }
.tb-dot-core { width: 10px; height: 10px; border-radius: 50%; background: #3b82f6; }
.tb-stepper-item.selected .tb-dot { box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2); }

.tb-stepper-label { font-size: 10px; font-weight: 600; color: #6f7d89; text-align: center; line-height: 1.2; }
.tb-stepper-item.active .tb-stepper-label,
.tb-stepper-item.selected .tb-stepper-label { color: #1d4ed8; font-weight: 700; }

/* Layout columns */
.tb-columns { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
.tb-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

/* Selected step card */
.tb-selected {
  display: flex; align-items: center; gap: 12px;
  border-radius: 16px; padding: 14px;
  background: #e9faef; border: 1px solid #bdeccb;
}
.tb-selected.active { background: #e8f1ff; border-color: #c7dcfb; }
.tb-selected.pending { background: #f3f6f8; border-color: #dfe6eb; }
.tb-selected-check { color: #16a34a; font-size: 18px; width: 22px; display: flex; justify-content: center; flex-shrink: 0; }
.tb-selected.active .tb-selected-check { color: #2563eb; }
.tb-selected-body { flex: 1; min-width: 0; }
.tb-selected-title { font-size: 14px; font-weight: 800; }
.tb-selected-text { font-size: 11px; color: #5f6e7a; margin-top: 2px; line-height: 1.35; }
.tb-badge {
  background: #16a34a; color: #fff;
  font-size: 9px; font-weight: 800; letter-spacing: 0.5px;
  padding: 5px 10px; border-radius: 12px; white-space: nowrap;
}
.tb-selected.active .tb-badge { background: #2563eb; }
.tb-selected.pending .tb-badge { background: #8a97a3; }

/* Card */
.tb-card {
  background: #fff; border-radius: 20px;
  padding: 18px;
  box-shadow: 0 4px 16px rgba(20, 50, 70, 0.08);
}
.tb-card-heading {
  font-size: 11px; font-weight: 700; letter-spacing: 0.8px;
  text-transform: uppercase; color: #6f7d89;
  margin-bottom: 6px;
}

/* Info rows */
.tb-info-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid #eef2f5;
}
.tb-info-row:last-child { border-bottom: none; }
.tb-info-row dt { font-size: 13px; color: #6f7d89; }
.tb-info-row dd { font-size: 13px; font-weight: 800; text-align: right; }
.tb-info-row dd.accent { color: #1c8ea4; }
.tb-info-row dd.paid { color: #15803d; }
.tb-info-row dd.unpaid { color: #b94a00; }

/* Progress header */
.tb-progress-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.tb-progress-title { font-size: 15px; font-weight: 800; }
.tb-progress-service { font-size: 12px; color: #6f7d89; margin-top: 2px; }
.tb-steps-pill {
  background: #d7f1f5; color: #1c7d90;
  font-size: 10px; font-weight: 800;
  padding: 5px 10px; border-radius: 12px; white-space: nowrap;
}

/* Timeline */
.tb-timeline { display: flex; flex-direction: column; gap: 10px; }
.tb-tl-item {
  position: relative;
  display: flex; align-items: center; gap: 12px;
  padding: 12px; border-radius: 14px;
  background: #f6f9fb; border: 1px solid #e8eef2;
}
.tb-tl-item.done { background: #f1fbf4; border-color: #d2f0dc; }
.tb-tl-item.active { background: #eaf2ff; border-color: #bcd5fa; }
.tb-tl-icon {
  position: relative; width: 38px; height: 38px; border-radius: 12px;
  background: #fff; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; box-shadow: 0 1px 4px rgba(20, 50, 70, 0.08);
}
.tb-tl-emoji { font-size: 18px; line-height: 1; }
.tb-tl-item.pending .tb-tl-emoji { opacity: 0.55; }
.tb-tl-num {
  position: absolute; top: -6px; left: -6px;
  width: 18px; height: 18px; border-radius: 50%;
  background: #8a97a3; color: #fff;
  font-size: 10px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
}
.tb-tl-body { flex: 1; min-width: 0; }
.tb-tl-title { font-size: 13px; font-weight: 800; }
.tb-tl-item.pending .tb-tl-title { color: #5f6e7a; font-weight: 700; }
.tb-tl-text { font-size: 11px; color: #6f7d89; margin-top: 2px; line-height: 1.35; }
.tb-tl-tag { font-size: 9px; font-weight: 800; letter-spacing: 0.5px; padding: 4px 9px; border-radius: 10px; white-space: nowrap; }
.tb-tl-tag.done { background: #d8f6e2; color: #15803d; }
.tb-tl-tag.active { background: #2563eb; color: #fff; }

/* Navigation (bottom bar) */
.tb-nav {
  position: fixed; left: 0; right: 0; bottom: 0;
  height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4;
  box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06);
  z-index: 20;
}
.tb-nav-brand { display: none; }
.tb-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89;
  font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 56px; padding: 6px 4px; border-radius: 10px;
}
.tb-nav-item.active { color: #1c8ea4; font-weight: 700; }

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .tb-app { padding-bottom: 96px; }
  .tb-header { padding: 28px 32px 28px; border-radius: 0 0 36px 36px; }
  .tb-title { font-size: 28px; }
  .tb-sub { font-size: 14px; }

  .tb-content { padding: 24px 32px 0; }
  .tb-banner { padding: 18px; }
  .tb-banner-title { font-size: 15px; }
  .tb-banner-text { font-size: 13px; }

  .tb-stepper { min-width: 0; }
  .tb-stepper-label { font-size: 11px; }

  .tb-card { padding: 22px; }
  .tb-info-row dt, .tb-info-row dd { font-size: 14px; }
  .tb-selected-title { font-size: 15px; }
  .tb-selected-text { font-size: 12px; }
  .tb-tl-title { font-size: 14px; }
  .tb-tl-text { font-size: 12px; }

  .tb-nav {
    left: 50%; right: auto; transform: translateX(-50%);
    width: min(560px, calc(100% - 48px));
    bottom: 16px; height: 70px;
    border: 1px solid #eef1f4; border-radius: 22px;
    box-shadow: 0 8px 28px rgba(20, 50, 70, 0.14);
  }
  .tb-nav-item { font-size: 11px; min-width: 72px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .tb-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .tb-nav {
    position: sticky; top: 0; left: auto; bottom: auto;
    transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .tb-nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-size: 18px; font-weight: 800; color: #1c8ea4;
    padding: 4px 12px 24px;
  }
  .tb-logo {
    width: 32px; height: 32px; background: #fff;
    border: 1px solid #d7e9ee; border-radius: 9px;
    display: flex; align-items: center; justify-content: center;
  }
  .tb-logo svg { width: 20px; height: 20px; }
  .tb-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px;
    transition: background 0.2s ease;
  }
  .tb-nav-item:hover { background: #f0f6f8; }
  .tb-nav-item.active { background: #e3f4f7; }

  .tb-header { padding: 32px 48px 30px; border-radius: 0 0 40px 40px; }
  .tb-title { font-size: 32px; }

  .tb-content { padding: 32px 48px 48px; }

  /* Two columns: details on the left, timeline on the right */
  .tb-columns { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; }
  .tb-col { gap: 24px; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;
