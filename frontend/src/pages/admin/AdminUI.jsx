import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "../../styles/admin.css";
import "../../styles/admin-improved.css";
import "../../styles/animated-icons.css";
import "../../styles/portal.css";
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
   ║  PART 1 — SHARED ICON WRAPPER                     ║
   ╚═══════════════════════════════════════════════════╝ */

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

/* ── Image icon map (public/images/icon/) ──────────────── */
const IMG_ICON_MAP = {
  // ── sidebar / nav ───────────────────────────────────
  grid:              "/images/icon/dashboard.png",
  dashboard:         "/images/icon/dashboard.png",
  home:              "/images/icon/dashboard.png",
  bell:              "/images/icon/bell.png",
  notifications:     "/images/icon/bell.png",
  notification:      "/images/icon/bell.png",
  clipboard:         "/images/icon/order.jpg",
  orders:            "/images/icon/order.jpg",
  queue:             "/images/icon/order.jpg",
  peso:              "/images/icon/peso.png",
  payments:          "/images/icon/peso.png",
  users:             "/images/icon/user.png",
  user:              "/images/icon/user.png",
  customers:         "/images/icon/user.png",
  profile:           "/images/icon/user.png",
  services:          "/images/icon/services.png",
  report:            "/images/icon/report.png",
  reports:           "/images/icon/report.png",
  audit:             "/images/icon/audit.png",
  settings:          "/images/icon/settings.jpg",
  pickup:            "/images/icon/order.jpg",
  // ── general actions ──────────────────────────────────
  package:           "/images/icon/order.jpg",
  plus:              "/images/icon/plus.png",
  download:          "/images/icon/download.png",
  edit:              "/images/icon/edit.png",
  logout:            "/images/icon/logout.png",
  login:             "/images/icon/login.png",
  // ── data / objects ───────────────────────────────────
  coin:              "/images/icon/coin.png",
  receipt:           "/images/icon/receipt.png",
  scale:             "/images/icon/scale.png",
  hourglass:         "/images/icon/hourglass.png",
  calendar:          "/images/icon/calendar.png",
  "bar-chart":       "/images/icon/bar-chart.png",
  "list-details":    "/images/icon/list-details.png",
  crown:             "/images/icon/crown.png",
  "user-off":        "/images/icon/user-off.png",
  key:               "/images/icon/key.png",
  "building-store":  "/images/icon/building-store.png",
  clock:             "/images/icon/clock.png",
  "map-pin":         "/images/icon/map-pin.png",
  envelope:          "/images/icon/envelope.png",
  phone:             "/images/icon/phone.png",
  "wash-machine":    "/images/icon/wash-machine.png",
  spinner:           "/images/icon/spinner.png",
  more:              "/images/icon/more.png",
  arrowright:        "/images/icon/arrowright.png",
  chevron:           "/images/icon/chevron.png",
  "chevron-right":   "/images/icon/chevron.png",
  "chevron-left":    "/images/icon/chevronleft.png",
  "arrow-left":      "/images/icon/arrowleft.png",
  back:              "/images/icon/arrowleft.png",
  "arrow-right":     "/images/icon/arrowright.png",
  "more-horizontal": "/images/icon/more.png",
  trash:             "/images/icon/edit.png",
  "eye-off":         "/images/icon/shield-x.png",
  eye:               "/images/icon/shield-check.png",
  check:             "/images/icon/shield-check.png",
  x:                 "/images/icon/shield-x.png",
  search:            "/images/icon/list-details.png",
  filter:            "/images/icon/list-details.png",
  refresh:           "/images/icon/spinner.png",
  "image-plus":      "/images/icon/plus.png",
  camera:            "/images/icon/plus.png",
  banknote:          "/images/icon/coin.png",
  smartphone:        "/images/icon/phone.png",
  "package-check":   "/images/icon/order.jpg",
  shirt:             "/images/icon/press.png",
  wind:              "/images/icon/heavy.png",
  "circle-check":    "/images/icon/shield-check.png",
  "file-search":     "/images/icon/audit.png",
  sparkles:          "/images/icon/crown.png",
  "chart-column":    "/images/icon/bar-chart.png",
  "trending-up":     "/images/icon/bar-chart.png",
  coins:             "/images/icon/coin.png",
  wallet:            "/images/icon/coin.png",
  list:              "/images/icon/list-details.png",
  shield:            "/images/icon/shield-check.png",
  "shield-alert":    "/images/icon/alert-triangle.png",
  store:             "/images/icon/building-store.png",
  mail:              "/images/icon/envelope.png",
  save:              "/images/icon/settings.jpg",
  "peso-sign":       "/images/icon/peso.png",
  // ── status / shield ──────────────────────────────────
  "shield-lock":     "/images/icon/shield-lock.png",
  "shield-x":        "/images/icon/shield-x.png",
  "shield-check":    "/images/icon/shield-check.png",
  "alert-triangle":  "/images/icon/alert-triangle.png",
  "alert-circle":    "/images/icon/alert-triangle.png",   // reuse closest
  // ── service thumbnails ───────────────────────────────
  fold:              "/images/icon/fold.png",
  press:             "/images/icon/press.png",
  heavy:             "/images/icon/heavy.png",
  blanket:           "/images/icon/blanket.png",
};

export function Icon({ name, size = 18, scale = 1.15, className = "", ...props }) {
  const imgSrc = IMG_ICON_MAP[name];

  if (imgSrc) {
    return <ImgIcon src={imgSrc} size={size} scale={scale} name={name} className={className} {...props} />;
  }
  return null;
}

function ImgIcon({ src, size, scale, name, className = "", ...props }) {
  const [errored, setErrored] = useState(false);
  if (errored) {
    return null;
  }
  const displaySize = ["arrow-left", "arrow-right", "chevron-left", "chevron-right", "back"].includes(name)
    ? Math.max(size, 22)
    : size;
  const scaledSize = Math.round(displaySize * scale);
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={`ad-icon ${className}`.trim()}
      width={scaledSize}
      height={scaledSize}
      style={{ width: scaledSize, height: scaledSize }}
      onError={() => setErrored(true)}
      {...props}
    />
  );
}

/* ── Service picture helpers ──────────────────────────────
   Maps a service name to icons from /images/icon/ and
   full photos from /images/. Returns null when no match.
   ────────────────────────────────────────────────────── */
const SERVICE_RULES = [
  {
    re:    /press|iron/i,
    icon:  "/images/icon/press.png",
    photo: "/images/service-wash-press.jpg",
  },
  {
    re:    /fold|wash/i,
    icon:  "/images/icon/fold.png",
    photo: "/images/service-wash-fold.jpg",
  },
  {
    re:    /heavy/i,
    icon:  "/images/icon/heavy.png",
    photo: "/images/service-heavy-laundry.jpg",
  },
  {
    re:    /comforter|curtain|blanket/i,
    icon:  "/images/icon/blanket.png",
    photo: "/images/service-comforters-curtains.jpg",
  },
];

/** Returns { icon: string|null, photo: string|null } for a service name. */
export function getServicePicture(name = "") {
  for (const rule of SERVICE_RULES) {
    if (rule.re.test(name)) {
      return { icon: rule.icon, photo: rule.photo };
    }
  }
  return { icon: null, photo: null };
}

/** 32 px circle thumbnail for a service — renders nothing when no match. */
export function ServiceThumb({ name = "", className = "" }) {
  const { icon } = getServicePicture(name);
  if (!icon) return null;
  return (
    <img
      src={icon}
      alt=""
      aria-hidden="true"
      className={"ad-service-thumb" + (className ? " " + className : "")}
      title={name}
    />
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — SIDEBAR NAVIGATION                      ║
   ╚═══════════════════════════════════════════════════╝ */

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard",      label: "Dashboard",       icon: "dashboard" },
      { to: "/admin/notifications",  label: "Notifications",   icon: "bell",      badge: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/admin/orders",         label: "Order Queue",     icon: "clipboard" },
      { to: "/admin/pickup",         label: "Pickup Scan",     icon: "pickup" },
      { to: "/admin/payments",       label: "Payments",        icon: "wallet" },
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
      { to: "/admin/profile",        label: "Profile",         icon: "profile" },
      { to: "/admin/settings",       label: "Shop Settings",   icon: "settings" },
    ],
  },
];

/* Logo SVG */
function LogoMark({ size = 28 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="#0E7490" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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

  async function handleLogout() {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      window.alert(error.message || "Unable to sign out from the server.");
    }
  }

  /* ── dark sidebar colour tokens (staff-portal palette) ── */
  const SB = {
    bg:        "#092A30",
    border:    "#16464F",
    logoText:  "#ffffff",
    logoTile:  "#ffffff",
    logoSub:   "#9bbdc4",
    label:     "#9dbbc1",
    itemFg:    "#c2d5d8",
    activeBg:  "rgba(8,145,178,0.28)",
    activeFg:  "#ffffff",
    activeBar: "#42c3d4",
    hoverBg:   "rgba(255,255,255,0.09)",
    hoverFg:   "#ffffff",
    footerTop: "#16464F",
    logoutFg:  "#c2d5d8",
    badgeBg:   "#f59e0b",
  };

  return (
    <aside
      className="ad-sidebar"
      style={{ background: SB.bg, borderRightColor: SB.border }}
    >
      <NavLink
        to="/admin/dashboard"
        className="ad-sidebar-logo"
        style={{ color: SB.logoText }}
      >
        <div style={{ width: 32, height: 32, background: SB.logoTile, borderRadius: 8, border: `1px solid rgba(8,145,178,0.4)`, display: "grid", placeItems: "center" }}>
          <LogoMark size={20} />
        </div>
        <span>
          LaundryGo
          <small style={{ background: "transparent", color: SB.logoSub, padding: 0, fontSize: 10, letterSpacing: "0.08em", borderRadius: 0 }}>Admin Portal</small>
        </span>
      </NavLink>

      {NAV_GROUPS.map((group) => (
        <div className="ad-nav-group" key={group.label}>
          <div className="ad-nav-label" style={{ color: SB.label }}>{group.label}</div>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => "ad-nav-item" + (isActive ? " active" : "")}
              style={({ isActive }) => ({
                color:      isActive ? SB.activeFg  : SB.itemFg,
                background: isActive ? SB.activeBg  : "transparent",
                borderLeftColor: isActive ? SB.activeBar : "transparent",
              })}
              onMouseEnter={e => { if (!e.currentTarget.classList.contains("active")) { e.currentTarget.style.background = SB.hoverBg; e.currentTarget.style.color = SB.hoverFg; }}}
              onMouseLeave={e => { if (!e.currentTarget.classList.contains("active")) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = SB.itemFg; }}}
            >
              <Icon name={item.icon} size={20} />
              {item.label}
              {item.badge && unread > 0 && (
                <span className="ad-nav-badge" style={{ background: SB.badgeBg }}>{unread}</span>
              )}
            </NavLink>
          ))}
        </div>
      ))}

      <div className="ad-sidebar-footer" style={{ borderTopColor: SB.footerTop }}>
        <button
          type="button"
          className="ad-sidebar-logout"
          style={{ color: SB.logoutFg, background: "transparent", borderColor: "rgba(239,68,68,0.3)" }}
          onClick={handleLogout}
        >
          <Icon name="logout" size={18} />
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
          onClick={async () => {
            try {
              await logout();
              navigate("/login");
            } catch (error) {
              window.alert(error.message || "Unable to sign out from the server.");
            }
          }}
          style={{ color: "#fca5a5" }}
        >
          <Icon name="logout" size={22} />
          Logout
        </button>
      </div>
    </nav>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — PAGE FRAME                              ║
   ╚═══════════════════════════════════════════════════╝ */

export function AdminPage({ title, subtitle, actions, children, className = "" }) {
  return (
    <div className="ad">
      <div className="ad-layout">
        <SidebarNav />
        <div className="ad-content">
          <main className={`ad-page ${className}`.trim()}>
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
    timer.current = setTimeout(() => setMsg(null), type === "error" ? 5000 : 3000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const node = msg ? (
    <div
      className={"ad-toast " + msg.type}
      role={msg.type === "error" ? "alert" : "status"}
      aria-live={msg.type === "error" ? "assertive" : "polite"}
    >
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
          <Icon name={show ? "eye-off" : "eye"} size={16} />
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
