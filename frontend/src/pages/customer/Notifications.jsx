import { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/* =====================================================================
   Notifications.jsx  –  LaundryGo "Notifications" (Alerts) screen
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Route:  <Route path="/alerts" element={<Notifications />} />
   ===================================================================== */

/* ---- Sample data (replace with your API) ----
   `to`     = where the action button goes
   `action` = button label (leave empty for no button)            */
const initialNotifications = [
  {
    id: 1, icon: "🔔", title: "Booking Submitted!", time: "Just now", unread: true,
    text: "Your booking #LG-1001 has been submitted and is waiting for owner approval.",
    action: "VIEW BOOKING", to: "/orders/LG-1001",
  },
  {
    id: 2, icon: "⚖️", title: "Your laundry has been weighed.", time: "Just now", unread: true,
    text: "Your estimated weight was 6 kg. Our staff measured your laundry at 6.5 kg. Updated Total: ₱325",
    action: "VIEW ORDER", to: "/orders",
  },
  {
    id: 3, icon: "🔔", title: "Laundry Ready", time: "5 minutes ago", unread: true,
    text: "Your Order #LAU-2026-0158 is ready for pickup.",
    action: "", to: "",
  },
  {
    id: 4, icon: "✅", title: "Payment Recorded", time: "Today", unread: false,
    text: "Your ₱200 payment has been recorded for Order #LAU-2026-0158.",
    action: "", to: "",
  },
  {
    id: 5, icon: "🧺", title: "Order Status Updated", time: "Today", unread: false,
    text: "Your laundry is currently being dried.",
    action: "", to: "",
  },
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
      return (<svg {...p}><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h8M8 8h4" /></svg>);
    case "services":
      return (<svg {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>);
    case "alerts":
      return active ? (
        <svg {...p} fill="currentColor">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      ) : (
        <svg {...p}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
      );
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

export default function Notifications() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [items, setItems] = useState(initialNotifications);

  const unreadCount = useMemo(() => items.filter((n) => n.unread).length, [items]);

  const markRead = (id) =>
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, unread: false })));

  const openAction = (n) => {
    markRead(n.id);
    if (n.to) navigate(n.to);
  };

  return (
    <>
      <style>{css}</style>

      <div className="nf-app">
        {/* Navigation: bottom bar on phone/tablet, left sidebar on desktop */}
        <nav className="nf-nav" aria-label="Main navigation">
          <div className="nf-nav-brand">
            <div className="nf-logo"><Logo /></div>
            <span>LaundryGo</span>
          </div>
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`nf-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <span className="nf-nav-icon">
                  <NavIcon type={item.icon} active={active} />
                  {item.icon === "alerts" && unreadCount > 0 && <span className="nf-nav-dot" />}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="nf-main">
          {/* Header */}
          <header className="nf-header">
            <div className="nf-header-inner">
              <div className="nf-header-top">
                <div className="nf-brand">
                  <div className="nf-logo"><Logo /></div>
                  <span className="nf-brand-name">LaundryGo</span>
                </div>
                <div className="nf-header-actions">
                  <button type="button" className="nf-bell" aria-label="Notifications">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9z" />
                      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                    </svg>
                    {unreadCount > 0 && <span className="nf-bell-dot" />}
                  </button>
                  <button type="button" className="nf-avatar" aria-label="Profile" onClick={() => navigate("/profile")}>MS</button>
                </div>
              </div>
              <div className="nf-title-row">
                <div>
                  <h1 className="nf-title">Notifications</h1>
                  <p className="nf-sub">{unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}</p>
                </div>
                {unreadCount > 0 && (
                  <button type="button" className="nf-markall" onClick={markAllRead}>Mark all as read</button>
                )}
              </div>
            </div>
          </header>

          <main className="nf-content">
            {items.length === 0 && <p className="nf-empty">No notifications yet.</p>}

            <ul className="nf-list">
              {items.map((n) => (
                <li key={n.id}>
                  <article
                    className={`nf-card${n.unread ? " unread" : ""}`}
                    onClick={() => n.unread && markRead(n.id)}
                  >
                    <span className="nf-icon" aria-hidden="true">{n.icon}</span>

                    <div className="nf-body">
                      <div className="nf-top">
                        <h2 className="nf-card-title">{n.title}</h2>
                        <span className="nf-time">{n.time}</span>
                      </div>
                      <p className="nf-text">{n.text}</p>
                      {n.action && (
                        <button
                          type="button"
                          className="nf-action"
                          onClick={(e) => { e.stopPropagation(); openAction(n); }}
                        >
                          {n.action}
                        </button>
                      )}
                    </div>

                    {n.unread && <span className="nf-unread-dot" aria-label="Unread" />}
                  </article>
                </li>
              ))}
            </ul>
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
ul { list-style: none; }
button:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.nf-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 92px; }
.nf-main { width: 100%; }

/* Header */
.nf-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 22px 20px 20px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.nf-header-inner { max-width: 900px; margin: 0 auto; }
.nf-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.nf-brand { display: flex; align-items: center; gap: 8px; }
.nf-brand-name { font-size: 14px; font-weight: 700; }
.nf-logo {
  width: 28px; height: 28px; background: #fff; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.nf-logo svg { width: 18px; height: 18px; }
.nf-header-actions { display: flex; align-items: center; gap: 10px; }
.nf-bell {
  position: relative; width: 34px; height: 34px; border-radius: 50%; border: none;
  background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center; cursor: default;
}
.nf-bell-dot {
  position: absolute; top: 7px; right: 8px; width: 7px; height: 7px;
  background: #ff5a5f; border-radius: 50%; border: 1px solid #3bb9cc;
}
.nf-avatar {
  width: 34px; height: 34px; border-radius: 50%; border: none;
  background: #fff; color: #1c7d90; font-size: 12px; font-weight: 800; cursor: pointer;
}

.nf-title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
.nf-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.nf-sub { font-size: 12px; opacity: 0.92; }
.nf-markall {
  background: rgba(255, 255, 255, 0.2); border: none; color: #fff;
  font-size: 11px; font-weight: 700; padding: 7px 12px; border-radius: 14px; cursor: pointer;
  white-space: nowrap; transition: background 0.2s ease;
}
.nf-markall:hover { background: rgba(255, 255, 255, 0.32); }

/* Content */
.nf-content { max-width: 900px; margin: 0 auto; padding: 16px 16px 0; }
.nf-empty { padding: 28px 4px; font-size: 13px; color: #5f6e7a; text-align: center; }
.nf-list { display: flex; flex-direction: column; gap: 12px; }

/* Card */
.nf-card {
  position: relative;
  display: flex; align-items: flex-start; gap: 12px;
  background: #fff;
  border-radius: 16px;
  border-left: 3px solid transparent;
  padding: 14px 16px 14px 12px;
  box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.nf-card.unread { border-left-color: #2fb3c8; cursor: pointer; }

.nf-icon {
  width: 38px; height: 38px; border-radius: 12px; flex-shrink: 0;
  background: #d9f2f6; font-size: 18px;
  display: flex; align-items: center; justify-content: center;
}

.nf-body { flex: 1; min-width: 0; }
.nf-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding-right: 14px; }
.nf-card-title { font-size: 14px; font-weight: 800; line-height: 1.3; }
.nf-time { font-size: 10.5px; color: #6f7d89; white-space: nowrap; margin-top: 2px; }
.nf-card:not(.unread) .nf-top { padding-right: 0; }
.nf-text { font-size: 12.5px; line-height: 1.5; color: #5f6e7a; margin-top: 4px; }

.nf-action {
  margin-top: 10px; height: 32px; padding: 0 16px;
  border: none; border-radius: 16px;
  background: #2fb3c8; color: #fff;
  font-size: 11px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer;
  transition: background 0.2s ease, transform 0.1s ease;
}
.nf-action:hover { background: #28a3b7; }
.nf-action:active { transform: scale(0.97); }

.nf-unread-dot {
  position: absolute; top: 18px; right: 14px;
  width: 8px; height: 8px; border-radius: 50%; background: #2fb3c8;
}

/* Navigation (bottom bar) */
.nf-nav {
  position: fixed; left: 0; right: 0; bottom: 0; height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4; box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06); z-index: 20;
}
.nf-nav-brand { display: none; }
.nf-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89; font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 56px; padding: 6px 4px; border-radius: 10px;
}
.nf-nav-item.active { color: #1c8ea4; font-weight: 700; }
.nf-nav-icon { position: relative; display: flex; }
.nf-nav-dot {
  position: absolute; top: 0; right: 1px; width: 8px; height: 8px;
  background: #ff5a5f; border-radius: 50%; border: 1.5px solid #fff;
}

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .nf-app { padding-bottom: 100px; }
  .nf-header { padding: 28px 32px; border-radius: 0 0 36px 36px; }
  .nf-title { font-size: 28px; }
  .nf-sub { font-size: 14px; }
  .nf-markall { font-size: 12px; padding: 8px 14px; }

  .nf-content { padding: 24px 32px 0; }
  .nf-list { gap: 14px; }
  .nf-card { padding: 18px 20px 18px 16px; gap: 14px; }
  .nf-icon { width: 44px; height: 44px; font-size: 20px; }
  .nf-card-title { font-size: 15px; }
  .nf-text { font-size: 13.5px; }
  .nf-time { font-size: 11.5px; }
  .nf-action { height: 36px; font-size: 12px; }

  .nf-nav {
    left: 50%; right: auto; transform: translateX(-50%);
    width: min(560px, calc(100% - 48px)); bottom: 16px; height: 70px;
    border: 1px solid #eef1f4; border-radius: 22px; box-shadow: 0 8px 28px rgba(20, 50, 70, 0.14);
  }
  .nf-nav-item { font-size: 11px; min-width: 72px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .nf-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .nf-nav {
    position: sticky; top: 0; left: auto; bottom: auto; transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .nf-nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-size: 18px; font-weight: 800; color: #1c8ea4; padding: 4px 12px 24px;
  }
  .nf-nav-brand .nf-logo { width: 32px; height: 32px; border: 1px solid #d7e9ee; }
  .nf-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px;
    transition: background 0.2s ease;
  }
  .nf-nav-item:hover { background: #f0f6f8; }
  .nf-nav-item.active { background: #e3f4f7; }
  .nf-nav-dot { right: -1px; }

  /* Brand lives in the sidebar on desktop */
  .nf-brand { visibility: hidden; }

  .nf-header { padding: 32px 48px 30px; border-radius: 0 0 40px 40px; }
  .nf-title { font-size: 32px; }
  .nf-content { padding: 32px 48px 48px; }
  .nf-card:hover { box-shadow: 0 10px 26px rgba(20, 50, 70, 0.13); transform: translateY(-1px); }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;
