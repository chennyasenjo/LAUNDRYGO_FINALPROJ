import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "../../styles/admin.css";
import "../../styles/admin-improved.css";
import "../../styles/animated-icons.css";
import "../../styles/portal.css";
import "../../styles/admin-design-system.css";
import "../../styles/admin-responsive.css";
import AdminPageHeader from "../../components/AdminPageHeader.jsx";
import useNotificationFeed from "../../hooks/useNotificationFeed.js";
import LiveUpdateToast from "../../components/LiveUpdateToast.jsx";
import LaundryMark from "../../components/shared/LaundryMark.jsx";
import {
  PAYMENT_METHODS,
  PENDING,
  REJECTED,
  logout,
  peso,
  validatePaymentForm,
  validateReason,
  currentAccount,
} from "../../services/adminService";
import { ADMIN_NAV_GROUPS } from "./adminNavigation.js";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CircleHelp,
  ClipboardList,
  Clock3,
  Coins,
  CreditCard,
  Download,
  Droplets,
  Edit3,
  Eye,
  EyeOff,
  FileClock,
  FileSearch,
  Filter,
  Gift,
  History,
  Hourglass,
  KeyRound,
  LayoutDashboard,
  List,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Package,
  PackageCheck,
  Phone,
  Plus,
  PlusCircle,
  QrCode,
  Star,
  Receipt,
  RefreshCw,
  Save,
  Scale,
  ScanLine,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  SlidersHorizontal,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Truck,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Waves,
  Wind,
  X,
} from "lucide-react";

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

const ICON_MAP = {
  brand: Droplets,
  grid: LayoutDashboard,
  dashboard: LayoutDashboard,
  home: LayoutDashboard,
  bell: Bell,
  notifications: Bell,
  notification: Bell,
  alerts: Bell,
  clipboard: ClipboardList,
  orders: ClipboardList,
  queue: ClipboardList,
  peso: CircleDollarSign,
  "peso-sign": CircleDollarSign,
  payments: CreditCard,
  users: Users,
  user: User,
  customers: Users,
  profile: UserCircle,
  services: Shirt,
  report: BarChart3,
  reports: BarChart3,
  audit: History,
  settings: Settings,
  pickup: QrCode,
  scan: ScanLine,
  package: Package,
  plus: Plus,
  "plus-circle": PlusCircle,
  download: Download,
  edit: Edit3,
  logout: LogOut,
  login: LogIn,
  coin: Coins,
  receipt: Receipt,
  scale: Scale,
  hourglass: Hourglass,
  calendar: CalendarDays,
  "bar-chart": BarChart3,
  "chart-column": BarChart3,
  "list-details": ClipboardList,
  list: List,
  crown: Sparkles,
  sparkle: Sparkles,
  "user-off": User,
  key: KeyRound,
  "building-store": Store,
  building: Building2,
  clock: Clock3,
  "map-pin": MapPin,
  envelope: Mail,
  mail: Mail,
  phone: Phone,
  "wash-machine": Waves,
  spinner: RefreshCw,
  refresh: RefreshCw,
  more: Menu,
  arrowright: ArrowRight,
  "arrow-right": ArrowRight,
  chevron: ChevronDown,
  "chevron-right": ChevronRight,
  "chevron-left": ChevronLeft,
  "arrow-left": ArrowLeft,
  back: ArrowLeft,
  "more-horizontal": MoreHorizontal,
  trash: Trash2,
  "eye-off": EyeOff,
  eye: Eye,
  check: Check,
  x: X,
  search: Search,
  filter: Filter,
  "image-plus": PlusCircle,
  camera: Camera,
  banknote: Banknote,
  smartphone: Smartphone,
  "package-check": PackageCheck,
  shirt: Shirt,
  wind: Wind,
  waves: Waves,
  "circle-check": CheckCircle2,
  "file-search": FileSearch,
  "file-clock": FileClock,
  sparkles: Sparkles,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  coins: Coins,
  wallet: Wallet,
  cash: Banknote,
  truck: Truck,
  star: Star,
  "calendar-check": CalendarDays,
  shield: Shield,
  "shield-alert": ShieldAlert,
  store: Store,
  save: Save,
  "shield-lock": Shield,
  "shield-x": ShieldX,
  "shield-check": ShieldCheck,
  "alert-triangle": AlertTriangle,
  "alert-circle": AlertCircle,
  fold: Shirt,
  press: Shirt,
  heavy: Waves,
  blanket: Package,
  tag: Tag,
  activity: Activity,
  "user-plus": UserPlus,
  "circle-dollar-sign": CircleDollarSign,
  "credit-card": CreditCard,
  "gift": Gift,
  sliders: SlidersHorizontal,
  "sliders-horizontal": SlidersHorizontal,
  "message-square": MessageSquare,
  "circle-help": CircleHelp,
  arrow: ArrowRight,
};

export function Icon({ name, size = 18, scale = 1.15, className = "", strokeWidth = 1.8, ...props }) {
  const IconComponent = ICON_MAP[String(name || "").toLowerCase()] || CircleHelp;
  const displaySize = ["arrow-left", "arrow-right", "arrowright", "chevron-left", "chevron-right", "back"].includes(String(name || "").toLowerCase())
    ? Math.max(size, 22)
    : size;
  const scaledSize = Math.round(displaySize * scale);
  return (
    <IconComponent
      size={scaledSize}
      strokeWidth={strokeWidth}
      className={`ad-icon ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
      {...props}
    />
  );
}

/* ── Service icon helpers ───────────────────────────────── */
const SERVICE_RULES = [
  // Most specific patterns first
  { re: /delicate|gentle|silk|wool/i, icon: "sparkles", photo: "/images/s7.jpg" },
  { re: /(?:press|iron)(?:\s*\/\s*ironing)?\s+only/i, icon: "iron", photo: "/images/s5.jpg" },
  { re: /wash.*(?:press|pr\b)/i, icon: "shirt", photo: "/images/S2.JPG" },
  { re: /heavy/i, icon: "waves", photo: "/images/s3.jpg" },
  { re: /comforter|curtain|blanket/i, icon: "package", photo: "/images/s4.jpg" },
  // Most generic pattern last (matches "fold" anywhere)
  { re: /fold/i, icon: "shirt", photo: "/images/S1.jpg" },
];

/** Returns the matching local photo and vector fallback for a service. */
export function getServicePicture(name = "") {
  for (const rule of SERVICE_RULES) {
    if (rule.re.test(name)) {
      return { icon: rule.icon, photo: rule.photo };
    }
  }
  return { icon: null, photo: null };
}

/** Compact service photo with a vector fallback. */
export function ServiceThumb({ name = "", className = "" }) {
  const { icon, photo } = getServicePicture(name);
  if (!icon && !photo) return null;
  return (
    <span className={"ad-service-thumb" + (className ? " " + className : "")} title={name} aria-hidden="true">
      <Icon name={icon || "shirt"} size={20} scale={1} />
      {photo && <img src={photo} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
    </span>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — SIDEBAR NAVIGATION                      ║
   ╚═══════════════════════════════════════════════════╝ */

/* Logo SVG */
function LogoMark({ size = 28 }) {
  return <LaundryMark size={size} color="#0F766E" />;
}

async function signOutAdmin(navigate) {
  try {
    await logout();
  } catch (error) {
    // The local session is cleared even when the API cannot be reached.
    console.warn("Admin sign-out request failed; completing local sign-out.", error);
  } finally {
    navigate("/login", { replace: true });
  }
}

function SidebarNav({ unread }) {
  const navigate = useNavigate();

  /* ── dark sidebar colour tokens (staff-portal palette) ── */
  const SB = {
    bg:        "#092A30",
    border:    "#16464F",
    logoText:  "#ffffff",
    logoSub:   "#9bbdc4",
    label:     "#9dbbc1",
    itemFg:    "#c2d5d8",
    activeBg:  "rgba(15,118,110,0.28)",
    activeFg:  "#ffffff",
    activeBar: "#99F6E4",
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
        <LogoMark size={32} />
        <span>
          LaundryGo
          <small style={{ background: "transparent", color: SB.logoSub, padding: 0, fontSize: 10, letterSpacing: "0.08em", borderRadius: 0 }}>Admin Portal</small>
        </span>
      </NavLink>

      {ADMIN_NAV_GROUPS.map((group) => (
        <div className="ad-nav-group" key={group.label}>
          <div className="ad-nav-label" style={{ color: SB.label }}>{group.label}</div>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to !== "/admin/orders"}
              className={({ isActive }) => "ad-nav-item" + (isActive ? " active" : "")}
              style={({ isActive }) => ({
                color:      isActive ? SB.activeFg  : SB.itemFg,
                background: isActive ? SB.activeBg  : "transparent",
                borderLeftColor: isActive ? SB.activeBar : "transparent",
              })}
              onMouseEnter={e => { if (!e.currentTarget.classList.contains("active")) { e.currentTarget.style.background = SB.hoverBg; e.currentTarget.style.color = SB.hoverFg; }}}
              onMouseLeave={e => { if (!e.currentTarget.classList.contains("active")) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = SB.itemFg; }}}
            >
              <Icon
                name={item.icon}
                size={18}
                scale={1}
                strokeWidth={1.8}
                className="w-[18px] h-[18px] shrink-0 text-current"
              />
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
          onClick={() => signOutAdmin(navigate)}
        >
          <Icon name="logout" size={16} strokeWidth={1.8} className="w-4 h-4 shrink-0 text-current" />
          Log Out
        </button>
      </div>
    </aside>
  );
}

function MobileNav({ unread }) {
  const navigate = useNavigate();

  const flat = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

  return (
    <nav className="ad-mobile-nav" aria-label="Admin navigation">
      <div className="ad-mobile-nav-inner">
        {flat.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to !== "/admin/orders"}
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
          onClick={() => signOutAdmin(navigate)}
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

export function AdminPage({
  title,
  subtitle,
  actions,
  children,
  className = "",
  unreadCount: providedUnreadCount,
  showNotifications = true,
}) {
  const notificationFeed = useNotificationFeed();
  const unreadCount = providedUnreadCount ?? notificationFeed.unreadCount;
  const account = currentAccount() || {};

  return (
    <div className="ad">
      <div className="ad-layout">
        <SidebarNav unread={unreadCount} />
        <div className="ad-content">
          <main className={`ad-page ${className}`.trim()}>
            {notificationFeed.error && (
              <p className="ad-notice warn" role="alert">{notificationFeed.error}</p>
            )}
            <AdminPageHeader
              title={title}
              subtitle={subtitle}
              unreadCount={unreadCount}
              actions={actions}
              showProfile={className.split(/\s+/).includes("ad-page--dashboard")}
              profileName={account?.name || "Owner"}
              profilePhoto={account?.profilePhoto || null}
              showNotifications={showNotifications}
            />
            {children}
          </main>
        </div>
        <MobileNav unread={unreadCount} />
      </div>
      <LiveUpdateToast />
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
export function Field({ id, label, error, hint, suffix, as: Tag = "input", children, ...props }) {
  const describedBy = error ? id + "-err" : hint ? id + "-hint" : undefined;
  const control = (
    <Tag
      id={id}
      className={error ? "has-error" : undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      {...props}
    >
      {children}
    </Tag>
  );
  return (
    <div className="ad-field">
      {label && <label htmlFor={id}>{label}</label>}
      {suffix ? (
        <span className="ad-field-suffix-wrap">
          {control}
          <span className="ad-field-suffix" aria-hidden="true">{suffix}</span>
        </span>
      ) : control}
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
  if (["Received", "Weighed"].includes(status)) return "blue";
  if (["Paid", "Released"].includes(status)) return "green";
  if (["Washing", "Drying", "Folding"].includes(status)) return "teal";
  if (status === "Ready for Pickup") return "teal";
  return "gray";
}

export const paymentTone = (state) =>
  state === "paid" ? "green" : state === "pending" ? "amber" : "gray";

export function paymentLabel(order = {}) {
  const paymentState = order?.payment?.state;
  if (paymentState === "paid") return "Paid";
  if (paymentState === "pending") return "Pending Verification";
  return Number(order?.weight) > 0 ? "Unpaid" : "Not weighed yet";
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

export function PaymentModal({ order, mode, onClose, onDone, onConfirm, onUndo, orders = [] }) {
  const isEdit = mode === "edit";
  const safeOrder = useMemo(
    () => order && typeof order === "object" ? order : {},
    [order],
  );
  const payment = safeOrder.payment && typeof safeOrder.payment === "object"
    ? safeOrder.payment
    : {};
  const safeOrders = useMemo(() => Array.isArray(orders) ? orders : [], [orders]);

  const [form, setForm] = useState({
    method: payment.method === "Cash" ? "Cash" : "GCash",
    amount: String(safeOrder.total ?? 0),
    reference: payment.reference || "",
    reason: "",
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => {
    const e = validatePaymentForm(form, safeOrder, safeOrders);
    if (isEdit) {
      const r = validateReason(form.reason, 5);
      if (r) e.reason = r;
    }
    return e;
  }, [form, safeOrder, isEdit, safeOrders]);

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

  async function submit(e) {
    e.preventDefault();
    setSubmitted(true);
    setNotice("");
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      if (!onConfirm) throw new Error("A live payment action is required.");
      const result = await onConfirm(form);
      handleResult(result, isEdit ? "Payment updated." : "Payment confirmed.");
    } catch (error) {
      setNotice(error.message || "Payment could not be confirmed.");
    } finally {
      setSaving(false);
    }
  }

  async function undo() {
    setSubmitted(true);
    setNotice("");
    if (validateReason(form.reason, 5)) return;
    if (!onUndo) {
      setNotice("Undoing payments is not available for this order.");
      return;
    }
    setSaving(true);
    try {
      handleResult(await onUndo(form.reason), "Payment undone.");
    } catch (error) {
      setNotice(error.message || "Payment could not be undone.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? "Edit payment" : form.method === "GCash" ? "Confirm GCash Payment" : "Confirm payment"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ad-btn ghost" onClick={onClose}>
            Cancel
          </button>
          {isEdit && onUndo && (
            <button type="button" className="ad-btn danger" onClick={undo}>
              Undo payment
            </button>
          )}
          <button type="submit" form="payment-form" className="ad-btn primary" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save changes" : form.method === "GCash" ? "Confirm GCash Payment" : "Confirm paid"}
          </button>
        </>
      }
    >
      <p className="ad-modal-lead">
        Order #{safeOrder.id ?? "—"} · {safeOrder.customer || "Customer"}
      </p>
      <div className="ad-total">
        <span>Order total</span>
        <strong>{peso(safeOrder.total ?? 0)}</strong>
      </div>
      {payment.state === "pending" && (
        <div className="ad-notice warn" role="status">
          Customer-submitted GCash reference: <strong>{payment.reference || "Not provided"}</strong>
          {payment.senderPhone && <span> · Sender: {payment.senderPhone}</span>}
          {payment.note && <p>{payment.note}</p>}
        </div>
      )}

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
            hint="Copy it from the GCash receipt."
            error={show("reference")}
            autoComplete="off"
            maxLength={32}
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
