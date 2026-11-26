import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/* =====================================================================
   MyOrders.jsx  –  LaundryGo "My Orders"
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Routes:  <Route path="/orders" element={<MyOrders />} />
   A new booking submitted from CustomerOrders.jsx arrives in router state
   (location.state.newBooking) and is added as "Pending Approval".
   ===================================================================== */

/* ---- Sample data (replace with your API) ---- */
const initialOrders = [
  { id: "LG-1001", price: "~₱135", details: "~3 kg · Wash & Fold", status: "Pending Approval", statusClass: "pending", completed: false },
  { id: "LG-2001", price: "₱310", details: "6.2 kg · Wash, Dry & Fold", status: "Washing", statusClass: "washing", completed: false },
  {
    id: "LG-2002", price: "₱220", details: "5.5 kg · Wash & Dry",
    status: "Processing", statusClass: "processing", completed: false,
    verified: true, note: "Order confirmed — ready for collection.",
  },
  {
    id: "LG-2003", price: "₱180", details: "4 kg · Wash & Fold",
    status: "Ready for Pickup", statusClass: "ready", completed: false,
    ready: true, customer: "Juan Dela Cruz", collectedBy: "Staff — verified ✓",
    qrStatus: "READY FOR PICKUP ✓", qrNote: "Used · Cannot be reused",
  },
  { id: "LG-1999", price: "₱150", details: "3 kg · Wash & Fold", status: "Completed", statusClass: "ready", completed: true },
];

const navItems = [
  { label: "Home", icon: "home", path: "/dashboard" },
  { label: "Orders", icon: "orders", path: "/orders" },
  { label: "Services", icon: "services", path: "/services" },
  { label: "Alerts", icon: "alerts", path: "/alerts" },
  { label: "Profile", icon: "profile", path: "/profile" },
];

const NavIcon = ({ type, active }) => {
  const p = {
    width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
  };
  switch (type) {
    case "home":
      return (<svg {...p}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>);
    case "orders":
      return active ? (
        <svg {...p} fill="currentColor" stroke="none">
          <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
          <path d="M8 12h8M8 16h8M8 8h4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : (
        <svg {...p}><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h8M8 8h4" /></svg>
      );
    case "services":
      return (<svg {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>);
    case "alerts":
      return (<svg {...p}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>);
    case "profile":
      return (<svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>);
    default:
      return null;
  }
};

const Logo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#2fb3c8" strokeWidth="1.8">
    <rect x="4" y="3" width="16" height="18" rx="3" />
    <circle cx="12" cy="13" r="4" />
    <circle cx="8" cy="6.5" r="0.8" fill="#2fb3c8" />
  </svg>
);

export default function MyOrders() {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qrOrder, setQrOrder] = useState(null); // order whose QR is open

  // Load orders (swap the timeout for your real API call)
  useEffect(() => {
    const t = setTimeout(() => {
      setOrders(initialOrders);
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, []);

  // Add a freshly submitted booking (from CustomerOrders.jsx) once, then clear the router state
  useEffect(() => {
    const nb = state?.newBooking;
    if (!nb || loading) return;
    setOrders((prev) => (prev.some((o) => o.id === nb.id) ? prev : [nb, ...prev]));
    navigate(pathname, { replace: true, state: null });
  }, [state, loading, navigate, pathname]);

  const activeOrders = useMemo(() => orders.filter((o) => !o.completed), [orders]);
  const completedCount = useMemo(() => orders.filter((o) => o.completed).length, [orders]);

  const markDone = (id) =>
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, completed: true, status: "Completed" } : o)));

  return (
    <>
      <style>{css}</style>

      <div className="lg-app">
        {/* Navigation: bottom bar on phone/tablet, left sidebar on desktop */}
        <nav className="lg-nav" aria-label="Main navigation">
          <div className="lg-nav-brand">
            <div className="lg-logo"><Logo /></div>
            <span>LaundryGo</span>
          </div>
          {navItems.map((item) => {
            const active = item.path === "/orders" ? pathname.startsWith("/orders") : pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`lg-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <NavIcon type={item.icon} active={active} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="lg-main">
          {/* Header */}
          <header className="lg-header">
            <div className="lg-header-inner">
              <div className="lg-header-top">
                <div className="lg-brand">
                  <div className="lg-logo"><Logo /></div>
                  <span className="lg-brand-name">LaundryGo</span>
                </div>
                <div className="lg-header-actions">
                  <button type="button" className="lg-bell" aria-label="Notifications" onClick={() => navigate("/alerts")}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9z" />
                      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                    </svg>
                    <span className="lg-bell-dot" />
                  </button>
                  <button type="button" className="lg-avatar" aria-label="Profile" onClick={() => navigate("/profile")}>MS</button>
                </div>
              </div>
              <h1 className="lg-title">My Orders</h1>
              <p className="lg-sub">{activeOrders.length} active · {completedCount} completed</p>
            </div>
          </header>

          <main className="lg-content">
            <div className="lg-section-title">
              <span>Active Orders</span>
              <span className="lg-count">{activeOrders.length}</span>
            </div>

            {loading && <p className="lg-empty">Loading your orders…</p>}
            {!loading && activeOrders.length === 0 && (
              <p className="lg-empty">No active orders yet. Book your first laundry from the Services page.</p>
            )}

            <div className="lg-grid">
              {activeOrders.map((o) => (
                <article className={`lg-card${o.ready ? " is-ready" : ""}`} key={o.id}>
                  <div className="lg-row">
                    <div className="lg-card-left">
                      <span className="lg-order-id">#{o.id}</span>
                      <span className="lg-tag">BOOKING</span>
                    </div>
                    <span className="lg-price">{o.price}</span>
                  </div>

                  <div className="lg-row lg-details-row">
                    <div className="lg-details-col">
                      <span className="lg-details">{o.details}</span>
                      {o.ready && <span className="lg-ready-text">🎉 Ready to pick up!</span>}
                    </div>
                    <span className={`lg-status ${o.statusClass}`}>{o.status}</span>
                  </div>

                  {/* Verified order (LG-2002 style) */}
                  {o.verified && (
                    <div className="lg-verified">
                      <span className="lg-verified-chip">✔ Order Verified</span>
                      <span className="lg-verified-note">{o.note}</span>
                    </div>
                  )}

                  {/* Ready for pickup: extra details */}
                  {o.ready && (
                    <dl className="lg-info">
                      <div><dt>Order ID</dt><dd>#{o.id}</dd></div>
                      <div><dt>Customer</dt><dd>{o.customer}</dd></div>
                      <div><dt>Collected by</dt><dd className="ok">{o.collectedBy}</dd></div>
                      <div><dt>QR Status</dt><dd className="ok">{o.qrStatus}</dd></div>
                    </dl>
                  )}

                  {o.ready ? (
                    <>
                      <p className="lg-qr-note">{o.qrNote}</p>
                      <div className="lg-pickup-row">
                        <button type="button" className="lg-btn-pickup" disabled>READY FOR PICKUP ✓</button>
                        <div className="lg-qr-wrap">
                          <button type="button" className="lg-qr-btn" aria-label="Show QR code" onClick={() => setQrOrder(o)}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2fb3c8" strokeWidth="2">
                              <rect x="3" y="3" width="7" height="7" rx="1" />
                              <rect x="14" y="3" width="7" height="7" rx="1" />
                              <rect x="3" y="14" width="7" height="7" rx="1" />
                              <path d="M14 14h3v3h-3zM19 19h2M19 14h2" />
                            </svg>
                          </button>
                          <span className="lg-qr-label">QR</span>
                        </div>
                      </div>
                      <button type="button" className="lg-btn-done" onClick={() => markDone(o.id)}>Done</button>
                    </>
                  ) : (
                    <button type="button" className="lg-btn-track" onClick={() => navigate(`/orders/${o.id}`)}>
                      TRACK BOOKING
                    </button>
                  )}
                </article>
              ))}
            </div>
          </main>
        </div>

        {/* QR modal */}
        {qrOrder && (
          <div className="lg-modal-bg" role="dialog" aria-modal="true" aria-label="Pickup QR code" onClick={() => setQrOrder(null)}>
            <div className="lg-modal" onClick={(e) => e.stopPropagation()}>
              <h2>Pickup QR</h2>
              <p>#{qrOrder.id}</p>
              <div className="lg-qr-box" aria-hidden="true">QR</div>
              <small>{qrOrder.qrNote}</small>
              <button type="button" className="lg-btn-track" onClick={() => setQrOrder(null)}>CLOSE</button>
            </div>
          </div>
        )}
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
  background: #f4f7f9;
  color: #1c2b36;
  -webkit-font-smoothing: antialiased;
}

button { font-family: inherit; }
button:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.lg-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 88px; }
.lg-main { width: 100%; }

/* Header */
.lg-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff; padding: 24px 20px 20px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.lg-header-inner { max-width: 1100px; margin: 0 auto; }
.lg-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.lg-brand { display: flex; align-items: center; gap: 8px; }
.lg-brand-name { font-size: 14px; font-weight: 700; letter-spacing: 0.2px; }
.lg-logo {
  width: 28px; height: 28px; background: #fff; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.lg-logo svg { width: 18px; height: 18px; }
.lg-header-actions { display: flex; align-items: center; gap: 10px; }
.lg-bell {
  position: relative; width: 34px; height: 34px; border-radius: 50%; border: none;
  background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.lg-bell-dot {
  position: absolute; top: 7px; right: 8px; width: 7px; height: 7px;
  background: #ff5a5f; border-radius: 50%; border: 1px solid #3bb9cc;
}
.lg-avatar {
  width: 34px; height: 34px; border-radius: 50%; border: none;
  background: #fff; color: #1c7d90; font-size: 12px; font-weight: 800; cursor: pointer;
}
.lg-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.lg-sub { font-size: 11px; opacity: 0.92; }

/* Content */
.lg-content { padding: 20px 16px 0; max-width: 1100px; margin: 0 auto; }
.lg-section-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 14px; font-weight: 800; margin-bottom: 14px; padding-left: 2px;
}
.lg-count {
  background: #d7f1f5; color: #1c7d90; font-size: 11px; font-weight: 800;
  min-width: 22px; height: 22px; border-radius: 11px; padding: 0 6px;
  display: inline-flex; align-items: center; justify-content: center;
}
.lg-empty { padding: 24px 4px; font-size: 13px; color: #5f6e7a; }
.lg-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }

/* Card */
.lg-card {
  background: #fff; border-radius: 18px; padding: 16px;
  box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  display: flex; flex-direction: column;
}
.lg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.lg-card-left { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lg-order-id { font-size: 14px; font-weight: 800; }
.lg-tag {
  background: #2fb3c8; color: #fff; font-size: 9px; font-weight: 800;
  letter-spacing: 0.4px; padding: 3px 7px; border-radius: 5px;
}
.lg-price { font-size: 15px; font-weight: 800; }
.lg-details-row { margin-top: 4px; margin-bottom: 12px; align-items: flex-start; }
.lg-details-col { display: flex; flex-direction: column; gap: 4px; }
.lg-details { font-size: 12px; color: #5f6e7a; }
.lg-ready-text { font-size: 12px; font-weight: 700; color: #15803d; }

/* Status pills */
.lg-status { font-size: 10px; font-weight: 700; padding: 4px 10px; border-radius: 12px; white-space: nowrap; }
.lg-status.pending { background: #ffe9d6; color: #b94a00; }
.lg-status.washing { background: #d9f2f6; color: #1c7d90; }
.lg-status.processing { background: #d4f1f6; color: #1c7d90; }
.lg-status.ready { background: #d8f6e2; color: #15803d; }

/* Verified block */
.lg-verified {
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
  background: #eefaf2; border: 1px solid #cfeedb; border-radius: 12px;
  padding: 10px 12px; margin-bottom: 12px;
}
.lg-verified-chip { font-size: 11px; font-weight: 800; color: #15803d; }
.lg-verified-note { font-size: 11.5px; color: #4b6a58; }

/* Info rows (ready card) */
.lg-info { margin-bottom: 10px; }
.lg-info div {
  display: flex; justify-content: space-between; gap: 10px;
  padding: 7px 0; border-bottom: 1px solid #eef2f5; font-size: 12px;
}
.lg-info div:last-child { border-bottom: none; }
.lg-info dt { color: #6f7d89; }
.lg-info dd { font-weight: 800; text-align: right; }
.lg-info dd.ok { color: #15803d; }

/* Buttons */
.lg-btn-track {
  margin-top: auto; width: 100%; height: 38px; border: none; border-radius: 19px;
  background: #2fb3c8; color: #fff; font-size: 11px; font-weight: 800; letter-spacing: 0.6px; cursor: pointer;
  transition: background 0.2s ease, transform 0.1s ease;
}
.lg-btn-track:hover { background: #28a3b7; }
.lg-btn-track:active { transform: scale(0.98); }

.lg-qr-note { font-size: 11px; color: #6f7d89; margin-bottom: 8px; }
.lg-pickup-row { margin-top: auto; display: flex; align-items: center; gap: 10px; }
.lg-btn-pickup {
  flex: 1; height: 38px; border: none; border-radius: 19px;
  background: #d8f6e2; color: #15803d; font-size: 11px; font-weight: 800; letter-spacing: 0.5px;
}
.lg-qr-wrap { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.lg-qr-btn {
  width: 40px; height: 40px; border: none; border-radius: 10px; background: #d9f2f6;
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  transition: background 0.2s ease;
}
.lg-qr-btn:hover { background: #c4ebf1; }
.lg-qr-label { font-size: 9px; font-weight: 700; color: #1c7d90; }
.lg-btn-done {
  margin-top: 10px; width: 100%; height: 36px; border-radius: 18px;
  border: 1.5px solid #2fb3c8; background: #fff; color: #1c8ea4;
  font-size: 11px; font-weight: 800; cursor: pointer;
  transition: background 0.2s ease;
}
.lg-btn-done:hover { background: #eefafc; }

/* QR modal */
.lg-modal-bg {
  position: fixed; inset: 0; background: rgba(15, 30, 40, 0.55);
  display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 50;
}
.lg-modal {
  width: 100%; max-width: 320px; background: #fff; border-radius: 22px; padding: 22px;
  display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;
}
.lg-modal h2 { font-size: 17px; font-weight: 800; }
.lg-modal p { font-size: 12px; color: #6f7d89; }
.lg-modal small { font-size: 11px; color: #6f7d89; margin-bottom: 8px; }
.lg-qr-box {
  width: 180px; height: 180px; border-radius: 16px; background: #eefafc; border: 2px dashed #2fb3c8;
  display: flex; align-items: center; justify-content: center;
  font-size: 32px; font-weight: 800; color: #2fb3c8; margin: 8px 0;
}

/* Navigation (bottom bar) */
.lg-nav {
  position: fixed; left: 0; right: 0; bottom: 0; height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4; box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06); z-index: 20;
}
.lg-nav-brand { display: none; }
.lg-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89; font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 56px; padding: 6px 4px; border-radius: 10px;
}
.lg-nav-item.active { color: #1c8ea4; font-weight: 700; }

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .lg-app { padding-bottom: 100px; }
  .lg-header { padding: 32px 32px 28px; border-radius: 0 0 36px 36px; }
  .lg-title { font-size: 28px; }
  .lg-sub { font-size: 13px; }
  .lg-content { padding: 28px 32px 0; }
  .lg-section-title { font-size: 16px; margin-bottom: 18px; }
  .lg-grid { grid-template-columns: repeat(2, 1fr); gap: 18px; align-items: start; }
  .lg-card { padding: 20px; }
  .lg-order-id { font-size: 15px; }
  .lg-price { font-size: 17px; }
  .lg-details, .lg-ready-text { font-size: 13px; }
  .lg-info div { font-size: 13px; }

  .lg-nav {
    left: 50%; right: auto; transform: translateX(-50%);
    width: min(560px, calc(100% - 48px)); bottom: 16px; height: 70px;
    border: 1px solid #eef1f4; border-radius: 22px; box-shadow: 0 8px 28px rgba(20, 50, 70, 0.14);
  }
  .lg-nav-item { font-size: 11px; min-width: 72px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .lg-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }
  .lg-nav {
    position: sticky; top: 0; left: auto; bottom: auto; transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .lg-nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-size: 18px; font-weight: 800; color: #1c8ea4; padding: 4px 12px 24px;
  }
  .lg-nav-brand .lg-logo { width: 32px; height: 32px; border: 1px solid #d7e9ee; }
  .lg-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px;
    transition: background 0.2s ease;
  }
  .lg-nav-item:hover { background: #f0f6f8; }
  .lg-nav-item.active { background: #e3f4f7; }

  /* Brand lives in the sidebar on desktop */
  .lg-brand { visibility: hidden; }

  .lg-header { padding: 36px 48px 32px; border-radius: 0 0 40px 40px; }
  .lg-title { font-size: 32px; }
  .lg-content { padding: 36px 48px 48px; }
  .lg-section-title { font-size: 18px; }
  .lg-grid { gap: 22px; }
  .lg-card { padding: 22px; transition: box-shadow 0.2s ease, transform 0.2s ease; }
  .lg-card:hover { box-shadow: 0 10px 26px rgba(20, 50, 70, 0.13); transform: translateY(-2px); }
}

@media (min-width: 1360px) {
  .lg-grid { grid-template-columns: repeat(3, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;
