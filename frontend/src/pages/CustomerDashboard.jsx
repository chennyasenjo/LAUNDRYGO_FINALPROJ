import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ╚═══════════════════════════════════════════════════╝ */

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [user] = useState(getCurrentUser); // the person who is logged in
  const [slide, setSlide] = useState(0); // which promo is showing
  const [tab, setTab] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null); // order whose QR is open
  const [toast, setToast] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const touchX = useRef(null);
  const ordersRef = useRef(null);
  const servicesRef = useRef(null);

  // Change the promo every 5 seconds (the timer restarts when you tap a dot)
  useEffect(() => {
    const timer = setInterval(() => setSlide((s) => (s + 1) % PROMOS.length), 5000);
    return () => clearInterval(timer);
  }, [slide]);

  // Hide the small message after 2 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  // If nobody is logged in, send the person to the login page
  if (!user) return <Navigate to="/login" replace />;

  const promo = PROMOS[slide];

  // Open a page if it exists. If not, show "coming soon".
  function open(path, label) {
    if (READY_ROUTES.includes(path)) navigate(path);
    else setToast(label + " is coming soon.");
  }

  function goTab(name) {
    if (name === "home") {
      setTab("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (name === "orders") {
      setTab("orders");
      ordersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (name === "services") {
      setTab("services");
      servicesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (name === "alerts") {
      open("/alerts", "Alerts");
    } else {
      open("/profile", "Profile");
    }
  }

  function logout() {
    clearSession();
    navigate("/login");
  }

  // Swipe the promo left or right
  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 40) return;
    setSlide((s) => (dx < 0 ? (s + 1) % PROMOS.length : (s - 1 + PROMOS.length) % PROMOS.length));
  };

  return (
    <div className="lg-dash">
      <style>{css}</style>

      {/* ================= HERO ================= */}
      <header className="hero">
        <span className="bubble b1" />
        <span className="bubble b2" />
        <span className="bubble b3" />

        <div className="hero-inner">
          {/* Top bar */}
          <div className="topbar">
            <div className="brand">
              <div className="brand-logo">
                <LogoIcon />
              </div>
              <div>
                <div className="brand-name">LaundryGo</div>
                <div className="brand-tag">Fresh Clothes. Easy Tracking.</div>
              </div>
            </div>

            <div className="top-actions">
              <button
                type="button"
                className="round-btn"
                aria-label="Notifications"
                onClick={() => open("/alerts", "Notifications")}
              >
                <BellIcon />
                <span className="red-dot" />
              </button>
              <div className="avatar-wrap">
                <button
                  type="button"
                  className="round-btn avatar"
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  {user.initials}
                </button>
                {menuOpen && (
                  <>
                    <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
                    <div className="menu" role="menu">
                      <strong>{user.name}</strong>
                      <span>{user.id}</span>
                      <button type="button" role="menuitem" onClick={logout}>
                        Log out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="hero-body">
            {/* Greeting */}
            <div className="greeting">
              <p className="hello">{greeting()},</p>
              <h1>{user.firstName}! 👋</h1>
              <p className="where">
                <PinIcon />
                <span>{user.address}</span>
              </p>
            </div>

            {/* Quick actions */}
            <nav className="quick" aria-label="Quick actions">
              {QUICK.map(({ key, label, path, Icon }) => (
                <button key={key} type="button" className="quick-item" onClick={() => open(path, label)}>
                  <span className={"quick-icon " + key}>
                    <Icon />
                  </span>
                  <span className="quick-label">{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* ================= CONTENT ================= */}
      <main className="content">
        <div className="top-grid">
          <div className="col">
            {/* ---------- Promo carousel ---------- */}
            <section aria-label="Promotions">
              <div className="promo" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                <div className="promo-text">
                  <h2>{promo.title}</h2>
                  <p>{promo.text}</p>
                  <strong className="promo-big">{promo.big}</strong>
                  <span className="promo-dates">{promo.dates}</span>
                  <button type="button" className="promo-btn" onClick={() => open("/book", "Booking")}>
                    Book Now
                  </button>
                </div>
                <div className="promo-photo">
                  {!imageFailed ? (
                    <img src="/images/promo.jpg" alt="" onError={() => setImageFailed(true)} />
                  ) : (
                    <span className="promo-emoji">🧺</span>
                  )}
                </div>
                <span className="promo-count">
                  {slide + 1}/{PROMOS.length}
                </span>
              </div>
              <div className="dots">
                {PROMOS.map((p, i) => (
                  <button
                    key={p.title}
                    type="button"
                    className={"dot" + (i === slide ? " on" : "")}
                    aria-label={"Show promo " + (i + 1)}
                    onClick={() => setSlide(i)}
                  />
                ))}
              </div>
            </section>

            {/* ---------- Laundry in progress ---------- */}
            <section className="progress card" aria-label="Laundry in progress">
              <div className="progress-top">
                <div>
                  <p className="eyebrow">Laundry in Progress</p>
                  <h2 className="order-no">#{CURRENT_ORDER.id}</h2>
                  <p className="service">{CURRENT_ORDER.service}</p>
                  <p className="weight">Final Weight: {CURRENT_ORDER.weight}</p>
                </div>
                <div className="progress-right">
                  <strong className="total">{CURRENT_ORDER.total}</strong>
                  <span className="total-label">Final Total</span>
                  <span className="pill teal">{STAGES[CURRENT_STAGE]}</span>
                </div>
              </div>

              <ol className="stages">
                {STAGES.map((label, i) => {
                  const state = i < CURRENT_STAGE ? "done" : i === CURRENT_STAGE ? "current" : "todo";
                  return (
                    <li key={label} className={"stage " + state}>
                      <span className="stage-dot">
                        {state === "done" && <CheckIcon />}
                        {state === "current" && <i />}
                      </span>
                      <span className="stage-label">{label}</span>
                    </li>
                  );
                })}
              </ol>

              <div className="current">
                <div>
                  <p className="current-eyebrow">Current Status</p>
                  <p className="current-name">{STAGES[CURRENT_STAGE].toUpperCase()}</p>
                  <p className="current-note">Order details update automatically</p>
                </div>
                <button type="button" className="track-btn" onClick={() => open("/orders/" + CURRENT_ORDER.id, "Order tracking")}>
                  Track Order
                </button>
              </div>
            </section>
          </div>

          {/* ---------- My Orders ---------- */}
          <section className="block" ref={ordersRef}>
            <div className="block-head">
              <h2>
                My Orders <span className="count">{TOTAL_ORDERS}</span>
              </h2>
              <button type="button" className="see-all" onClick={() => open("/orders", "Orders")}>
                See All
              </button>
            </div>
            <p className="label">Active Orders</p>

            <div className="orders">
              {ORDERS.map((o) => (
                <article className="order" key={o.id}>
                  <div className="order-top">
                    <div className="order-id">
                      #{o.id}
                      <span className={"tag " + o.tag.toLowerCase()}>{o.tag}</span>
                    </div>
                    <div className="order-price">{o.price}</div>
                  </div>
                  <p className="order-meta">{o.meta}</p>
                  <div className="order-bottom">
                    <span className={"pill " + o.tone}>{o.status}</span>
                    {o.ready && (
                      <button type="button" className="qr-btn" onClick={() => setQrOrder(o)}>
                        <QrIcon /> QR
                      </button>
                    )}
                  </div>
                  {o.ready && <p className="ready-note">🎉 Ready to pick up!</p>}
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* ---------- Services & Pricing ---------- */}
        <section className="block" ref={servicesRef}>
          <div className="block-head">
            <h2>Services &amp; Pricing</h2>
            <button type="button" className="see-all" onClick={() => open("/services", "Services")}>
              See All
            </button>
          </div>
          <p className="label">What We Offer</p>

          <div className="info">
            <span aria-hidden="true">ℹ️</span>
            <div>
              <strong>Browse only — no booking here</strong>
              <p>To place an order, use Book Now on the quick actions above.</p>
            </div>
          </div>

          <div className="services">
            {SERVICES.map((s) => (
              <article className="service-card card" key={s.name}>
                <div className="service-top">
                  <h3>
                    {s.emoji} {s.name}
                  </h3>
                  <strong>{s.price}</strong>
                </div>
                <p className="service-desc">{s.desc}</p>
                <span className="est">⏱ {s.est}</span>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- Helpful Tips ---------- */}
        <section className="block">
          <div className="block-head">
            <h2>Helpful Tips</h2>
          </div>
          <p className="label">Laundry Preparation</p>

          <div className="tips">
            {TIPS.map((t) => (
              <article className="tip card" key={t.title}>
                <span className="tip-icon" aria-hidden="true">
                  {t.emoji}
                </span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- Pickup & Help ---------- */}
        <section className="block">
          <div className="block-head">
            <h2>Pickup &amp; Help</h2>
          </div>

          <div className="pickup-grid">
            <div className="card steps">
              <p className="label">Getting Your Clothes Back</p>
              {PICKUP_STEPS.map((s, i) => (
                <div className="step" key={s.title}>
                  <span className="step-no">{i + 1}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="card help">
              <span className="help-icon" aria-hidden="true">
                💬
              </span>
              <div>
                <h3>Need Help?</h3>
                <p>For questions about your laundry, ask the team at the store in Cebu City, Cebu.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================= BOTTOM NAV ================= */}
      <nav className="tabbar" aria-label="Main">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={"tab" + (tab === key ? " on" : "")}
            aria-current={tab === key ? "page" : undefined}
            onClick={() => goTab(key)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* ================= QR POP-UP ================= */}
      {qrOrder && (
        <div className="overlay" onClick={() => setQrOrder(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Claim code" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Claim Code</p>
            <h2 className="order-no">#{qrOrder.id}</h2>
            <QrPlaceholder value={qrOrder.id} />
            <p className="modal-note">Show this code at the counter to claim your laundry.</p>
            <button type="button" className="track-btn wide" onClick={() => setQrOrder(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ---------- Small JSX pieces ---------- */

// NOTE: This is a look-alike picture, not a real scannable QR code.
// For a real one, install "qrcode.react" and use <QRCodeSVG value={value} />.
function QrPlaceholder({ value }) {
  const size = 21;

  const cells = useMemo(() => {
    let seed = 0;
    for (const ch of value) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const out = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inCorner = (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
        if (inCorner) continue;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if (seed >>> 28 > 6) out.push([x, y]);
      }
    }
    return out;
  }, [value]);

  const corner = (x, y) => (
    <g key={x + "-" + y}>
      <rect x={x} y={y} width="7" height="7" fill="#0d1b4a" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0d1b4a" />
    </g>
  );

  return (
    <svg className="qr" viewBox={"0 0 " + size + " " + size} shapeRendering="crispEdges" role="img" aria-label="Claim code">
      <rect width={size} height={size} fill="#fff" />
      {cells.map(([x, y]) => (
        <rect key={x + "," + y} x={x} y={y} width="1" height="1" fill="#0d1b4a" />
      ))}
      {corner(0, 0)}
      {corner(size - 7, 0)}
      {corner(0, size - 7)}
    </svg>
  );
}

/* ---------- Icons ---------- */

const base = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const PlusIcon = () => (
  <svg {...base} strokeWidth="2.4">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const ClipboardIcon = () => (
  <svg {...base}>
    <rect x="5" y="4" width="14" height="17" rx="2.5" />
    <path d="M9 4.5h6M9 11h6M9 15h4" />
  </svg>
);
const CardIcon = () => (
  <svg {...base}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3 10h18M7 15h3" />
  </svg>
);
const BellIcon = () => (
  <svg {...base}>
    <path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" />
    <path d="M10 20a2 2 0 004 0" />
  </svg>
);
const HomeIcon = () => (
  <svg {...base}>
    <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" />
  </svg>
);
const OrdersIcon = () => (
  <svg {...base}>
    <path d="M6 3h9l4 4v13a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z" />
    <path d="M9 12h7M9 16h5" />
  </svg>
);
const ServicesIcon = () => (
  <svg {...base}>
    <circle cx="11" cy="13" r="7" />
    <path d="M11 9v4l2.5 1.5" />
    <path d="M17.5 4.5l2 2M20 3l-1 3" />
  </svg>
);
const ProfileIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </svg>
);
const PinIcon = () => (
  <svg {...base} width="13" height="13" strokeWidth="2">
    <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
const CheckIcon = () => (
  <svg {...base} width="12" height="12" strokeWidth="3.2">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const QrIcon = () => (
  <svg {...base} width="15" height="15">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
  </svg>
);
const LogoIcon = () => (
  <svg width="26" height="26" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="lgDashLogo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4fc7da" />
        <stop offset="1" stopColor="#1b8a9f" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="16" stroke="url(#lgDashLogo)" strokeWidth="2.8" />
    <circle cx="20" cy="20" r="9" stroke="url(#lgDashLogo)" strokeWidth="2.8" />
    <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="url(#lgDashLogo)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="9.5" r="1.2" fill="#1b8a9f" />
    <circle cx="16" cy="9.5" r="1.2" fill="#1b8a9f" />
  </svg>
);

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — DATA & LOGIC                            ║
   ║  Change the text and numbers here                 ║
   ╚═══════════════════════════════════════════════════╝ */

/* ---------- Pages that already exist ----------
   Add a path here when you build that page. Until then,
   tapping it shows a "coming soon" message. */
const READY_ROUTES = ["/dashboard", "/login"];

const USERS_KEY = "laundrygo_users";
const SESSION_KEY = "laundrygo_session";

/* ---------- The four quick buttons ---------- */
const QUICK = [
  { key: "book", label: "Book Now", path: "/book", Icon: PlusIcon },
  { key: "orders", label: "My Orders", path: "/orders", Icon: ClipboardIcon },
  { key: "payment", label: "Payment", path: "/payment", Icon: CardIcon },
  { key: "alerts", label: "Notifications", path: "/alerts", Icon: BellIcon },
];

/* ---------- Bottom tabs ---------- */
const TABS = [
  { key: "home", label: "Home", Icon: HomeIcon },
  { key: "orders", label: "Orders", Icon: OrdersIcon },
  { key: "services", label: "Services", Icon: ServicesIcon },
  { key: "alerts", label: "Alerts", Icon: BellIcon },
  { key: "profile", label: "Profile", Icon: ProfileIcon },
];

/* ---------- Promos (these will come from the admin side later) ---------- */
const PROMOS = [
  {
    title: "WEEKLY WASH DEAL 🧺",
    text: "Get 10% OFF on Wash-Dry-Fold services.",
    big: "10% OFF",
    dates: "Sep 1, 2026 – Sep 7, 2026",
  },
  {
    title: "FREE DELIVERY DAY 🚚",
    text: "Enjoy FREE delivery for orders above ₱500.",
    big: "FREE Delivery",
    dates: "Sep 4, 2026 – Sep 4, 2026",
  },
  {
    title: "WEEKEND SPECIAL ✨",
    text: "Wash, Dry & Press for only ₱35/kg this weekend.",
    big: "₱35/kg",
    dates: "Sep 4, 2026 – Sep 6, 2026",
  },
  {
    title: "LOYALTY REWARD ⭐",
    text: "Complete 10 orders and get a FREE 1 kg wash.",
    big: "FREE 1 kg Wash",
    dates: "Sep 1, 2026 – No expiry",
  },
];

/* ---------- Laundry in progress ---------- */
const STAGES = [
  "Received",
  "Weighed",
  "Paid",
  "Washing",
  "Drying",
  "Folding",
  "Ready for Pickup",
  "Released",
];
const CURRENT_STAGE = 3; // 0 = Received ... 3 = Washing

const CURRENT_ORDER = {
  id: "LG-2001",
  service: "Wash, Dry & Fold",
  weight: "6.2 kg",
  total: "₱186",
};

/* ---------- My orders ---------- */
const TOTAL_ORDERS = 8; // the number next to "My Orders"
const ORDERS = [
  { id: "LG-1001", tag: "BOOKING", price: "~₱135", meta: "~3 kg · Wash & Fold", status: "Pending Approval", tone: "amber" },
  { id: "LG-2001", tag: "ACTIVE", price: "₱186", meta: "6.2 kg · Wash, Dry & Fold", status: "Washing", tone: "blue" },
  { id: "LG-2002", tag: "BOOKING", price: "₱220", meta: "5.5 kg · Wash & Dry", status: "Processing", tone: "blue" },
  { id: "LG-2003", tag: "READY", price: "₱180", meta: "4 kg · Wash & Fold", status: "Ready for Pickup", tone: "green", ready: true },
];

/* ---------- Services ---------- */
const SERVICES = [
  {
    emoji: "✨",
    name: "Wash, Dry & Fold",
    price: "₱30/kg",
    desc: "Everyday clothes washed, dried, and neatly folded.",
    est: "Est. 24 hours",
  },
  {
    emoji: "👔",
    name: "Wash, Dry & Press",
    price: "₱50/kg",
    desc: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
    est: "Est. 24–48 hours",
  },
  {
    emoji: "🛏️",
    name: "Heavy Laundry",
    price: "₱40/kg",
    desc: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
    est: "Est. 24–48 hours",
  },
];

/* ---------- Tips ---------- */
const TIPS = [
  { emoji: "👕", title: "Sort by Color", text: "Separate darks, lights, and whites to prevent color bleeding." },
  { emoji: "🔍", title: "Check Pockets", text: "Remove all items from pockets before drop-off." },
  { emoji: "🏷️", title: "Read Care Labels", text: "Flag delicate items so our team handles them with care." },
  { emoji: "📦", title: "Use a Laundry Bag", text: "Pack items in a bag for easy drop-off and pickup." },
];

/* ---------- Pickup steps ---------- */
const PICKUP_STEPS = [
  {
    title: 'Wait for the "Ready for Pickup" notification',
    text: "You'll be notified in the Alerts tab when your order is ready.",
  },
  {
    title: "Show your QR code at the counter",
    text: "Tap the QR button on any ready order card to show your claim code.",
  },
  {
    title: "Claim and go!",
    text: "Our staff will verify your pickup details and release your laundry.",
  },
];

/* ---------- Helpers ---------- */

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

// Gets the name and address of the logged in person
// from the account they made on the register page.
function getCurrentUser() {
  const session = readSession();
  if (!session) return null;

  let account = null;
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    account = users.find((u) => u.id === session.id);
  } catch {
    /* ignore */
  }

  const name = (account && account.name) || session.name || "Customer";
  const words = name.trim().split(/\s+/);
  const initials = (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();

  return {
    id: session.id,
    name,
    firstName: words[0],
    initials,
    address: (account && account.address) || "Cebu City, Cebu",
  };
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 3 — CSS  (how it looks)                     ║
   ║  All rules are scoped to .lg-dash                 ║
   ╚═══════════════════════════════════════════════════╝ */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.lg-dash, .lg-dash * { box-sizing: border-box; }
.lg-dash h1, .lg-dash h2, .lg-dash h3, .lg-dash p, .lg-dash ol { margin: 0; padding: 0; }
.lg-dash button { font: inherit; cursor: pointer; }

.lg-dash {
  --teal: #33b5c9;
  --teal-dark: #1b8a9f;
  --teal-text: #2394a8;
  --teal-soft: #dff4f8;
  --navy: #0d1b4a;
  --muted: #8a9bb5;
  --text: #66758f;
  --bg: #f4fbfc;
  --green: #1f9d55;
  --blue: #3b82f6;

  min-height: 100vh;
  background: var(--bg);
  font-family: "Inter", sans-serif;
  color: var(--navy);
  -webkit-font-smoothing: antialiased;
}

/* ================= PHONE (default) ================= */

/* ---------- Hero ---------- */
.hero {
  position: relative;
  overflow: hidden;
  padding: 24px 0 26px;
  background: linear-gradient(180deg, #2c9fb6 0%, #43b9cd 45%, #bfe9f0 82%, var(--bg) 100%);
}
.hero-inner { position: relative; max-width: 1100px; margin: 0 auto; padding: 0 16px; }
.bubble { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, 0.16); }
.b1 { width: 90px; height: 90px; top: -20px; left: 46%; }
.b2 { width: 54px; height: 54px; top: 74px; right: -14px; }
.b3 { width: 70px; height: 70px; top: 40px; left: -24px; }

.topbar { display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-logo {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 12px rgba(13, 27, 74, 0.12);
}
.brand-name { font-size: 15px; font-weight: 800; color: var(--navy); line-height: 1.2; }
.brand-tag { font-size: 10.5px; color: var(--navy); opacity: 0.8; margin-top: 1px; }

.top-actions { display: flex; align-items: center; gap: 10px; }
.round-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
  display: grid;
  place-items: center;
}
.round-btn svg { width: 18px; height: 18px; }
.round-btn.avatar { font-size: 12px; font-weight: 700; letter-spacing: 0.02em; }
.red-dot {
  position: absolute;
  top: 4px;
  right: 5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #ef4444;
  border: 1.5px solid #fff;
}

.avatar-wrap { position: relative; }
.menu-backdrop { position: fixed; inset: 0; z-index: 30; }
.menu {
  position: absolute;
  top: 44px;
  right: 0;
  z-index: 31;
  min-width: 190px;
  padding: 14px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(13, 27, 74, 0.2);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.menu strong { font-size: 14px; color: var(--navy); }
.menu span { font-size: 12px; color: var(--muted); word-break: break-all; }
.menu button {
  margin-top: 10px;
  height: 36px;
  border: 0;
  border-radius: 10px;
  background: var(--teal-soft);
  color: var(--teal-dark);
  font-size: 13px;
  font-weight: 700;
}

/* Greeting */
.hero-body { margin-top: 22px; }
.hello { font-size: 14px; font-weight: 500; color: var(--navy); }
.greeting h1 { margin-top: 2px; font-size: 24px; font-weight: 800; letter-spacing: -0.01em; color: var(--navy); }
.where { margin-top: 6px; display: flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--navy); }
.where span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 260px; }

/* Quick actions */
.quick {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  padding: 16px 8px 14px;
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 10px 26px rgba(13, 27, 74, 0.1);
}
.quick-item { border: 0; background: none; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0; }
.quick-icon { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; transition: transform 0.15s ease; }
.quick-item:hover .quick-icon { transform: translateY(-2px); }
.quick-icon.book { background: #2fb0c4; color: #fff; }
.quick-icon.orders { background: #dcf4f8; color: var(--teal-text); }
.quick-icon.payment { background: #ece8ff; color: #6b4fd8; }
.quick-icon.alerts { background: #ffeedd; color: #e8872b; }
.quick-label { font-size: 10.5px; font-weight: 600; color: var(--navy); }

/* ---------- Content ---------- */
.content { max-width: 1100px; margin: 0 auto; padding: 8px 16px 120px; }
.col { display: flex; flex-direction: column; gap: 20px; }
.block { margin-top: 28px; }

.card {
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 6px 20px rgba(13, 27, 74, 0.07);
}

.block-head { display: flex; align-items: center; justify-content: space-between; }
.block-head h2 { font-size: 18px; font-weight: 800; letter-spacing: -0.01em; display: flex; align-items: center; gap: 8px; }
.count {
  min-width: 24px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--teal-soft);
  color: var(--teal-text);
  font-size: 12px;
  font-weight: 700;
  display: inline-grid;
  place-items: center;
}
.see-all { border: 0; background: none; padding: 0; font-size: 12.5px; font-weight: 700; color: var(--teal-text); }
.see-all:hover { text-decoration: underline; }
.label { margin: 12px 0 12px; font-size: 13px; font-weight: 700; color: var(--text); }

/* ---------- Promo ---------- */
.promo {
  position: relative;
  display: grid;
  grid-template-columns: 56% 44%;
  min-height: 160px;
  border-radius: 22px;
  overflow: hidden;
  background: #2fa3b8;
  box-shadow: 0 8px 22px rgba(47, 163, 184, 0.3);
}
.promo-text {
  padding: 16px 12px 16px 16px;
  color: #fff;
  background: linear-gradient(135deg, #2c9fb6, #3db6ca);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.promo-text h2 { font-size: 13.5px; font-weight: 800; letter-spacing: 0.01em; }
.promo-text p { font-size: 11px; line-height: 1.4; opacity: 0.92; }
.promo-big { margin-top: 4px; font-size: 20px; font-weight: 800; line-height: 1.1; }
.promo-dates { font-size: 10px; opacity: 0.85; }
.promo-btn {
  margin-top: auto;
  height: 30px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: var(--teal-dark);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.promo-photo {
  display: grid;
  place-items: center;
  background: linear-gradient(160deg, #dff3fb, #9fd7ee);
}
.promo-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.promo-emoji { font-size: 56px; }
.promo-count {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(13, 27, 74, 0.4);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}
.dots { display: flex; justify-content: center; gap: 6px; margin-top: 12px; }
.dot { width: 7px; height: 7px; padding: 0; border: 0; border-radius: 999px; background: #c9d6dd; transition: width 0.2s ease, background 0.2s ease; }
.dot.on { width: 20px; background: var(--teal); }

/* ---------- Laundry in progress ---------- */
.progress { padding: 18px 16px 16px; }
.progress-top { display: flex; justify-content: space-between; gap: 12px; }
.eyebrow { font-size: 10.5px; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: var(--muted); }
.order-no { margin-top: 6px; font-size: 22px; font-weight: 800; letter-spacing: -0.01em; }
.service { margin-top: 4px; font-size: 14px; font-weight: 500; }
.weight { margin-top: 3px; font-size: 11.5px; color: var(--muted); }
.progress-right { display: flex; flex-direction: column; align-items: flex-end; }
.total { font-size: 28px; font-weight: 800; line-height: 1.1; color: var(--teal-text); }
.total-label { margin-top: 2px; font-size: 10px; color: var(--muted); }
.progress-right .pill { margin-top: 10px; }

.pill {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}
.pill.teal { background: var(--teal-soft); color: var(--teal-text); }
.pill.amber { background: #fff3d6; color: #a86a05; }
.pill.blue { background: #e3eeff; color: #2b62c9; }
.pill.green { background: #def5e8; color: #187a44; }

.stages { list-style: none; margin-top: 20px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px 6px; }
.stage { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
.stage-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 2px solid #cfd9e6;
  background: #eef2f8;
}
.stage-label { font-size: 10.5px; font-weight: 700; line-height: 1.2; color: #3b4a68; }
.stage.done .stage-dot { background: var(--green); border-color: var(--green); color: #fff; }
.stage.done .stage-label { color: var(--green); }
.stage.current .stage-dot { background: #fff; border-color: var(--blue); box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2); }
.stage.current .stage-dot i { width: 8px; height: 8px; border-radius: 50%; background: var(--blue); }
.stage.current .stage-label { color: var(--blue); }

.current {
  margin-top: 18px;
  padding: 14px;
  border-radius: 16px;
  background: var(--teal-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.current-eyebrow { font-size: 10.5px; font-weight: 700; color: var(--teal-text); }
.current-name { margin-top: 2px; font-size: 16px; font-weight: 800; letter-spacing: 0.01em; }
.current-note { margin-top: 2px; font-size: 10px; color: var(--text); }
.track-btn {
  height: 42px;
  padding: 0 18px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(180deg, #38b6ca, #1b8a9f);
  color: #fff;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  box-shadow: 0 6px 14px rgba(27, 138, 159, 0.3);
  transition: transform 0.15s ease;
}
.track-btn:hover { transform: translateY(-1px); }
.track-btn.wide { width: 100%; margin-top: 16px; }

/* ---------- Orders ---------- */
.orders { display: flex; flex-direction: column; gap: 12px; }
.order { padding: 14px 16px; background: #fff; border-radius: 18px; box-shadow: 0 4px 16px rgba(13, 27, 74, 0.06); }
.order-top { display: flex; align-items: center; justify-content: space-between; }
.order-id { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 800; }
.order-price { font-size: 15px; font-weight: 800; }
.tag { padding: 3px 8px; border-radius: 6px; font-size: 9.5px; font-weight: 800; letter-spacing: 0.06em; }
.tag.booking { background: #e8eef7; color: #52627f; }
.tag.active { background: var(--teal-soft); color: var(--teal-text); }
.tag.ready { background: #def5e8; color: #187a44; }
.order-meta { margin-top: 6px; font-size: 12px; color: var(--muted); }
.order-bottom { margin-top: 10px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ready-note { margin-top: 10px; font-size: 12.5px; font-weight: 700; color: #187a44; }
.qr-btn {
  height: 32px;
  padding: 0 14px;
  border: 1.5px solid var(--teal);
  border-radius: 10px;
  background: #fff;
  color: var(--teal-dark);
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.qr-btn:hover { background: var(--teal-soft); }

/* ---------- Services ---------- */
.info {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  background: #e8f4fb;
  margin-bottom: 14px;
}
.info strong { display: block; font-size: 12.5px; color: var(--navy); }
.info p { margin-top: 2px; font-size: 11.5px; line-height: 1.45; color: var(--text); }
.services { display: grid; gap: 12px; }
.service-card { padding: 16px; border-radius: 18px; }
.service-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.service-top h3 { font-size: 14.5px; font-weight: 800; }
.service-top strong { font-size: 14px; font-weight: 800; color: var(--teal-text); white-space: nowrap; }
.service-desc { margin-top: 6px; font-size: 12px; line-height: 1.5; color: var(--text); }
.est { display: inline-block; margin-top: 10px; padding: 4px 10px; border-radius: 999px; background: var(--teal-soft); color: var(--teal-text); font-size: 11px; font-weight: 700; }

/* ---------- Tips ---------- */
.tips { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.tip { padding: 14px; border-radius: 18px; }
.tip-icon { width: 40px; height: 40px; border-radius: 12px; background: var(--teal-soft); display: grid; place-items: center; font-size: 20px; }
.tip h3 { margin-top: 10px; font-size: 13px; font-weight: 800; }
.tip p { margin-top: 4px; font-size: 11.5px; line-height: 1.5; color: var(--text); }

/* ---------- Pickup + help ---------- */
.pickup-grid { display: grid; gap: 14px; margin-top: 12px; }
.steps { padding: 16px; border-radius: 20px; }
.steps .label { margin-top: 0; }
.step { display: flex; gap: 12px; padding: 12px 0; }
.step + .step { border-top: 1px solid #eaf1f4; }
.step:last-child { padding-bottom: 0; }
.step-no { flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%; background: var(--teal); color: #fff; font-size: 12.5px; font-weight: 800; display: grid; place-items: center; }
.step h3 { font-size: 13px; font-weight: 800; line-height: 1.35; }
.step p { margin-top: 3px; font-size: 11.5px; line-height: 1.5; color: var(--text); }
.help { padding: 16px; border-radius: 20px; display: flex; gap: 12px; align-items: flex-start; background: #e8f4fb; box-shadow: none; }
.help-icon { flex-shrink: 0; width: 42px; height: 42px; border-radius: 50%; background: #fff; display: grid; place-items: center; font-size: 20px; }
.help h3 { font-size: 14px; font-weight: 800; }
.help p { margin-top: 4px; font-size: 12px; line-height: 1.5; color: var(--text); }

/* ---------- Bottom tab bar ---------- */
.tabbar {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  z-index: 20;
  width: 100%;
  max-width: 480px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  padding: 8px 6px calc(8px + env(safe-area-inset-bottom));
  background: #fff;
  border-radius: 22px 22px 0 0;
  box-shadow: 0 -6px 26px rgba(13, 27, 74, 0.1);
}
.tab { border: 0; background: none; padding: 4px 0; display: flex; flex-direction: column; align-items: center; gap: 3px; color: #8a9bb5; font-size: 10.5px; font-weight: 600; }
.tab.on { color: var(--teal-text); }
.tab:hover { color: var(--teal-text); }

/* ---------- Pop-up + message ---------- */
.overlay { position: fixed; inset: 0; z-index: 40; background: rgba(13, 27, 74, 0.5); display: grid; place-items: center; padding: 20px; }
.modal { width: 100%; max-width: 340px; padding: 22px; border-radius: 24px; background: #fff; text-align: center; box-shadow: 0 20px 50px rgba(13, 27, 74, 0.3); }
.qr { display: block; width: 190px; height: 190px; margin: 16px auto 0; padding: 8px; border: 1.5px solid #e1ecf0; border-radius: 16px; }
.modal-note { margin-top: 14px; font-size: 12.5px; line-height: 1.5; color: var(--text); }
.toast {
  position: fixed;
  left: 50%;
  bottom: 92px;
  transform: translateX(-50%);
  z-index: 50;
  padding: 10px 18px;
  border-radius: 999px;
  background: rgba(13, 27, 74, 0.92);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

/* ================= TABLET (600px and up) ================= */
@media (min-width: 600px) {
  .hero { padding-top: 28px; }
  .hero-inner, .content { padding-left: 32px; padding-right: 32px; }
  .greeting h1 { font-size: 28px; }
  .promo { min-height: 190px; }
  .promo-text h2 { font-size: 16px; }
  .promo-text p { font-size: 12.5px; }
  .promo-big { font-size: 26px; }
  .promo-dates { font-size: 11px; }
  .services { grid-template-columns: repeat(3, 1fr); }
  .tips { grid-template-columns: repeat(4, 1fr); }
  .tabbar { bottom: 16px; border-radius: 24px; }
  .toast { bottom: 100px; }
}

/* ================= DESKTOP (960px and up) ================= */
@media (min-width: 960px) {
  .hero { padding: 32px 0 40px; }
  .hero-inner, .content { padding-left: 48px; padding-right: 48px; }
  .brand-name { font-size: 18px; }
  .brand-tag { font-size: 12px; }
  .brand-logo { width: 44px; height: 44px; }

  /* Greeting on the left, quick actions on the right */
  .hero-body { display: grid; grid-template-columns: 1fr 520px; gap: 40px; align-items: center; margin-top: 28px; }
  .hello { font-size: 16px; }
  .greeting h1 { font-size: 36px; }
  .where { font-size: 13px; }
  .quick { margin-top: 0; }

  /* Promo + progress on the left, orders on the right */
  .top-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 32px; align-items: start; }
  .top-grid .block { margin-top: 0; }
  .col { margin-top: 12px; }

  .pickup-grid { grid-template-columns: 1.3fr 1fr; align-items: start; }
}
`;