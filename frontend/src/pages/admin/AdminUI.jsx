import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "../../styles/admin.css";
import "../../styles/admin-improved.css";
import {
  PAYMENT_METHODS,
  PENDING,
  REJECTED,
  confirmPayment,
  currentAccount,
  editPayment,
  getNotifications,
  getOrders,
  logout,
  peso,
  undoPayment,
  validatePaymentForm,
  validateReason,
} from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — SHARED ICONS                            ║
   ╚═══════════════════════════════════════════════════╝ */

const ICON_PATHS = {
  search:    <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  back:      <path d="M19 12H5M11 6l-6 6 6 6" />,
  x:         <path d="M6 6l12 12M18 6L6 18" />,
  check:     <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus:      <path d="M12 5v14M5 12h14" />,
  download:  <><path d="M12 3v12M6 11l6 6 6-6" /><path d="M4 20h16" /></>,
  eye:       <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff:    <><path d="M17.9 17.9A9.9 9.9 0 0 1 12 19C5.6 19 2 12 2 12A18 18 0 0 1 6.1 6.1M9.9 4.2A9 9 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.4 3.6M15 15a3 3 0 0 1-4.24-4.24" /><path d="M3 3l18 18" /></>,
  grid:      <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  clipboard: <><rect x="6" y="4" width="12" height="17" rx="2.5" /><path d="M9.5 4h5v3h-5zM9.5 12h5M9.5 16h3" /></>,
  users:     <><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.5 0 4.5 1.8 4.5 4.5" /></>,
  peso:      <><circle cx="12" cy="12" r="9" /><text x="12" y="16.3" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor" stroke="none">₱</text></>,
  package:   <><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="M3 8v9l9 5 9-5V8" /><path d="M12 13v9" /></>,
  bell:      <><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></>,
  settings:  <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></>,
  services:  <><path d="M20.5 12a8.5 8.5 0 1 1-3.2-6.6" /><path d="M8.5 12l2.6 2.6L19.5 6.5" /></>,
  report:    <><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h5M14 2v5h5" /></>,
  audit:     <><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" /><path d="M8 12h8M8 16h8M8 8h4" /></>,
  logout:    <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>,
  /* ── payment-page icons ── */
  cash:          <><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M2 10h20M6 14h.01"/><circle cx="12" cy="12" r="2"/></>,
  wallet:        <><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 2H8l-4 5h16l-4-5z"/><circle cx="17" cy="13" r="1"/></>,
  "clock-check": <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="m7 15 2 2 4-4" /></>,
  "alert-circle": <><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></>,
  edit:          <><path d="m14.5 4.5 5 5M4 20l4.3-.8L19 8.5 15.5 5 4.8 15.7z"/></>,
  scale:         <><path d="M12 3v18M6 6l-3 6a3 3 0 0 0 6 0L6 6z"/><path d="M18 6l-3 6a3 3 0 0 0 6 0L18 6z"/><path d="M4 21h16"/></>,
  phone:         <><path d="M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-2l-4-2-2 2a14 14 0 0 1-6-6l2-2z"/></>,
  /* ── user-management icons ── */
  crown:    <><path d="m2 20 3-9 7 5 7-5 3 9H2z"/><circle cx="12" cy="6" r="2"/><circle cx="4" cy="8" r="2"/><circle cx="20" cy="8" r="2"/></>,
  "user-off":<><path d="M17 17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-1a7 7 0 0 1 7-7M2 2l20 20"/><circle cx="13" cy="7" r="4"/></>,
  key:      <><circle cx="8" cy="12" r="4"/><path d="m14 8 6 6-3 3-1-1"/><path d="m16.5 10.5 1-1"/></>,
  user:     <><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/></>,
  /* ── reports-page icons ── */
  coin:     <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.4-1.5 2-2.5 3M12 16h.01"/></>,
  receipt:  <><path d="M4 2h16v20l-2-1-2 1-2-1-2 1-2-1-2 1-2-1V2z"/><path d="M8 7h8M8 11h8M8 15h4"/></>,
  hourglass:<><path d="M5 2h14M5 22h14M7 2v5l5 5-5 5v3M17 2v5l-5 5 5 5v3"/></>,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>,
  "bar-chart":<><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="9" width="4" height="12" rx="1"/></>,
  chevron:  <path d="m6 9 6 6 6-6" />,
  /* ── audit-log icons ── */
  "shield-lock":   <><path d="M12 2l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><rect x="9" y="11" width="6" height="4" rx="1"/><path d="M12 11V9a2 2 0 0 1 4 0"/></>,
  "shield-x":      <><path d="M12 2l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="m9.5 9.5 5 5M14.5 9.5l-5 5"/></>,
  "shield-check":  <><path d="M12 2l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  "list-details":  <><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="7" cy="6" r="1"/><circle cx="7" cy="12" r="1"/><circle cx="7" cy="18" r="1"/></>,
  "alert-triangle":<><path d="m10.3 3.3-7.1 12.3A2 2 0 0 0 5 19h14a2 2 0 0 0 1.7-3.4L13.7 3.3a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 16h.01"/></>,
  login:           <><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/></>,
  "package-import":<><path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 1 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 .27"/><path d="m7.5 4.27 9 5.15M3.3 7 12 12M12 12v9.5"/></>,
  arrowright:      <path d="M5 12h14M13 6l6 6-6 6" />,
  /* ── settings-page icons ── */
  "building-store":<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/><path d="M3 9h18"/></>,
  clock:           <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></>,
  "map-pin":       <><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z"/><circle cx="12" cy="9" r="2.5"/></>,
  envelope:        <><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/></>,
  "wash-machine":  <><rect x="3" y="2" width="18" height="20" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M6 6h.01M9 6h.01"/><path d="M10.5 11a2.5 2.5 0 0 1 3 0"/></>,
  spinner:         <><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></>,
};

/* ── Shared name helpers ─────────────────────────────────
   getInitials(name, role) — strips parenthetical suffixes,
   takes first letter of up to 2 words. Falls back to
   first letter of name + first letter of role if the
   cleaned name is a single word.
   cleanDisplayName(name) — strips " (Role)" suffix.
   ────────────────────────────────────────────────────── */
export function getInitials(name = "", role = "") {
  const clean = name.trim().replace(/\s*\(.*?\)\s*/g, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1 && role) {
    return (words[0][0] + role[0]).toUpperCase();
  }
  return (words[0]?.[0] ?? "?").toUpperCase();
}

export function cleanDisplayName(name = "") {
  return name.replace(/\s*\(.*?\)\s*$/, "").trim();
}

export function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — SIDEBAR NAVIGATION                      ║
   ╚═══════════════════════════════════════════════════╝ */

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard",      label: "Dashboard",       icon: "grid" },
      { to: "/admin/notifications",  label: "Notifications",   icon: "bell",      badge: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders",         label: "Order Queue",     icon: "clipboard" },
      { to: "/admin/payments",       label: "Payments",        icon: "peso" },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/admin/users",          label: "Users",           icon: "users" },
      { to: "/admin/services",       label: "Services & Prices",icon: "services" },
      { to: "/admin/reports",        label: "Reports",         icon: "report" },
      { to: "/admin/audit-log",      label: "Audit Log",       icon: "audit" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { to: "/admin/settings",       label: "Shop Settings",   icon: "settings" },
    ],
  },
];

/* Logo SVG */
function LogoMark({ size = 28 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="#2a9fc2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="24" r="16" />
      <circle cx="24" cy="25" r="8" />
      <path d="M17 25c2-3 5-3 7 0s5 3 7 0" />
      <path d="M14 11h.01M19 11h.01" />
    </svg>
  );
}

function SidebarNav() {
  const navigate = useNavigate();
  const me = currentAccount();
  const notes = getNotifications();
  const unread = notes.filter((n) => !n.read).length;

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <aside className="ad-sidebar">
      <NavLink to="/admin/dashboard" className="ad-sidebar-logo">
        <div style={{ width: 36, height: 36, background: "#fff", borderRadius: 10, border: "1px solid #dff1f5", display: "grid", placeItems: "center" }}>
          <LogoMark size={22} />
        </div>
        <span>
          LaundryGo
          <small>Admin</small>
        </span>
      </NavLink>

      {NAV_GROUPS.map((group) => (
        <div className="ad-nav-group" key={group.label}>
          <div className="ad-nav-label">{group.label}</div>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => "ad-nav-item" + (isActive ? " active" : "")}
            >
              <Icon name={item.icon} size={16} />
              {item.label}
              {item.badge && unread > 0 && (
                <span className="ad-nav-badge">{unread}</span>
              )}
            </NavLink>
          ))}
        </div>
      ))}

      <div className="ad-sidebar-footer">
        {me && (
          <div className="ad-sidebar-user">
            <div className="ad-avatar" aria-hidden="true">
              {getInitials(me.name, me.role)}
            </div>
            <div>
              <strong>{cleanDisplayName(me.name)}</strong>
              <small>{me.role}</small>
            </div>
          </div>
        )}
        <button type="button" className="ad-sidebar-logout" onClick={handleLogout}>
          <Icon name="logout" size={15} />
          Log Out
        </button>
      </div>
    </aside>
  );
}

function MobileNav() {
  const navigate = useNavigate();
  const notes = getNotifications();
  const unread = notes.filter((n) => !n.read).length;

  const flat = NAV_GROUPS.flatMap((g) => g.items);

  return (
    <nav className="ad-mobile-nav" aria-label="Admin navigation">
      <div className="ad-mobile-nav-inner">
        {flat.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => "ad-mobile-nav-item" + (isActive ? " active" : "")}
          >
            <Icon name={item.icon} size={20} />
            {item.badge && unread > 0 && (
              <span className="ad-mobile-nav-badge">{unread}</span>
            )}
            {item.label.split(" ")[0]}
          </NavLink>
        ))}
        <button
          type="button"
          className="ad-mobile-nav-item"
          onClick={() => { logout(); navigate("/login"); }}
          style={{ color: "#d93a4a" }}
        >
          <Icon name="logout" size={20} />
          Out
        </button>
      </div>
    </nav>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — PAGE FRAME                              ║
   ╚═══════════════════════════════════════════════════╝ */

export function AdminPage({ title, subtitle, actions, children }) {
  return (
    <div className="ad">
      <div className="ad-layout">
        <SidebarNav />
        <div className="ad-content">
          <main className="ad-page">
            <div className="ad-head">
              <div>
                <h1 className="ad-title">{title}</h1>
                {subtitle && <p className="ad-sub">{subtitle}</p>}
              </div>
              {actions && <div className="ad-actions">{actions}</div>}
            </div>
            {children}
          </main>
        </div>
        <MobileNav />
      </div>
    </div>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 4 — SMALL SHARED PIECES                     ║
   ╚═══════════════════════════════════════════════════╝ */

/* ---------- Keeps a page up to date when data changes ---------- */
export function useStore(getter, deps = []) {
  const [value, setValue] = useState(() => getter());
  const latest = useRef(getter);
  latest.current = getter;

  useEffect(() => {
    setValue(latest.current());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    const refresh = () => setValue(latest.current());
    window.addEventListener("lg-admin-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lg-admin-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return value;
}

/* ---------- Toast notification ---------- */
export function useToastState() {
  const [msg, setMsg] = useState(null);
  const timer = useRef(null);

  const show = useCallback((text, type = "success") => {
    clearTimeout(timer.current);
    setMsg({ text, type });
    timer.current = setTimeout(() => setMsg(null), 2800);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const node = msg ? (
    <div className={"ad-toast " + msg.type} role="status">
      {msg.text}
    </div>
  ) : null;

  return [node, show];
}

/* ---------- Form field with label and error ---------- */
export function Field({ id, label, error, hint, as: Tag = "input", children, ...props }) {
  const describedBy = error ? id + "-err" : hint ? id + "-hint" : undefined;
  return (
    <div className="ad-field">
      {label && <label htmlFor={id}>{label}</label>}
      <Tag
        id={id}
        className={error ? "has-error" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      >
        {children}
      </Tag>
      {error ? (
        <p className="ad-error" id={id + "-err"} role="alert">{error}</p>
      ) : hint ? (
        <p className="ad-hint" id={id + "-hint"}>{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------- Password input with show/hide toggle ---------- */
export function PasswordField({ id, label, error, hint, ...props }) {
  const [show, setShow] = useState(false);
  const describedBy = error ? id + "-err" : hint ? id + "-hint" : undefined;
  return (
    <div className="ad-field">
      {label && <label htmlFor={id}>{label}</label>}
      <div className="ad-pw-wrap">
        <input
          id={id}
          type={show ? "text" : "password"}
          className={error ? "has-error" : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
        <button
          type="button"
          className="ad-pw-eye"
          aria-label={show ? "Hide password" : "Show password"}
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
        >
          <Icon name={show ? "eyeOff" : "eye"} size={16} />
        </button>
      </div>
      {error ? (
        <p className="ad-error" id={id + "-err"} role="alert">{error}</p>
      ) : hint ? (
        <p className="ad-hint" id={id + "-hint"}>{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------- Modal (pop-up window) ---------- */
export function Modal({ title, onClose, footer, wide, children }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = old;
    };
  }, []);

  return (
    <div
      className="ad-overlay"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className={"ad-modal" + (wide ? " wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="ad-modal-head">
          <h2>{title}</h2>
          <button type="button" className="ad-icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="ad-modal-body">{children}</div>
        {footer && <div className="ad-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Confirm modal ---------- */
export function ConfirmModal({ title, text, confirmLabel = "Confirm", danger = false, onConfirm, onCancel }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={"ad-btn " + (danger ? "danger solid" : "primary")}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="ad-confirm-body">
        <p>{text}</p>
      </div>
    </Modal>
  );
}

/* ---------- Colored status pills ---------- */
export function Pill({ tone = "gray", children }) {
  return <span className={"ad-pill tone-" + tone}>{children}</span>;
}

export function statusTone(status) {
  if (status === PENDING) return "amber";
  if (status === REJECTED) return "red";
  if (["Received", "Weighed", "Paid"].includes(status)) return "blue";
  if (["Washing", "Drying", "Folding"].includes(status)) return "teal";
  if (status === "Ready for Pickup") return "green";
  return "gray";
}

export const paymentTone = (state) =>
  state === "paid" ? "green" : state === "pending" ? "amber" : "gray";

export function paymentLabel(order) {
  if (order.payment.state === "paid") return "Paid";
  if (order.payment.state === "pending") return "Awaiting confirmation";
  return order.weight > 0 ? "Unpaid" : "Not weighed yet";
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="ad-empty">
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 5 — PAYMENT WINDOW                          ║
   ╚═══════════════════════════════════════════════════╝ */

export function PaymentModal({ order, mode, onClose, onDone }) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    method: order.payment.method || "GCash",
    amount: String(order.total),
    reference: order.payment.reference || "",
    reason: "",
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [notice, setNotice] = useState("");

  const errors = useMemo(() => {
    const e = validatePaymentForm(form, order, getOrders());
    if (isEdit) {
      const r = validateReason(form.reason, 5);
      if (r) e.reason = r;
    }
    return e;
  }, [form, order, isEdit]);

  const show = (field) =>
    ((touched[field] || submitted) && errors[field]) || serverErrors[field];
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const set = (field) => (e) => {
    let value = e.target.value;
    if (field === "amount") value = value.replace(/[^\d.]/g, "");
    if (field === "reference") value = value.replace(/[^A-Za-z0-9-]/g, "");
    setForm((f) => ({
      ...f,
      [field]: value,
      ...(field === "method" && value === "Cash" ? { reference: "" } : {}),
    }));
    setServerErrors((s) => ({ ...s, [field]: undefined }));
    setNotice("");
  };

  function handleResult(result, message) {
    if (!result.ok) {
      if (result.errors) setServerErrors(result.errors);
      else setNotice(result.error);
      return;
    }
    onDone(message);
  }

  function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;
    const result = isEdit
      ? editPayment(order.id, form)
      : confirmPayment(order.id, form);
    handleResult(result, isEdit ? "Payment updated." : "Payment confirmed.");
  }

  function undo() {
    setSubmitted(true);
    setNotice("");
    if (validateReason(form.reason, 5)) return;
    handleResult(undoPayment(order.id, form.reason), "Payment undone.");
  }

  return (
    <Modal
      title={isEdit ? "Edit payment" : "Confirm payment"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          {isEdit && (
            <button type="button" className="ad-btn danger" onClick={undo}>
              Undo payment
            </button>
          )}
          <button type="submit" form="payment-form" className="ad-btn primary">
            {isEdit ? "Save changes" : "Confirm paid"}
          </button>
        </>
      }
    >
      <p className="ad-modal-lead">
        Order #{order.id} · {order.customer}
      </p>
      <div className="ad-total">
        <span>Order total</span>
        <strong>{peso(order.total)}</strong>
      </div>

      {notice && (
        <div className="ad-notice error" role="alert">
          {notice}
        </div>
      )}

      <form id="payment-form" onSubmit={submit} noValidate>
        <Field
          id="pm-method"
          as="select"
          label="Payment method"
          error={show("method")}
          value={form.method}
          onChange={set("method")}
          onBlur={blur("method")}
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Field>

        <Field
          id="pm-amount"
          label="Amount (₱)"
          error={show("amount")}
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          value={form.amount}
          onChange={set("amount")}
          onBlur={blur("amount")}
        />

        {form.method !== "Cash" && (
          <Field
            id="pm-ref"
            label="Reference number"
            hint="Copy it from the GCash or Maya receipt."
            error={show("reference")}
            autoComplete="off"
            maxLength={20}
            placeholder="e.g. GC123456"
            value={form.reference}
            onChange={set("reference")}
            onBlur={blur("reference")}
          />
        )}

        {isEdit && (
          <Field
            id="pm-reason"
            as="textarea"
            rows={3}
            label="Reason for the change"
            hint="This is saved in the audit log."
            error={show("reason")}
            maxLength={200}
            value={form.reason}
            onChange={set("reason")}
            onBlur={blur("reason")}
          />
        )}
      </form>
    </Modal>
  );
}
