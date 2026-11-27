import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/* =====================================================================
   Notifications.jsx  –  LaundryGo ADMIN "Notifications"
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), tablet (640–1023px), desktop (1024px+)

   Route:  <Route path="/admin/notifications" element={<Notifications />} />

   Features: All / Unread / Needs action tabs, mark read, mark all read,
   approve / decline booking requests, dismiss, view order.
   ===================================================================== */

/* ---- Sample data (replace with your API) ----
   needsAction = true  → shows Approve / Decline buttons until resolved */
const initialItems = [
  {
    id: 1, type: "booking", icon: "📥", title: "New booking request #LG-1011", time: "Just now", unread: true,
    text: "Sofia Villanueva booked Wash, Dry & Fold (~5 kg) for Sep 8 at 8:00 AM.",
    needsAction: true, resolved: "", to: "/admin/dashboard",
  },
  {
    id: 2, type: "booking", icon: "📥", title: "New booking request #LG-1012", time: "4 minutes ago", unread: true,
    text: "Juan Dela Cruz booked Heavy Laundry (~7 kg) for Sep 8 at 10:00 AM.",
    needsAction: true, resolved: "", to: "/admin/dashboard",
  },
  {
    id: 3, type: "alert", icon: "⚠️", title: "Invalid QR scan", time: "12 minutes ago", unread: true,
    text: "The QR receipt for #LG-2004 was already used. A second pickup attempt was rejected.",
    needsAction: false, resolved: "", to: "/admin/audit-log",
  },
  {
    id: 4, type: "payment", icon: "💰", title: "Payment received", time: "35 minutes ago", unread: false,
    text: "₱200 cash payment recorded by Luis Tan for Order #LAU-2026-0158. Balance: ₱100.",
    needsAction: false, resolved: "", to: "/admin/audit-log",
  },
  {
    id: 5, type: "pickup", icon: "✅", title: "Pickup confirmed", time: "1 hour ago", unread: false,
    text: "Order #LG-2003 was collected by the customer and marked completed.",
    needsAction: false, resolved: "", to: "/admin/audit-log",
  },
  {
    id: 6, type: "system", icon: "🛠️", title: "Daily backup completed", time: "Today", unread: false,
    text: "All booking and payment data was backed up successfully.",
    needsAction: false, resolved: "", to: "",
  },
];

const TABS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "action", label: "Needs action" },
];

const navItems = [
  { label: "Dashboard", icon: "dashboard", path: "/admin/dashboard" },
  { label: "Audit Log", icon: "audit", path: "/admin/audit-log" },
  { label: "Alerts", icon: "alerts", path: "/admin/notifications" },
];

const NavIcon = ({ type, active }) => {
  const p = {
    width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
  };
  switch (type) {
    case "dashboard":
      return (<svg {...p}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>);
    case "audit":
      return (<svg {...p}><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h8M8 8h4" /></svg>);
    case "alerts":
      return (
        <svg {...p} fill={active ? "currentColor" : "none"}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      );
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

  const [items, setItems] = useState(initialItems);
  const [tab, setTab] = useState("all");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const unreadCount = useMemo(() => items.filter((n) => n.unread).length, [items]);
  const actionCount = useMemo(() => items.filter((n) => n.needsAction && !n.resolved).length, [items]);

  const visible = useMemo(() => {
    if (tab === "unread") return items.filter((n) => n.unread);
    if (tab === "action") return items.filter((n) => n.needsAction && !n.resolved);
    return items;
  }, [items, tab]);

  const counts = { all: items.length, unread: unreadCount, action: actionCount };

  const markRead = (id) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  const dismiss = (id) => setItems((prev) => prev.filter((n) => n.id !== id));

  const resolve = (n, result) => {
    // TODO: call your API, e.g. await api.updateBooking(orderId, result)
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, resolved: result, unread: false } : x)));
    setToast(`Booking ${result.toLowerCase()}`);
  };

  const open = (n) => {
    markRead(n.id);
    if (n.to) navigate(n.to);
  };

  const logout = () => {
    // TODO: clear your admin session here
    navigate("/admin/login");
  };

  return (
    <>
      <style>{css}</style>

      <div className="an-app">
        {/* Navigation: bottom bar on phone/tablet, left sidebar on desktop */}
        <nav className="an-nav" aria-label="Admin navigation">
          <div className="an-nav-brand">
            <div className="an-logo"><Logo /></div>
            <div>
              <span>LaundryGo</span>
              <small>Admin</small>
            </div>
          </div>
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`an-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <span className="an-nav-icon">
                  <NavIcon type={item.icon} active={active} />
                  {item.icon === "alerts" && unreadCount > 0 && <span className="an-nav-dot" />}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
          <button type="button" className="an-nav-logout" onClick={logout}>Log Out</button>
        </nav>

        <div className="an-main">
          {/* Header */}
          <header className="an-header">
            <div className="an-header-inner">
              <div className="an-header-top">
                <div className="an-brand">
                  <div className="an-logo"><Logo /></div>
                  <span className="an-brand-name">LaundryGo <em>Admin</em></span>
                </div>
                <button type="button" className="an-logout-sm" onClick={logout}>Log Out</button>
              </div>
              <div className="an-title-row">
                <div>
                  <h1 className="an-title">Notifications</h1>
                  <p className="an-sub">
                    {unreadCount} unread · {actionCount} need{actionCount === 1 ? "s" : ""} action
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button type="button" className="an-markall" onClick={markAllRead}>Mark all as read</button>
                )}
              </div>
            </div>
          </header>

          <main className="an-content">
            <div className="an-tabs" role="tablist" aria-label="Filter notifications">
              {TABS.map((t) => (
                <button
                  type="button" role="tab" key={t.key}
                  aria-selected={tab === t.key}
                  className={`an-tab${tab === t.key ? " active" : ""}`}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                  <span className="an-tab-count">{counts[t.key]}</span>
                </button>
              ))}
            </div>

            {visible.length === 0 && (
              <p className="an-empty">
                {tab === "unread" ? "You're all caught up." : tab === "action" ? "Nothing needs your action right now." : "No notifications yet."}
              </p>
            )}

            <ul className="an-list">
              {visible.map((n) => {
                const pending = n.needsAction && !n.resolved;
                return (
                  <li key={n.id}>
                    <article
                      className={`an-card${n.unread ? " unread" : ""}${pending ? " pending" : ""}`}
                      onClick={() => n.unread && markRead(n.id)}
                    >
                      <span className={`an-icon ${n.type}`} aria-hidden="true">{n.icon}</span>

                      <div className="an-body">
                        <div className="an-top">
                          <h2 className="an-card-title">{n.title}</h2>
                          <span className="an-time">{n.time}</span>
                        </div>
                        <p className="an-text">{n.text}</p>

                        <div className="an-actions">
                          {pending && (
                            <>
                              <button type="button" className="an-btn approve" onClick={(e) => { e.stopPropagation(); resolve(n, "Approved"); }}>Approve</button>
                              <button type="button" className="an-btn decline" onClick={(e) => { e.stopPropagation(); resolve(n, "Declined"); }}>Decline</button>
                            </>
                          )}
                          {n.resolved && (
                            <span className={`an-resolved ${n.resolved.toLowerCase()}`}>
                              {n.resolved === "Approved" ? "✓ Approved" : "✕ Declined"}
                            </span>
                          )}
                          {n.to && (
                            <button type="button" className="an-btn view" onClick={(e) => { e.stopPropagation(); open(n); }}>
                              {n.type === "booking" ? "View booking" : "View details"}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="an-side">
                        {n.unread && <span className="an-unread-dot" aria-label="Unread" />}
                        <button
                          type="button" className="an-dismiss" aria-label={`Dismiss ${n.title}`}
                          onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                        >
                          ×
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </main>
        </div>

        {toast && <div className="an-toast" role="status">{toast}</div>}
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

button { font-family: inherit; color: inherit; }
ul { list-style: none; }
button:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.an-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 92px; }
.an-main { width: 100%; }

/* Header */
.an-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff; padding: 20px 20px 22px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.an-header-inner { max-width: 960px; margin: 0 auto; }
.an-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.an-brand { display: flex; align-items: center; gap: 8px; }
.an-brand-name { font-size: 14px; font-weight: 700; }
.an-brand-name em {
  font-style: normal; font-size: 9px; font-weight: 800; letter-spacing: 0.6px;
  background: rgba(255, 255, 255, 0.25); padding: 3px 7px; border-radius: 6px; margin-left: 4px;
}
.an-logo {
  width: 30px; height: 30px; background: #fff; border-radius: 9px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.an-logo svg { width: 19px; height: 19px; }
.an-logout-sm {
  height: 32px; padding: 0 14px; border-radius: 16px; cursor: pointer;
  background: rgba(255, 255, 255, 0.2); border: none; color: #fff; font-size: 11px; font-weight: 800;
}
.an-title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
.an-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.an-sub { font-size: 12px; opacity: 0.92; }
.an-markall {
  background: rgba(255, 255, 255, 0.2); border: none; color: #fff; cursor: pointer; white-space: nowrap;
  font-size: 11px; font-weight: 700; padding: 7px 12px; border-radius: 14px; transition: background 0.2s ease;
}
.an-markall:hover { background: rgba(255, 255, 255, 0.32); }

/* Content */
.an-content { max-width: 960px; margin: 0 auto; padding: 16px 16px 0; }

.an-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
.an-tabs::-webkit-scrollbar { display: none; }
.an-tab {
  flex: 0 0 auto; display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 14px;
  border-radius: 18px; border: none; background: #fff; cursor: pointer;
  font-size: 12px; font-weight: 700; color: #5f6e7a; box-shadow: 0 2px 8px rgba(20, 50, 70, 0.08);
  transition: background 0.2s ease, color 0.2s ease;
}
.an-tab-count {
  min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; font-size: 10px; font-weight: 800;
  background: #e5eef2; color: #4b5b67; display: inline-flex; align-items: center; justify-content: center;
}
.an-tab.active { background: #2fb3c8; color: #fff; }
.an-tab.active .an-tab-count { background: rgba(255, 255, 255, 0.3); color: #fff; }

.an-empty { padding: 40px 4px; text-align: center; font-size: 13px; color: #5f6e7a; }
.an-list { display: flex; flex-direction: column; gap: 12px; margin-top: 14px; }

/* Card */
.an-card {
  position: relative; display: flex; align-items: flex-start; gap: 12px;
  background: #fff; border-radius: 16px; border-left: 3px solid transparent;
  padding: 14px 12px 14px 12px; box-shadow: 0 4px 14px rgba(20, 50, 70, 0.08);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.an-card.unread { border-left-color: #2fb3c8; cursor: pointer; }
.an-card.pending { border-left-color: #f59e0b; }

.an-icon {
  width: 38px; height: 38px; border-radius: 12px; flex-shrink: 0; font-size: 18px; background: #d9f2f6;
  display: flex; align-items: center; justify-content: center;
}
.an-icon.booking { background: #e3ecff; }
.an-icon.alert { background: #ffe9d6; }
.an-icon.payment, .an-icon.pickup { background: #d8f6e2; }
.an-icon.system { background: #eceff2; }

.an-body { flex: 1; min-width: 0; }
.an-top { display: flex; flex-direction: column; gap: 2px; }
.an-card-title { font-size: 14px; font-weight: 800; line-height: 1.3; }
.an-time { font-size: 10.5px; color: #6f7d89; }
.an-text { font-size: 12.5px; line-height: 1.5; color: #5f6e7a; margin-top: 5px; }

.an-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.an-actions:empty { display: none; }
.an-btn {
  height: 32px; padding: 0 16px; border-radius: 16px; border: none; cursor: pointer;
  font-size: 11px; font-weight: 800; letter-spacing: 0.4px;
  transition: background 0.2s ease, transform 0.1s ease;
}
.an-btn:active { transform: scale(0.97); }
.an-btn.approve { background: #16a34a; color: #fff; }
.an-btn.approve:hover { background: #138a3e; }
.an-btn.decline { background: #fff; border: 1.5px solid #f2b8ba; color: #c4262c; }
.an-btn.decline:hover { background: #fff3f3; }
.an-btn.view { background: #2fb3c8; color: #fff; }
.an-btn.view:hover { background: #28a3b7; }

.an-resolved { font-size: 11.5px; font-weight: 800; padding: 6px 12px; border-radius: 12px; }
.an-resolved.approved { background: #d8f6e2; color: #15803d; }
.an-resolved.declined { background: #fde0e0; color: #c4262c; }

.an-side { display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0; }
.an-unread-dot { width: 8px; height: 8px; border-radius: 50%; background: #2fb3c8; margin-top: 4px; }
.an-dismiss {
  width: 26px; height: 26px; border-radius: 50%; border: none; background: transparent; cursor: pointer;
  font-size: 18px; line-height: 1; color: #8a97a3; transition: background 0.2s ease, color 0.2s ease;
}
.an-dismiss:hover { background: #eef2f5; color: #1c2b36; }

/* Toast */
.an-toast {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: 88px; z-index: 40;
  background: #1c2b36; color: #fff; font-size: 12.5px; font-weight: 600;
  padding: 11px 18px; border-radius: 22px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

/* Navigation (bottom bar) */
.an-nav {
  position: fixed; left: 0; right: 0; bottom: 0; height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4; box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06); z-index: 30;
}
.an-nav-brand, .an-nav-logout { display: none; }
.an-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89; font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 64px; padding: 6px 4px; border-radius: 10px;
}
.an-nav-item.active { color: #1c8ea4; font-weight: 700; }
.an-nav-icon { position: relative; display: flex; }
.an-nav-dot {
  position: absolute; top: 0; right: 1px; width: 8px; height: 8px;
  background: #ff5a5f; border-radius: 50%; border: 1.5px solid #fff;
}

/* ================= TABLET (640px – 1023px) ================= */
@media (min-width: 640px) {
  .an-app { padding-bottom: 100px; }
  .an-header { padding: 28px 32px; border-radius: 0 0 36px 36px; }
  .an-title { font-size: 28px; }
  .an-sub { font-size: 14px; }
  .an-markall { font-size: 12px; padding: 8px 14px; }

  .an-content { padding: 24px 32px 0; }
  .an-card { padding: 18px 16px 18px 16px; gap: 14px; }
  .an-icon { width: 44px; height: 44px; font-size: 20px; }
  .an-top { flex-direction: row; justify-content: space-between; align-items: baseline; gap: 12px; }
  .an-card-title { font-size: 15px; }
  .an-text { font-size: 13.5px; }
  .an-time { font-size: 11.5px; white-space: nowrap; }
  .an-btn { height: 36px; font-size: 12px; }
  .an-toast { bottom: 108px; }

  .an-nav {
    left: 50%; right: auto; transform: translateX(-50%);
    width: min(480px, calc(100% - 48px)); bottom: 16px; height: 70px;
    border: 1px solid #eef1f4; border-radius: 22px; box-shadow: 0 8px 28px rgba(20, 50, 70, 0.14);
  }
  .an-nav-item { font-size: 11px; min-width: 88px; }
}

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .an-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .an-nav {
    position: sticky; top: 0; left: auto; bottom: auto; transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .an-nav-brand {
    display: flex; align-items: center; gap: 10px; padding: 4px 12px 24px;
    font-size: 18px; font-weight: 800; color: #1c8ea4;
  }
  .an-nav-brand small { display: block; font-size: 10px; font-weight: 700; letter-spacing: 0.8px; color: #6f7d89; text-transform: uppercase; }
  .an-nav-brand .an-logo { width: 34px; height: 34px; border: 1px solid #d7e9ee; }
  .an-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px; transition: background 0.2s ease;
  }
  .an-nav-item:hover { background: #f0f6f8; }
  .an-nav-item.active { background: #e3f4f7; }
  .an-nav-dot { right: -1px; }
  .an-nav-logout {
    display: block; margin-top: auto; height: 42px; border-radius: 21px; cursor: pointer;
    background: #fff; border: 1.5px solid #f2b8ba; color: #c4262c; font-size: 13px; font-weight: 800;
    transition: background 0.2s ease;
  }
  .an-nav-logout:hover { background: #fff3f3; }

  /* Brand + logout live in the sidebar on desktop */
  .an-header-top { display: none; }

  .an-header { padding: 34px 48px 30px; border-radius: 0 0 40px 40px; }
  .an-title { font-size: 32px; }
  .an-content { padding: 32px 48px 48px; }
  .an-card { padding: 20px 18px; }
  .an-card:hover { box-shadow: 0 10px 26px rgba(20, 50, 70, 0.13); transform: translateY(-1px); }
  .an-toast { bottom: 32px; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;
