import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon.jsx";
import LaundryMark from "../../components/shared/LaundryMark.jsx";
import { logoutCustomer } from "../../services/authService.js";

/* =====================================================================
   Profile.jsx  –  LaundryGo profile, edit profile, payment history
                   and payment detail (all inside one page)
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), desktop (1024px+)

   Route:  <Route path="/profile" element={<Profile />} />

   Views (kept in state, no extra routes needed):
     "profile"  → profile + loyalty + menu  (Edit Profile opens a form)
     "history"  → Payment History with All / Paid / Unpaid / Completed
     "payment"  → Payment detail for one order
   ===================================================================== */

/* ---- Sample data (replace with your API) ---- */
const initialProfile = {
  name: "Maria Santos",
  location: "Cebu City, Cebu",
  phone: "",
  email: "maria@email.com",
  since: "January 2025",
};

const stats = { orders: 12, active: 2, done: 10, spent: "₱4.8k" };

const transactions = [
  { id: "LAU-2026-0158", amount: 180, date: "Sep 4, 2026", dateLong: "September 4, 2026", weight: "6 kg", service: "Wash, Dry & Fold", paid: false, completed: false, total: 300, paidAmount: 200, method: "Cash" },
  { id: "LAU-2026-0142", amount: 240, date: "Aug 28, 2026", dateLong: "August 28, 2026", weight: "8 kg", service: "Wash, Dry & Fold", paid: true, completed: true, total: 240, paidAmount: 240, method: "Cash" },
  { id: "LAU-2026-0135", amount: 250, date: "Aug 20, 2026", dateLong: "August 20, 2026", weight: "5 kg", service: "Wash, Dry & Press", paid: true, completed: true, total: 250, paidAmount: 250, method: "GCash" },
  { id: "LAU-2026-0120", amount: 280, date: "Aug 12, 2026", dateLong: "August 12, 2026", weight: "7 kg", service: "Heavy Laundry", paid: true, completed: true, total: 280, paidAmount: 280, method: "Cash" },
  { id: "LAU-2026-0108", amount: 280, date: "Aug 5, 2026", dateLong: "August 5, 2026", weight: "4 kg", service: "Comforter & Curtains", paid: true, completed: true, total: 280, paidAmount: 280, method: "GCash" },
];

const FILTERS = [
  { key: "all", label: "All" },
  { key: "paid", label: "Paid" },
  { key: "unpaid", label: "Unpaid" },
  { key: "completed", label: "Completed" },
];

const navItems = [
  { label: "Home", icon: "home", path: "/dashboard" },
  { label: "Orders", icon: "orders", path: "/orders" },
  { label: "Services", icon: "services", path: "/services" },
  { label: "Alerts", icon: "alerts", path: "/alerts" },
  { label: "Profile", icon: "profile", path: "/profile" },
];

const peso = (n) => `₱${Number(n).toLocaleString("en-PH")}`;
const initials = (name) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

const NavIcon = ({ type, active }) => {
  const p = {
    width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
  };
  switch (type) {
    case "home":
      return (<svg {...p}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>);
    case "orders":
      return (<svg {...p}><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h8M8 8h4" /></svg>);
    case "services":
      return (<svg {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>);
    case "alerts":
      return (<svg {...p}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>);
    case "profile":
      return active ? (
        <svg {...p} fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7z" /></svg>
      ) : (
        <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
      );
    default:
      return null;
  }
};

const Logo = () => (
  <LaundryMark size={24} color="#2fb3c8" />
);

const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a97a3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

export default function Profile() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [view, setView] = useState("profile"); // "profile" | "history" | "payment"
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("all");

  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialProfile);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");

  // Scroll to top when switching views
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    switch (filter) {
      case "paid": return transactions.filter((t) => t.paid);
      case "unpaid": return transactions.filter((t) => !t.paid);
      case "completed": return transactions.filter((t) => t.completed);
      default: return transactions;
    }
  }, [filter]);

  const selected = transactions.find((t) => t.id === selectedId);

  // Loyalty: every 10 orders = 1 free wash
  const loyaltyCount = Math.min(stats.done, 10);
  const loyaltyPct = Math.round((loyaltyCount / 10) * 100);

  /* ---------- Edit profile ---------- */
  const startEdit = () => { setDraft(profile); setErrors({}); setEditing(true); };
  const cancelEdit = () => { setEditing(false); setErrors({}); };
  const setField = (f, v) => setDraft((d) => ({ ...d, [f]: v }));

  const saveEdit = () => {
    const e = {};
    if (!draft.name.trim()) e.name = "Please enter your full name";
    if (!draft.location.trim()) e.location = "Please enter your location";
    if (draft.phone && !/^(\+?63|0)9\d{9}$/.test(draft.phone.replace(/[\s-]/g, ""))) e.phone = "Use a PH mobile number, e.g. 0917 123 4567";
    if (!/^\S+@\S+\.\S+$/.test(draft.email)) e.email = "Enter a valid email address";
    setErrors(e);
    if (Object.keys(e).length) return;
    // TODO: send to your API, e.g. await api.updateProfile(draft)
    setProfile({ ...draft, name: draft.name.trim(), location: draft.location.trim() });
    setEditing(false);
    setToast("Profile updated");
  };

  const soon = (label) => setToast(`${label} is coming soon`);

  const logout = async () => {
    try {
      await logoutCustomer();
      navigate("/login");
    } catch (error) {
      setToast(error.message);
    }
  };

  const openPayment = (id) => { setSelectedId(id); setView("payment"); };
  const goBack = () => (view === "payment" ? setView("history") : setView("profile"));

  const menu = [
    { icon: "map-pin", title: "Saved Addresses", desc: "Home, work, and other locations", onClick: () => soon("Saved Addresses") },
    { icon: "credit-card", title: "Payment History", desc: "View past transactions", onClick: () => { setFilter("all"); setView("history"); } },
    { icon: "bell", title: "Notifications", desc: "Order updates, promos, reminders", onClick: () => navigate("/alerts") },
    { icon: "shield-lock", title: "Account Security", desc: "Password, two-factor authentication", onClick: () => soon("Account Security") },
    { icon: "circle-help", title: "Help & Support", desc: "FAQs, chat support", onClick: () => soon("Help & Support") },
    { icon: "file-search", title: "Terms & Privacy", desc: "Legal information", onClick: () => soon("Terms & Privacy") },
  ];

  /* ---------- Header text for sub views ---------- */
  const subTitle = view === "history" ? "Payment History" : "Payment";
  const subLine =
    view === "history" ? `${transactions.length} transactions` : `Order #${selected?.id ?? ""}`;

  return (
    <>
      <style>{css}</style>

      <div className="pf-app">
        {/* Navigation: bottom bar on phone, left sidebar on desktop */}
        <nav className="pf-nav" aria-label="Main navigation">
          <div className="pf-nav-brand">
            <div className="pf-logo"><Logo /></div>
            <span>LaundryGo</span>
          </div>
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`pf-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <NavIcon type={item.icon} active={active} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pf-main">
          {/* ================= HEADER ================= */}
          {view === "profile" ? (
            <header className="pf-header">
              <div className="pf-header-inner">
                <div className="pf-brand">
                  <div className="pf-logo"><Logo /></div>
                  <div>
                    <p className="pf-brand-name">LaundryGo</p>
                    <p className="pf-tagline">Fresh Clothes. Easy Tracking.</p>
                  </div>
                </div>

                <div className="pf-user">
                  <div className="pf-avatar-lg" aria-hidden="true">{initials(profile.name)}</div>
                  <div className="pf-user-info">
                    <h1 className="pf-name">{profile.name}</h1>
                    <p className="pf-user-line">{profile.location}</p>
                    <p className="pf-user-line">Customer since {profile.since}</p>
                  </div>
                  {!editing && (
                    <button type="button" className="pf-edit-btn" onClick={startEdit}>Edit Profile</button>
                  )}
                </div>
              </div>
            </header>
          ) : (
            <header className="pf-header compact">
              <div className="pf-header-inner">
                <div className="pf-header-top">
                  <button type="button" className="pf-back" aria-label="Go back" onClick={goBack}>
                    <PictureIcon name="arrow-left" size={18} />
                  </button>
                  <div className="pf-avatar-sm" aria-hidden="true">{initials(profile.name)}</div>
                </div>
                <h1 className="pf-title">{subTitle}</h1>
                <p className="pf-sub">{subLine}</p>
              </div>
            </header>
          )}

          <main className="pf-content">
            {/* ================= PROFILE VIEW ================= */}
            {view === "profile" && (
              <div className="pf-cols">
                <div className="pf-col">
                  {/* Stats */}
                  <section className="pf-card pf-stats" aria-label="Order statistics">
                    <div><b>{stats.orders}</b><span>Orders</span></div>
                    <div><b>{stats.active}</b><span>Active</span></div>
                    <div><b>{stats.done}</b><span>Done</span></div>
                    <div><b>{stats.spent}</b><span>Spent</span></div>
                  </section>

                  {/* Edit form */}
                  {editing && (
                    <section className="pf-card" aria-label="Edit profile">
                      <h2 className="pf-card-title">Edit Profile</h2>
                      <p className="pf-card-sub">Update your personal information</p>

                      <Field id="pf-name" label="Full Name" error={errors.name}>
                        <input id="pf-name" value={draft.name} onChange={(e) => setField("name", e.target.value)} autoComplete="name" />
                      </Field>
                      <Field id="pf-loc" label="Location" error={errors.location}>
                        <input id="pf-loc" value={draft.location} onChange={(e) => setField("location", e.target.value)} autoComplete="address-level2" />
                      </Field>
                      <Field id="pf-phone" label="Phone Number" error={errors.phone}>
                        <input id="pf-phone" type="tel" inputMode="tel" placeholder="09XX XXX XXXX" value={draft.phone} onChange={(e) => setField("phone", e.target.value)} autoComplete="tel" />
                      </Field>
                      <Field id="pf-email" label="Email Address" error={errors.email}>
                        <input id="pf-email" type="email" value={draft.email} onChange={(e) => setField("email", e.target.value)} autoComplete="email" />
                      </Field>

                      <div className="pf-form-actions">
                        <button type="button" className="pf-btn ghost" onClick={cancelEdit}>Cancel</button>
                        <button type="button" className="pf-btn solid" onClick={saveEdit}>Save Changes</button>
                      </div>
                    </section>
                  )}

                  {/* Loyalty */}
                  <section className="pf-card pf-loyalty" aria-label="Loyalty rewards">
                    <div className="pf-loyalty-top">
                      <h2 className="pf-card-title">Loyalty Rewards</h2>
                      <b className="pf-loyalty-count">{loyaltyCount}/10</b>
                    </div>
                    <p className="pf-card-sub">10 orders = 1 free wash</p>
                    <div className="pf-bar" role="progressbar" aria-valuenow={loyaltyPct} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${loyaltyPct}%` }} />
                    </div>
                    <p className="pf-bar-pct">{loyaltyPct}%</p>
                    {loyaltyCount >= 10 && <p className="pf-reward"><PictureIcon name="sparkles" size={16} /> You've earned a FREE 1 kg wash!</p>}
                  </section>
                </div>

                <div className="pf-col">
                  <section className="pf-card pf-menu" aria-label="Account">
                    {menu.map((m) => (
                      <button type="button" key={m.title} className="pf-menu-row" onClick={m.onClick}>
                        <span className="pf-menu-icon" aria-hidden="true"><PictureIcon name={m.icon} size={20} scale={1} /></span>
                        <span className="pf-menu-text">
                          <span className="pf-menu-title">{m.title}</span>
                          <span className="pf-menu-desc">{m.desc}</span>
                        </span>
                        <Chevron />
                      </button>
                    ))}
                  </section>

                  {/* Visible Sign Out button */}
                  <button
                    type="button"
                    className="pf-logout"
                    onClick={logout}
                    aria-label="Log out of your account"
                  >
                    <span className="pf-logout-icon" aria-hidden="true">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10 17l5-5-5-5" />
                        <path d="M15 12H3" />
                        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                      </svg>
                    </span>
                    <span>Sign Out</span>
                  </button>

                  <p className="pf-version">LaundryGo v1.0.0 · Cebu City, Philippines</p>
                </div>
              </div>
            )}

            {/* ================= PAYMENT HISTORY VIEW ================= */}
            {view === "history" && (
              <div className="pf-narrow">
                <div className="pf-chips" role="tablist" aria-label="Filter transactions">
                  {FILTERS.map((f) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filter === f.key}
                      key={f.key}
                      className={`pf-chip${filter === f.key ? " active" : ""}`}
                      onClick={() => setFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filtered.length === 0 && <p className="pf-empty">No transactions match this filter.</p>}

                <ul className="pf-tx-list">
                  {filtered.map((t) => (
                    <li key={t.id}>
                      <button type="button" className="pf-tx" onClick={() => openPayment(t.id)}>
                        <span className="pf-tx-top">
                          <span className="pf-tx-id">#{t.id}</span>
                          <span className="pf-tx-amount">{peso(t.amount)}</span>
                        </span>
                        <span className="pf-tx-date">{t.date}</span>
                        <span className="pf-tx-detail">Final Weight: {t.weight} — {t.service}</span>
                        <span className="pf-tx-badges">
                          {t.paid ? <span className="pf-badge ok"><PictureIcon name="check" size={13} /> Paid</span> : <span className="pf-badge warn">Unpaid</span>}
                          {t.completed && <span className="pf-badge ok"><PictureIcon name="check" size={13} /> Completed</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ================= PAYMENT DETAIL VIEW ================= */}
            {view === "payment" && selected && (() => {
              const remaining = Math.max(selected.total - selected.paidAmount, 0);
              const pct = Math.round((selected.paidAmount / selected.total) * 100);
              const state = remaining === 0 ? "PAID" : selected.paidAmount > 0 ? "PARTIALLY PAID" : "UNPAID";
              return (
                <div className="pf-narrow">
                  <section className="pf-card">
                    <div className="pf-order-head">
                      <div>
                        <p className="pf-order-label">ORDER</p>
                        <p className="pf-order-id">#{selected.id}</p>
                      </div>
                      <span className={`pf-state ${state === "PAID" ? "ok" : "warn"}`}>{state}</span>
                    </div>
                    <p className="pf-order-svc">{selected.weight} — {selected.service.replace(/, | & /g, "-").replace(/-/g, "-")}</p>

                    <dl className="pf-rows">
                      <div><dt>Total Amount</dt><dd>{peso(selected.total)}</dd></div>
                      <div><dt>Amount Paid</dt><dd className="ok">{peso(selected.paidAmount)}</dd></div>
                      <div><dt>Remaining Balance</dt><dd className={remaining ? "warn" : "ok"}>{peso(remaining)}</dd></div>
                      <div><dt>Payment Method</dt><dd>{selected.method}</dd></div>
                      <div><dt>Payment Date</dt><dd>{selected.dateLong}</dd></div>
                    </dl>

                    <div className="pf-progress-head">
                      <span>Payment Progress</span>
                      <b>{pct}% paid</b>
                    </div>
                    <div className="pf-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </section>

                  <section className="pf-card">
                    <div className="pf-hist-head">
                      <h2 className="pf-card-title">Payment History</h2>
                      <button type="button" className="pf-link" onClick={() => setView("history")}>VIEW ALL</button>
                    </div>
                    <ul className="pf-pay-list">
                      {selected.paidAmount > 0 && (
                        <li>
                          <span className="pf-pay-icon ok" aria-hidden="true"><PictureIcon name="check" size={18} /></span>
                          <span className="pf-pay-body">
                            <b>{selected.method} Payment</b>
                            <small>{selected.dateLong} • Recorded</small>
                          </span>
                          <b className="pf-pay-amt ok">{peso(selected.paidAmount)}</b>
                        </li>
                      )}
                      {remaining > 0 && (
                        <li>
                          <span className="pf-pay-icon warn" aria-hidden="true">!</span>
                          <span className="pf-pay-body">
                            <b>Remaining Balance</b>
                            <small>Due upon pickup</small>
                          </span>
                          <b className="pf-pay-amt warn">{peso(remaining)}</b>
                        </li>
                      )}
                    </ul>
                  </section>
                </div>
              );
            })()}
          </main>
        </div>

        {/* Toast */}
        {toast && <div className="pf-toast" role="status">{toast}</div>}
      </div>
    </>
  );
}

const Field = ({ id, label, error, children }) => (
  <div className={`pf-field${error ? " has-error" : ""}`}>
    <label htmlFor={id}>{label}</label>
    {children}
    {error && <small role="alert">{error}</small>}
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
ul { list-style: none; }
button:focus-visible, input:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.pf-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 96px; }
.pf-main { width: 100%; }

/* Header */
.pf-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 22px 20px 24px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.pf-header-inner { max-width: 960px; margin: 0 auto; }

.pf-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.pf-brand-name { font-size: 14px; font-weight: 800; }
.pf-tagline { font-size: 10.5px; opacity: 0.9; }
.pf-logo {
  width: 32px; height: 32px; background: #fff; border-radius: 9px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.pf-logo svg { width: 20px; height: 20px; }

.pf-user { display: flex; align-items: center; gap: 14px; }
.pf-avatar-lg {
  width: 62px; height: 62px; border-radius: 50%; flex-shrink: 0;
  background: #fff; color: #1c7d90; font-size: 21px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.28);
}
.pf-user-info { flex: 1; min-width: 0; }
.pf-name { font-size: 19px; font-weight: 800; margin-bottom: 2px; }
.pf-user-line { font-size: 11.5px; opacity: 0.92; line-height: 1.5; }
.pf-edit-btn {
  flex-shrink: 0; height: 32px; padding: 0 14px;
  border: 1.5px solid rgba(255, 255, 255, 0.7); background: rgba(255, 255, 255, 0.16);
  color: #fff; font-size: 11px; font-weight: 800; border-radius: 16px; cursor: pointer;
  transition: background 0.2s ease;
}
.pf-edit-btn:hover { background: rgba(255, 255, 255, 0.3); }

/* Compact header (history / payment) */
.pf-header.compact { padding: 20px 20px 22px; }
.pf-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.pf-back {
  width: 38px; height: 38px; border-radius: 50%; border: none; background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  transition: background 0.2s ease;
}
.pf-back:hover { background: rgba(255, 255, 255, 0.34); }
.pf-avatar-sm {
  width: 36px; height: 36px; border-radius: 50%; background: #fff; color: #1c7d90;
  font-size: 12px; font-weight: 800; display: flex; align-items: center; justify-content: center;
}
.pf-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.pf-sub { font-size: 12px; opacity: 0.92; }

/* Content */
.pf-content { max-width: 960px; margin: 0 auto; padding: 16px 16px 0; }
.pf-narrow { max-width: 680px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.pf-cols { display: grid; grid-template-columns: 1fr; gap: 14px; align-items: start; }
.pf-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.pf-card {
  background: #fff; border-radius: 18px; padding: 16px;
  box-shadow: 0 4px 16px rgba(20, 50, 70, 0.08);
}
.pf-card-title { font-size: 15px; font-weight: 800; }
.pf-card-sub { font-size: 12px; color: #6f7d89; margin-top: 2px; }

/* Stats */
.pf-stats { display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; padding: 14px 8px; }
.pf-stats div { display: flex; flex-direction: column; gap: 3px; }
.pf-stats div + div { border-left: 1px solid #eef2f5; }
.pf-stats b { font-size: 20px; font-weight: 800; color: #1c8ea4; }
.pf-stats span { font-size: 11px; color: #6f7d89; font-weight: 600; }

/* Loyalty */
.pf-loyalty-top { display: flex; align-items: center; justify-content: space-between; }
.pf-loyalty-count { font-size: 15px; color: #1c8ea4; }
.pf-bar { height: 10px; border-radius: 5px; background: #e3edf1; overflow: hidden; margin-top: 12px; }
.pf-bar span { display: block; height: 100%; border-radius: 5px; background: linear-gradient(90deg, #3bb9cc, #2a9fb5); transition: width 0.4s ease; }
.pf-bar-pct { font-size: 11px; font-weight: 700; color: #1c8ea4; text-align: right; margin-top: 4px; }
.pf-reward {
  margin-top: 10px; background: #e9faef; border: 1px solid #bdeccb; color: #15803d;
  font-size: 12.5px; font-weight: 700; padding: 10px 12px; border-radius: 12px; text-align: center;
}

/* Edit form */
.pf-field { margin-top: 14px; display: flex; flex-direction: column; gap: 6px; }
.pf-field label { font-size: 12px; font-weight: 700; color: #4b5b67; }
.pf-field input {
  height: 44px; border: 1.5px solid #dbe4ea; border-radius: 12px; padding: 0 14px;
  font: inherit; font-size: 14px; background: #f8fbfc; color: #1c2b36;
}
.pf-field input::placeholder { color: #8a97a3; }
.pf-field.has-error input { border-color: #e5484d; background: #fff6f6; }
.pf-field small { font-size: 11.5px; color: #c4262c; }
.pf-form-actions { display: flex; gap: 10px; margin-top: 18px; }
.pf-btn {
  flex: 1; height: 42px; border-radius: 21px; font-size: 12px; font-weight: 800; letter-spacing: 0.4px; cursor: pointer;
  transition: background 0.2s ease, transform 0.1s ease;
}
.pf-btn:active { transform: scale(0.98); }
.pf-btn.ghost { background: #fff; border: 1.5px solid #cdd8df; color: #5f6e7a; }
.pf-btn.ghost:hover { background: #f3f7f9; }
.pf-btn.solid { border: none; background: #2fb3c8; color: #fff; }
.pf-btn.solid:hover { background: #28a3b7; }

/* Menu */
.pf-menu { padding: 6px 4px; }
.pf-menu-row {
  display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
  background: none; border: none; padding: 12px; border-radius: 14px; cursor: pointer;
  transition: background 0.2s ease;
}
.pf-menu-row:hover { background: #f3f8fa; }
.pf-menu-icon {
  width: 40px; height: 40px; border-radius: 12px; background: #d9f2f6; font-size: 18px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.pf-menu-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.pf-menu-title { font-size: 14px; font-weight: 800; }
.pf-menu-desc { font-size: 11.5px; color: #6f7d89; }

/* Sign Out button */
.pf-logout {
  width: 100%;
  min-height: 54px;
  padding: 10px 16px;
  border-radius: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  background: #fff;
  border: 1.5px solid #fecaca;
  color: #dc2626;
  font-size: 14px;
  font-weight: 700;
  text-align: left;
  transition: all 0.2s ease;
}

.pf-logout-icon {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fef2f2;
  border-radius: 10px;
  color: #dc2626;
}

.pf-logout:hover {
  background: #fff1f2;
  border-color: #fca5a5;
}

.pf-logout:active {
  transform: scale(0.98);
}

.pf-version { text-align: center; font-size: 11px; color: #8a97a3; padding: 2px 0 8px; }

/* Payment history */
.pf-chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.pf-chips::-webkit-scrollbar { display: none; }
.pf-chip {
  flex: 0 0 auto; height: 34px; padding: 0 16px; border-radius: 17px;
  background: #fff; border: 1.5px solid transparent; font-size: 12px; font-weight: 700; color: #5f6e7a;
  box-shadow: 0 2px 8px rgba(20, 50, 70, 0.08); cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}
.pf-chip.active { background: #2fb3c8; color: #fff; }

.pf-empty { padding: 28px 4px; text-align: center; font-size: 13px; color: #5f6e7a; }
.pf-tx-list { display: flex; flex-direction: column; gap: 12px; }
.pf-tx {
  width: 100%; text-align: left; background: #fff; border: none; border-radius: 16px; padding: 14px 16px;
  display: flex; flex-direction: column; gap: 4px; cursor: pointer;
  box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.pf-tx:hover { box-shadow: 0 8px 22px rgba(20, 50, 70, 0.13); transform: translateY(-1px); }
.pf-tx-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.pf-tx-id { font-size: 14px; font-weight: 800; }
.pf-tx-amount { font-size: 16px; font-weight: 800; color: #1c8ea4; }
.pf-tx-date { font-size: 11.5px; color: #6f7d89; }
.pf-tx-detail { font-size: 12px; color: #5f6e7a; }
.pf-tx-badges { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
.pf-badge { font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 10px; }
.pf-badge.ok { background: #d8f6e2; color: #15803d; }
.pf-badge.warn { background: #ffe9d6; color: #b94a00; }

/* Payment detail */
.pf-order-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.pf-order-label { font-size: 10px; font-weight: 800; letter-spacing: 0.8px; color: #6f7d89; }
.pf-order-id { font-size: 16px; font-weight: 800; margin-top: 2px; }
.pf-state { font-size: 10px; font-weight: 800; letter-spacing: 0.4px; padding: 5px 11px; border-radius: 11px; white-space: nowrap; }
.pf-state.ok { background: #d8f6e2; color: #15803d; }
.pf-state.warn { background: #ffe9d6; color: #b94a00; }
.pf-order-svc { font-size: 12.5px; color: #5f6e7a; margin: 6px 0 4px; }

.pf-rows div { display: flex; justify-content: space-between; gap: 12px; padding: 11px 0; border-bottom: 1px solid #eef2f5; }
.pf-rows dt { font-size: 13px; color: #6f7d89; }
.pf-rows dd { font-size: 13px; font-weight: 800; text-align: right; }
.pf-rows dd.ok { color: #15803d; }
.pf-rows dd.warn { color: #b94a00; }

.pf-progress-head { display: flex; justify-content: space-between; margin-top: 16px; font-size: 12.5px; color: #5f6e7a; }
.pf-progress-head b { color: #1c8ea4; }

.pf-hist-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.pf-link { background: none; border: none; color: #1c8ea4; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer; }
.pf-link:hover { text-decoration: underline; }
.pf-pay-list li { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #eef2f5; }
.pf-pay-list li:last-child { border-bottom: none; }
.pf-pay-icon {
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0; font-size: 15px; font-weight: 800;
  display: flex; align-items: center; justify-content: center;
}
.pf-pay-icon.ok { background: #d8f6e2; color: #15803d; }
.pf-pay-icon.warn { background: #ffe9d6; color: #b94a00; }
.pf-pay-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.pf-pay-body b { font-size: 13px; }
.pf-pay-body small { font-size: 11.5px; color: #6f7d89; }
.pf-pay-amt { font-size: 14px; }
.pf-pay-amt.ok { color: #15803d; }
.pf-pay-amt.warn { color: #b94a00; }

/* Toast */
.pf-toast {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: 88px; z-index: 40;
  background: #1c2b36; color: #fff; font-size: 12.5px; font-weight: 600;
  padding: 11px 18px; border-radius: 22px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  max-width: calc(100% - 32px); text-align: center;
}

/* Navigation (bottom bar) */
.pf-nav {
  position: fixed; left: 0; right: 0; bottom: 0; height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4; box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06); z-index: 30;
}
.pf-nav-brand { display: none; }
.pf-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89; font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 56px; padding: 6px 4px; border-radius: 10px;
}
.pf-nav-item.active { color: #1c8ea4; font-weight: 700; }

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .pf-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .pf-nav {
    position: sticky; top: 0; left: auto; bottom: auto; transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .pf-nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-size: 18px; font-weight: 800; color: #1c8ea4; padding: 4px 12px 24px;
  }
  .pf-nav-brand .pf-logo { border: 1px solid #d7e9ee; }
  .pf-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px;
    transition: background 0.2s ease;
  }
  .pf-nav-item:hover { background: #f0f6f8; }
  .pf-nav-item.active { background: #e3f4f7; }

  /* Brand lives in the sidebar on desktop */
  .pf-brand { display: none; }

  .pf-header { padding: 36px 48px 34px; border-radius: 0 0 40px 40px; }
  .pf-header.compact { padding: 32px 48px 30px; }
  .pf-title { font-size: 32px; }
  .pf-content { padding: 32px 48px 48px; }

  /* Stats / loyalty / edit form on the left, menu on the right */
  .pf-cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 22px; }
  .pf-col { gap: 22px; }
  .pf-toast { bottom: 32px; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; scroll-behavior: auto !important; }
}
`;