
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  BedDouble,
  CalendarPlus,
  Package,
  Search,
  Shirt,
  Sparkles,
  Tag,
} from "lucide-react";
import { getCurrentCustomer, logoutCustomer } from "../../services/authService.js";

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [slide, setSlide] = useState(0);
  const tab = "home";
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null);
  const [toast, setToast] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const touchX = useRef(null);

  useEffect(() => {
    let active = true;

    getCurrentCustomer()
      .then((account) => {
        if (!active) return;

        if (account) {
          const name = account.name || "Customer";
          const words = name.trim().split(/\s+/);

          setUser({
            id: String(account.id),
            name,
            firstName: words[0],
            initials: (
              words[0][0] +
              (words.length > 1 ? words[words.length - 1][0] : "")
            ).toUpperCase(),
            address: account.address || "Cebu City, Cebu",
          });
        }

        setAuthLoading(false);
      })
      .catch((error) => {
        if (active) {
          setAuthError(error.message);
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(
      () => setSlide((s) => (s + 1) % PROMOS.length),
      5000
    );

    return () => clearInterval(timer);
  }, [slide]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!menuOpen) return;

    const close = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  if (authLoading) {
    return (
      <div className="lg-loading">
        <div className="lg-loader" />
        <p>Preparing your LaundryGo dashboard...</p>
      </div>
    );
  }

  if (authError) {
    return <p role="alert" className="lg-error">{authError}</p>;
  }

  if (!user) return <Navigate to="/login" replace />;

  const promo = PROMOS[slide];

  function open(path, label) {
    if (READY_ROUTES.includes(path)) {
      navigate(path);
    } else {
      setToast(label + " is coming soon.");
    }
  }

  function goTab(name) {
    const routes = {
      home: "/dashboard",
      orders: "/orders",
      services: "/services",
      alerts: "/alerts",
      profile: "/profile",
    };

    navigate(routes[name] || "/dashboard");
  }

  async function logout() {
    try {
      await logoutCustomer();
      navigate("/login");
    } catch (error) {
      setToast(error.message);
    }
  }

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e) => {
    if (touchX.current === null) return;

    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;

    if (Math.abs(dx) < 40) return;

    setSlide((s) =>
      dx < 0
        ? (s + 1) % PROMOS.length
        : (s - 1 + PROMOS.length) % PROMOS.length
    );
  };

  return (
    <div className="lg-dash">
      <style>{css}</style>

      <div className="dashboard-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-logo"><LogoIcon /></div>
            <div>
              <div className="brand-name">LaundryGo</div>
              <div className="brand-tag">Fresh Clothes. Easy Tracking.</div>
            </div>
          </div>

          <nav className="side-nav" aria-label="Customer navigation">
            {TABS.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                className={"side-link" + (tab === key ? " on" : "")}
                aria-current={tab === key ? "page" : undefined}
                onClick={() => goTab(key)}
              >
                <Icon />
                <span>{key === "home" ? "Dashboard" : label}</span>
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button type="button" className="side-link logout-link" onClick={logout}>
              <LogoutIcon />
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        <div className="dashboard-main">
          <header className="main-topbar">
            <div className="mobile-brand">
              <div className="brand-logo"><LogoIcon /></div>
              <span>LaundryGo</span>
            </div>

            <nav className="toolbar-quick" aria-label="Quick actions">
              {QUICK.map(({ key, label, path, Icon }) => (
                <button
                  key={key}
                  type="button"
                  className={"toolbar-action" + (key === "book" ? " primary" : "")}
                  aria-label={label}
                  onClick={() => open(path, label)}
                >
                  <Icon />
                  <span>{label}</span>
                </button>
              ))}
            </nav>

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
                    <div
                      className="menu-backdrop"
                      onClick={() => setMenuOpen(false)}
                    />

                    <div className="menu" role="menu">
                      <div className="menu-user">
                        <strong>{user.name}</strong>
                        <span>{user.id}</span>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate("/profile");
                        }}
                      >
                        <ProfileIcon />
                        My Profile
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="logout-button"
                        onClick={logout}
                      >
                        <LogoutIcon />
                        Log out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

      {/* MAIN CONTENT */}
      <main className="content">
        <div className="welcome-line">
          <div>
            <span className="section-kicker">CUSTOMER OVERVIEW</span>
            <h2>Dashboard</h2>
            <p className="dashboard-greeting">Hello, {user.firstName}! 👋</p>
            <p className="dashboard-location">
              <PinIcon />
              <span>{user.address}</span>
            </p>
            <p className="dashboard-caption">Your laundry day, made easier.</p>
          </div>

          <div className="today-chip">
            <span className="online-dot" />
            LaundryGo
          </div>
        </div>

        <div className="top-grid dashboard-card-row">
          {/* PROMOTIONS */}
          <section aria-label="Promotions">
              <div
                className="promo"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
              >
                <div className="promo-text">
                  <span className="promo-label">
                    <SparkleIcon /> SPECIAL OFFER
                  </span>

                  <h2>{promo.title}</h2>
                  <p>{promo.text}</p>

                  <strong className="promo-big">{promo.big}</strong>
                  <span className="promo-dates">{promo.dates}</span>

                  <button
                    type="button"
                    className="promo-btn"
                    onClick={() => open("/book", "Booking")}
                  >
                    Book Now <ArrowIcon />
                  </button>
                </div>

                <div className="promo-photo">
                  {!imageFailed ? (
                    <img
                      src="/images/laundry.jpg"
                      alt="Laundry basket and washing machine"
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <span className="promo-emoji">🧺</span>
                  )}

                  <div className="promo-photo-overlay" />
                </div>

                <span className="promo-count">
                  {slide + 1} / {PROMOS.length}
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

          {/* CURRENT ORDER */}
          <section className="progress card" aria-label="Laundry in progress">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">LIVE ORDER UPDATE</span>
                  <h2>Laundry in Progress</h2>
                </div>

                <span className="live-indicator">
                  <span />
                  LIVE
                </span>
              </div>

              <div className="progress-top">
                <div>
                  <p className="eyebrow">ORDER REFERENCE</p>
                  <h2 className="order-no">#{CURRENT_ORDER.id}</h2>
                  <p className="service">{CURRENT_ORDER.service}</p>
                  <p className="weight">
                    <ScaleIcon /> Final Weight: {CURRENT_ORDER.weight}
                  </p>
                </div>

                <div className="progress-right">
                  <span className="total-label">Final Total</span>
                  <strong className="total">{CURRENT_ORDER.total}</strong>
                  <span className="pill teal">{STAGES[CURRENT_STAGE]}</span>
                </div>
              </div>

              <div className="progress-divider" />

              <div className="stage-heading">
                <span>Order progress</span>
                <span>{Math.round(((CURRENT_STAGE + 1) / STAGES.length) * 100)}%</span>
              </div>

              <div className="progress-bar">
                <span
                  style={{
                    width: `${((CURRENT_STAGE + 1) / STAGES.length) * 100}%`,
                  }}
                />
              </div>

              <details className="stage-details">
                <summary>View all order stages</summary>
                <ol className="stages">
                  {STAGES.map((label, i) => {
                    const state =
                      i < CURRENT_STAGE
                        ? "done"
                        : i === CURRENT_STAGE
                          ? "current"
                          : "todo";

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

                <div className="current-status">
                  <div className="current-info">
                    <span className="current-icon">
                      <WashingIcon />
                    </span>

                    <div>
                      <p className="current-eyebrow">CURRENT STATUS</p>
                      <p className="current-name">
                        {STAGES[CURRENT_STAGE].toUpperCase()}
                      </p>
                      <p className="current-note">
                        Order details update automatically
                      </p>
                    </div>
                  </div>
                </div>
              </details>

              <div className="progress-action-row">
                <span>Current status: {STAGES[CURRENT_STAGE]}</span>
                <button
                  type="button"
                  className="track-btn"
                  onClick={() =>
                    open("/orders/" + CURRENT_ORDER.id, "Order tracking")
                  }
                >
                  Track Order <ArrowIcon />
                </button>
              </div>
          </section>

          <section className="card order-summary" aria-label="Order summary">
            <div className="summary-top">
              <span className="section-kicker">YOUR LAUNDRY</span>
              <span className="summary-icon"><OrdersIcon /></span>
            </div>

            <p className="summary-label">Active orders</p>
            <strong className="summary-count">{TOTAL_ORDERS}</strong>

            <div className="summary-details">
              <div>
                <span className="summary-dot ready" />
                <strong>{ORDERS.filter((order) => order.ready).length}</strong>
                <span>Ready for pickup</span>
              </div>
              <div>
                <span className="summary-dot pending" />
                <strong>
                  {ORDERS.filter((order) => order.status === "Pending Approval").length}
                </strong>
                <span>Pending approval</span>
              </div>
              <div>
                <span className="summary-dot active" />
                <strong>
                  {ORDERS.filter(
                    (order) => !order.ready && order.status !== "Pending Approval",
                  ).length}
                </strong>
                <span>In progress</span>
              </div>
            </div>

            <button
              type="button"
              className="summary-link"
              onClick={() => open("/orders", "Orders")}
            >
              View all orders <ArrowIcon />
            </button>
          </section>
        </div>

        {/* ACTIVE ORDERS */}
        <section className="block orders-block">
            <div className="block-head">
              <div>
                <span className="section-kicker">YOUR LAUNDRY</span>
                <h2>
                Active Orders <span className="count">{TOTAL_ORDERS}</span>
                </h2>
              </div>

              <button
                type="button"
                className="see-all"
                onClick={() => open("/orders", "Orders")}
              >
                View All <ArrowIcon />
              </button>
            </div>

            <p className="label">Active Orders</p>

            <div className="orders-table-head" aria-hidden="true">
              <span>Order</span>
              <span>Service</span>
              <span>Status</span>
              <span>Total</span>
            </div>

            <div className="orders">
              {ORDERS.map((o) => (
                <article className="order" key={o.id}>
                  <div className="order-top">
                    <div className="order-id">
                      #{o.id}
                      <span className={"tag " + o.tag.toLowerCase()}>
                        {o.tag}
                      </span>
                    </div>

                    <div className="order-price">{o.price}</div>
                  </div>

                  <p className="order-meta">{o.meta}</p>

                  <div className="order-bottom">
                    <span className={"pill " + o.tone}>{o.status}</span>

                    {o.ready && (
                      <button
                        type="button"
                        className="qr-btn"
                        onClick={() => setQrOrder(o)}
                      >
                        <QrIcon /> Claim QR
                      </button>
                    )}
                  </div>

                  {o.ready && (
                    <p className="ready-note">
                      <CheckCircleIcon /> Your laundry is ready for pickup!
                    </p>
                  )}
                </article>
              ))}
            </div>

            <button
              type="button"
              className="orders-footer"
              onClick={() => open("/orders", "Orders")}
            >
              Manage all your orders <ArrowIcon />
            </button>
        </section>

        {/* SERVICES */}
        <section className="block">
          <div className="block-head">
            <div>
              <span className="section-kicker">OUR SERVICES</span>
              <h2>Services &amp; Pricing</h2>
            </div>

            <button
              type="button"
              className="see-all"
              onClick={() => open("/services", "Services")}
            >
              View All <ArrowIcon />
            </button>
          </div>

          <p className="label">What We Offer</p>

          <div className="info">
            <span className="info-icon"><InfoIcon /></span>
            <div>
              <strong>Browse our laundry services</strong>
              <p>
                These are our available services. To place an order, use Book
                Now above.
              </p>
            </div>
          </div>

          <div className="services">
            {SERVICES.map((s) => (
              <article className="service-card card" key={s.name}>
                <div className="service-card-icon">
                  <s.Icon size={25} strokeWidth={2.2} aria-hidden="true" />
                </div>

                <div className="service-card-content">
                  <div className="service-top">
                    <h3>{s.name}</h3>
                    <strong>{s.price}</strong>
                  </div>

                  <p className="service-desc">{s.desc}</p>

                  <span className="est">
                    <ClockIcon /> {s.est}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* TIPS */}
        <section className="block">
          <div className="block-head">
            <div>
              <span className="section-kicker">A LITTLE GUIDANCE</span>
              <h2>Helpful Tips</h2>
            </div>
          </div>

          <p className="label">Laundry Preparation</p>

          <div className="tips">
            {TIPS.map((t, i) => (
              <article className="tip card" key={t.title}>
                <div className="tip-top">
                  <span className="tip-icon">
                    <t.Icon size={23} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <span className="tip-number">
                    0{i + 1}
                  </span>
                </div>

                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* PICKUP AND HELP */}
        <section className="block">
          <div className="block-head">
            <div>
              <span className="section-kicker">WE'RE HERE TO HELP</span>
              <h2>Pickup &amp; Help</h2>
            </div>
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
              <span className="help-icon">
                <MessageIcon />
              </span>

              <div>
                <span className="section-kicker">CUSTOMER SUPPORT</span>
                <h3>Need Help?</h3>
                <p>
                  For questions about your laundry, ask the team at the store
                  in Cebu City, Cebu.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* BOTTOM NAVIGATION */}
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
        </div>
      </div>

      {/* QR MODAL */}
      {qrOrder && (
        <div className="overlay" onClick={() => setQrOrder(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Claim code"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={() => setQrOrder(null)}
            >
              ×
            </button>

            <span className="modal-icon"><QrIcon /></span>
            <p className="eyebrow">YOUR PICKUP CLAIM CODE</p>
            <h2 className="order-no">#{qrOrder.id}</h2>

            <QrPlaceholder value={qrOrder.id} />

            <p className="modal-note">
              Show this code to our staff at the counter to claim your laundry.
            </p>

            <button
              type="button"
              className="track-btn wide"
              onClick={() => setQrOrder(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircleIcon />
          {toast}
        </div>
      )}
    </div>
  );
}

/* QR PLACEHOLDER */

function QrPlaceholder({ value }) {
  const size = 21;

  const cells = useMemo(() => {
    let seed = 0;

    for (const ch of value) {
      seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    }

    const out = [];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inCorner =
          (x < 7 && y < 7) ||
          (x >= size - 7 && y < 7) ||
          (x < 7 && y >= size - 7);

        if (inCorner) continue;

        seed = (seed * 1664525 + 1013904223) >>> 0;

        if (seed >>> 28 > 6) out.push([x, y]);
      }
    }

    return out;
  }, [value]);

  const corner = (x, y) => (
    <g key={x + "-" + y}>
      <rect x={x} y={y} width="7" height="7" fill="#102b48" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#102b48" />
    </g>
  );

  return (
    <svg
      className="qr"
      viewBox={"0 0 " + size + " " + size}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Claim code"
    >
      <rect width={size} height={size} fill="#fff" />

      {cells.map(([x, y]) => (
        <rect
          key={x + "," + y}
          x={x}
          y={y}
          width="1"
          height="1"
          fill="#102b48"
        />
      ))}

      {corner(0, 0)}
      {corner(size - 7, 0)}
      {corner(0, size - 7)}
    </svg>
  );
}

/* ICONS */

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
    <path d="M11 9v4l2.5 1.5M17.5 4.5l2 2M20 3l-1 3" />
  </svg>
);

const ProfileIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </svg>
);

const PinIcon = () => (
  <svg {...base} width="13" height="13">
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
  <svg {...base} width="18" height="18">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
  </svg>
);

const LogoIcon = () => (
  <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
    <defs>
      <linearGradient id="lgDashLogo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#55d5dc" />
        <stop offset="1" stopColor="#128caa" />
      </linearGradient>
    </defs>

    <circle cx="20" cy="20" r="16" stroke="url(#lgDashLogo)" strokeWidth="2.8" />
    <circle cx="20" cy="20" r="9" stroke="url(#lgDashLogo)" strokeWidth="2.8" />
    <path
      d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0"
      stroke="url(#lgDashLogo)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="9.5" r="1.2" fill="#128caa" />
    <circle cx="16" cy="9.5" r="1.2" fill="#128caa" />
  </svg>
);

const ArrowIcon = () => (
  <svg {...base} width="15" height="15">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const SparkleIcon = () => (
  <svg {...base} width="14" height="14">
    <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" />
  </svg>
);

const ScaleIcon = () => (
  <svg {...base} width="15" height="15">
    <path d="M12 3v18M5 7h14M5 7l-3 7h6L5 7zM19 7l-3 7h6l-3-7zM8 21h8" />
  </svg>
);

const WashingIcon = () => (
  <svg {...base} width="21" height="21">
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <circle cx="12" cy="13" r="5" />
    <path d="M8 6h.01M11 6h.01M9 13c1.5-2 4.5-2 6 0" />
  </svg>
);

const ClockIcon = () => (
  <svg {...base} width="14" height="14">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const InfoIcon = () => (
  <svg {...base} width="19" height="19">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);

const CheckCircleIcon = () => (
  <svg {...base} width="15" height="15">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12l3 3 5-6" />
  </svg>
);

const MessageIcon = () => (
  <svg {...base} width="22" height="22">
    <path d="M21 11.5a8.5 8.5 0 01-12.7 7.4L3 21l2.1-5.3A8.5 8.5 0 1121 11.5z" />
    <path d="M8 11h8M8 14h5" />
  </svg>
);

const LogoutIcon = () => (
  <svg {...base} width="17" height="17">
    <path d="M10 17l5-5-5-5M15 12H3" />
    <path d="M12 3h6a2 2 0 012 2v14a2 2 0 01-2 2h-6" />
  </svg>
);

/* DATA */

const READY_ROUTES = [
  "/dashboard",
  "/login",
  "/services",
  "/book",
  "/booking",
  "/orders",
  "/alerts",
  "/profile",
];

const QUICK = [
  { key: "book", label: "Book Now", path: "/book", Icon: CalendarPlus },
  { key: "payment", label: "Payment", path: "/payment", Icon: CardIcon },
  { key: "alerts", label: "Notifications", path: "/alerts", Icon: BellIcon },
];

const TABS = [
  { key: "home", label: "Home", Icon: HomeIcon },
  { key: "orders", label: "Orders", Icon: OrdersIcon },
  { key: "services", label: "Services", Icon: ServicesIcon },
  { key: "alerts", label: "Alerts", Icon: BellIcon },
  { key: "profile", label: "Profile", Icon: ProfileIcon },
];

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

const CURRENT_STAGE = 3;

const CURRENT_ORDER = {
  id: "LG-2001",
  service: "Wash, Dry & Fold",
  weight: "6.2 kg",
  total: "₱186",
};

const TOTAL_ORDERS = 8;

const ORDERS = [
  {
    id: "LG-1001",
    tag: "BOOKING",
    price: "~₱135",
    meta: "~3 kg · Wash & Fold",
    status: "Pending Approval",
    tone: "amber",
  },
  {
    id: "LG-2001",
    tag: "ACTIVE",
    price: "₱186",
    meta: "6.2 kg · Wash, Dry & Fold",
    status: "Washing",
    tone: "blue",
  },
  {
    id: "LG-2002",
    tag: "BOOKING",
    price: "₱220",
    meta: "5.5 kg · Wash & Dry",
    status: "Processing",
    tone: "blue",
  },
  {
    id: "LG-2003",
    tag: "READY",
    price: "₱180",
    meta: "4 kg · Wash & Fold",
    status: "Ready for Pickup",
    tone: "green",
    ready: true,
  },
];

const SERVICES = [
  {
    Icon: Sparkles,
    name: "Wash, Dry & Fold",
    price: "₱30/kg",
    desc: "Everyday clothes washed, dried, and neatly folded.",
    est: "Est. 24 hours",
  },
  {
    Icon: Shirt,
    name: "Wash, Dry & Press",
    price: "₱50/kg",
    desc: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
    est: "Est. 24–48 hours",
  },
  {
    Icon: BedDouble,
    name: "Heavy Laundry",
    price: "₱40/kg",
    desc: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
    est: "Est. 24–48 hours",
  },
];

const TIPS = [
  {
    Icon: Shirt,
    title: "Sort by Color",
    text: "Separate darks, lights, and whites to prevent color bleeding.",
  },
  {
    Icon: Search,
    title: "Check Pockets",
    text: "Remove all items from pockets before drop-off.",
  },
  {
    Icon: Tag,
    title: "Read Care Labels",
    text: "Flag delicate items so our team handles them with care.",
  },
  {
    Icon: Package,
    title: "Use a Laundry Bag",
    text: "Pack items in a bag for easy drop-off and pickup.",
  },
];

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

/* PREMIUM RESPONSIVE DESIGN */

const css = `
.lg-dash,
.lg-dash * {
  box-sizing: border-box;
}

.lg-dash {
  --teal: #16a6b9;
  --teal-dark: #087f91;
  --teal-light: #e7f8fa;
  --lg-border: #b9dce2;
  --navy: #15334b;
  --muted: #8395a7;
  --text: #63788b;
  --bg: #fff;
  --border: #c6e3e7;
  --green: #15966a;
  --blue: #3979d7;

  min-height: 100vh;
  position: relative;
  background: var(--customer-page-background);
  background-attachment: fixed;
  color: var(--navy);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}

.lg-dash h1,
.lg-dash h2,
.lg-dash h3,
.lg-dash p,
.lg-dash ol {
  margin: 0;
  padding: 0;
}

.lg-dash button {
  font: inherit;
  cursor: pointer;
}

.lg-dash button:focus-visible {
  outline: 3px solid rgba(22,166,185,.3);
  outline-offset: 3px;
}

/* LOADING */

.lg-loading {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 16px;
  background: #f4f8fb;
  color: #15334b;
  font: 600 14px Inter, sans-serif;
}

.lg-loader {
  width: 42px;
  height: 42px;
  border: 4px solid #dceef1;
  border-top-color: #16a6b9;
  border-radius: 50%;
  animation: lg-spin .8s linear infinite;
}

.lg-error {
  margin: 30px;
  padding: 18px;
  border-radius: 14px;
  background: #fff0f0;
  color: #b42318;
}

@keyframes lg-spin {
  to { transform: rotate(360deg); }
}

/* HERO */

.lg-dash .hero {
  position: relative;
  overflow: hidden;
  padding: 22px 0 48px;
  background:
    radial-gradient(circle at 90% 5%, rgba(255,255,255,.19), transparent 25%),
    linear-gradient(125deg, #087f96 0%, #13a7ba 48%, #64c9d2 100%);
}

.lg-dash .hero-inner {
  position: relative;
  z-index: 2;
  max-width: 1280px;
  margin: auto;
  padding: 0 22px;
}

.lg-dash .bubble {
  position: absolute;
  border-radius: 50%;
  background: rgba(255,255,255,.09);
  pointer-events: none;
}

.lg-dash .b1 {
  width: 180px;
  height: 180px;
  top: -100px;
  left: 42%;
}

.lg-dash .b2 {
  width: 110px;
  height: 110px;
  right: 8%;
  bottom: -35px;
}

.lg-dash .b3 {
  width: 75px;
  height: 75px;
  left: -25px;
  bottom: 35px;
}

/* HEADER */

.lg-dash .topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lg-dash .brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.lg-dash .brand-logo {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 18px rgba(9,55,74,.15);
}

.lg-dash .brand-name {
  font-size: 19px;
  font-weight: 850;
  color: #fff;
  letter-spacing: -.5px;
}

.lg-dash .brand-tag {
  margin-top: 3px;
  font-size: 11px;
  color: rgba(255,255,255,.83);
}

.lg-dash .top-actions {
  display: flex;
  align-items: center;
  gap: 11px;
}

.lg-dash .round-btn {
  position: relative;
  width: 42px;
  height: 42px;
  border: 1px solid rgba(255,255,255,.35);
  border-radius: 14px;
  background: rgba(255,255,255,.15);
  color: #fff;
  display: grid;
  place-items: center;
  transition: .2s ease;
}

.lg-dash .round-btn:hover {
  background: rgba(255,255,255,.27);
  transform: translateY(-2px);
}

.lg-dash .round-btn svg {
  width: 20px;
  height: 20px;
  stroke-width: 2.2;
}

.lg-dash .round-btn.avatar {
  border-radius: 50%;
  background: #fff;
  color: var(--teal-dark);
  font-weight: 800;
  font-size: 13px;
}

.lg-dash .red-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 9px;
  height: 9px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #fa6565;
}

.lg-dash .avatar-wrap {
  position: relative;
}

.lg-dash .menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
}

.lg-dash .menu {
  position: absolute;
  top: 40px;
  right: 0;
  z-index: 31;
  width: 225px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 17px;
  background: #fff;
  box-shadow: 0 18px 45px rgba(17,48,69,.18);
}

.lg-dash .menu-user {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px;
  border-bottom: 1px solid var(--border);
}

.lg-dash .menu strong {
  font-size: 14px;
  color: var(--navy);
}

.lg-dash .menu span {
  font-size: 11px;
  color: var(--muted);
  word-break: break-all;
}

.lg-dash .menu button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 5px;
  padding: 11px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--navy);
  font-size: 13px;
  font-weight: 650;
  text-align: left;
}

.lg-dash .menu button:hover {
  background: var(--teal-light);
  color: var(--teal-dark);
}

.lg-dash .menu .logout-button {
  color: #d34c4c;
}

/* GREETING */

.lg-dash .hero-body {
  display: flex;
  flex-direction: column;
  gap: 25px;
  margin-top: 35px;
}

.lg-dash .hello {
  color: rgba(255,255,255,.85);
  font-size: 14px;
  font-weight: 550;
}

.lg-dash .greeting h1 {
  margin-top: 5px;
  color: #fff;
  font-size: clamp(28px, 5vw, 39px);
  line-height: 1.15;
  font-weight: 850;
  letter-spacing: -1.3px;
}

.lg-dash .greeting h1 span {
  font-size: .75em;
}

.lg-dash .where {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 10px;
  color: rgba(255,255,255,.87);
  font-size: 12px;
}

.lg-dash .where span {
  overflow: hidden;
  max-width: 280px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lg-dash .hero-caption {
  margin-top: 13px;
  color: rgba(255,255,255,.75);
  font-size: 12px;
}

/* QUICK ACTIONS */

.lg-dash .quick {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 5px;
  padding: 15px 7px;
  border: 1px solid #b8e2e7;
  border-radius: 19px;
  background: rgba(255,255,255,.96);
  box-shadow: 0 12px 32px rgba(12,70,88,.13);
}

.lg-dash .quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  padding: 5px 2px;
  border: 0;
  border-radius: 12px;
  background: transparent;
}

.lg-dash .quick-item:hover {
  background: #f3fafb;
}

.lg-dash .quick-item-primary {
  border: 1px solid #c3e6eb;
  background: linear-gradient(145deg, #f3fcfd, #e6f7f9);
  box-shadow: 0 5px 14px rgba(8,137,156,.1);
}

.lg-dash .quick-item-primary:hover {
  border-color: #82cbd4;
  background: linear-gradient(145deg, #eafafb, #dff4f6);
}

.lg-dash .quick-icon {
  display: grid;
  place-items: center;
  width: 47px;
  height: 47px;
  border: 1px solid rgba(22,166,185,.13);
  border-radius: 13px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.72);
  transition: transform .2s ease;
}

.lg-dash .quick-icon svg {
  width: 22px;
  height: 22px;
  stroke-width: 2.3;
}

.lg-dash .quick-item:hover .quick-icon {
  transform: translateY(-3px);
}

.lg-dash .quick-icon.book {
  border-color: #138fa1;
  background: linear-gradient(145deg,#29bac6,#07889b);
  color: #fff;
  box-shadow: 0 6px 14px rgba(8,137,156,.25), inset 0 1px 0 rgba(255,255,255,.24);
}

.lg-dash .quick-icon.payment {
  background: #f2ebff;
  color: #8c62ce;
}

.lg-dash .quick-icon.alerts {
  background: #fff2e5;
  color: #df8c36;
}

.lg-dash .quick-label {
  color: #345166;
  font-size: 10px;
  font-weight: 750;
  text-align: center;
}

.lg-dash .quick-item-primary .quick-label {
  color: #087f91;
  font-size: 10px;
  font-weight: 850;
}

/* CONTENT */

.lg-dash .content {
  width: 100%;
  max-width: 1280px;
  margin: -18px auto 0;
  padding: 0 22px 115px;
  position: relative;
  z-index: 3;
}

.lg-dash .welcome-line {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 15px;
  margin: 28px 0 24px;
}

.lg-dash .welcome-line h2 {
  margin-top: 5px;
  color: var(--navy);
  font-size: 25px;
  font-weight: 850;
  letter-spacing: -.8px;
}

.lg-dash .welcome-line p {
  margin-top: 5px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.lg-dash .section-kicker {
  display: block;
  color: #179daf;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: 1.35px;
}

.lg-dash .today-chip {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border: 1px solid #c1e1e5;
  border-radius: 999px;
  background: #fff;
  color: #587181;
  font-size: 10px;
  font-weight: 750;
  white-space: nowrap;
  box-shadow: 0 3px 12px rgba(16,123,143,.07);
}

.lg-dash .online-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22b47c;
  box-shadow: 0 0 0 3px #e2f7ee;
}

.lg-dash .top-grid {
  display: grid;
  gap: 22px;
}

.lg-dash .col {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.lg-dash .block {
  margin-top: 30px;
}

.lg-dash .card {
  border: 1px solid #bfdfe4;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 6px 20px rgba(10,108,128,.075), 0 0 0 1px rgba(22,166,185,.05);
}

.lg-dash .block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lg-dash .block-head h2 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 5px;
  color: var(--navy);
  font-size: 19px;
  font-weight: 850;
  letter-spacing: -.45px;
}

.lg-dash .count {
  display: inline-grid;
  min-width: 25px;
  height: 23px;
  padding: 0 7px;
  place-items: center;
  border-radius: 8px;
  background: #e6f7f8;
  color: #078da1;
  font-size: 11px;
  font-weight: 800;
}

.lg-dash .see-all {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 0;
  border: 0;
  background: transparent;
  color: #078fa3;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

.lg-dash .see-all:hover {
  color: #075f70;
}

.lg-dash .label {
  margin: 13px 0;
  color: #718598;
  font-size: 12px;
  font-weight: 700;
}

/* PROMO */

.lg-dash .promo {
  position: relative;
  display: grid;
  grid-template-columns: 58% 42%;
  min-height: 205px;
  overflow: hidden;
  border: 1px solid rgba(8,127,145,.38);
  border-radius: 20px;
  background: #078da3;
  box-shadow: 0 10px 25px rgba(11,142,162,.17), 0 0 0 1px rgba(22,166,185,.1);
}

.lg-dash .promo-text {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 20px 13px 18px 19px;
  color: #fff;
  background: linear-gradient(140deg,#087f96,#16aabd);
}

.lg-dash .promo-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: 1px;
  opacity: .9;
}

.lg-dash .promo-text h2 {
  margin-top: 12px;
  font-size: 15px;
  font-weight: 850;
  line-height: 1.3;
}

.lg-dash .promo-text p {
  margin-top: 7px;
  color: rgba(255,255,255,.88);
  font-size: 11px;
  line-height: 1.5;
}

.lg-dash .promo-big {
  margin-top: 11px;
  font-size: clamp(19px,3vw,26px);
  font-weight: 900;
  letter-spacing: -.7px;
}

.lg-dash .promo-dates {
  margin-top: 4px;
  font-size: 9px;
  opacity: .8;
}

.lg-dash .promo-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 16px;
  padding: 0 19px;
  border: 1px solid rgba(255,255,255,.82);
  border-radius: 999px;
  background: linear-gradient(135deg,#fff,#e7f8fa);
  color: #087f91;
  font-size: 12px;
  font-weight: 900;
  box-shadow: 0 6px 16px rgba(0,55,68,.2);
  transition: .2s ease;
}

.lg-dash .promo-btn svg {
  width: 20px;
  height: 20px;
  padding: 3px;
  border-radius: 50%;
  background: #dff3f5;
  stroke-width: 2.3;
  transition: transform .2s ease;
}

.lg-dash .promo-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 9px 20px rgba(0,55,68,.26);
}

.lg-dash .promo-btn:hover svg {
  transform: translateX(2px);
}

.lg-dash .promo-photo {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(145deg,#dff5f5,#a8dce4);
}

.lg-dash .promo-photo img {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  object-fit: cover;
  object-position: left center;
}

.lg-dash .promo-photo-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg,rgba(12,147,164,.12),transparent);
}

.lg-dash .promo-emoji {
  font-size: 64px;
  filter: drop-shadow(0 10px 8px rgba(37, 91, 103, .3));
  transform: perspective(180px) rotateX(-8deg) rotateY(-10deg);
}

.lg-dash .promo-count {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 3;
  padding: 5px 9px;
  border: 1px solid rgba(255,255,255,.2);
  border-radius: 999px;
  background: rgba(14,50,67,.5);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
}

.lg-dash .dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
}

.lg-dash .dot {
  width: 7px;
  height: 7px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #c8d8de;
  transition: .2s ease;
}

.lg-dash .dot.on {
  width: 22px;
  background: #129db0;
}

/* PROGRESS CARD */

.lg-dash .progress {
  padding: 21px;
}

.lg-dash .section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.lg-dash .section-heading h2 {
  margin-top: 5px;
  color: var(--navy);
  font-size: 17px;
  font-weight: 850;
}

.lg-dash .live-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 999px;
  background: #e8f8ef;
  color: #15966a;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: .6px;
}

.lg-dash .live-indicator span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #1ca878;
  box-shadow: 0 0 0 3px rgba(28,168,120,.13);
}

.lg-dash .progress-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 22px;
}

.lg-dash .eyebrow {
  color: #8b9baa;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: 1px;
}

.lg-dash .order-no {
  margin-top: 7px;
  color: #18394e;
  font-size: 23px;
  font-weight: 900;
  letter-spacing: -.6px;
}

.lg-dash .service {
  margin-top: 5px;
  font-size: 13px;
  font-weight: 750;
}

.lg-dash .weight {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 7px;
  color: #8495a4;
  font-size: 11px;
}

.lg-dash .progress-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.lg-dash .total-label {
  color: #8b9baa;
  font-size: 10px;
  font-weight: 650;
}

.lg-dash .total {
  margin-top: 3px;
  color: #0a9cad;
  font-size: 27px;
  font-weight: 900;
  letter-spacing: -.8px;
}

.lg-dash .pill {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 11px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
}

.lg-dash .pill.teal {
  background: #e5f7f8;
  color: #078c9f;
}

.lg-dash .pill.amber {
  background: #fff4df;
  color: #a76b10;
}

.lg-dash .pill.blue {
  background: #eaf1ff;
  color: #396dc1;
}

.lg-dash .pill.green {
  background: #e4f7ed;
  color: #168356;
}

.lg-dash .progress-right .pill {
  margin-top: 9px;
}

.lg-dash .progress-divider {
  height: 1px;
  margin: 20px 0 15px;
  background: #edf1f3;
}

.lg-dash .stage-heading {
  display: flex;
  justify-content: space-between;
  color: #718596;
  font-size: 10px;
  font-weight: 750;
}

.lg-dash .stage-heading span:last-child {
  color: #1098a9;
}

.lg-dash .progress-bar {
  height: 6px;
  margin-top: 9px;
  overflow: hidden;
  border-radius: 99px;
  background: #edf2f4;
}

.lg-dash .progress-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg,#1aa7b8,#64cbd1);
  transition: width .3s ease;
}

.lg-dash .stages {
  display: grid;
  grid-template-columns: repeat(4,1fr);
  gap: 18px 5px;
  margin-top: 20px;
  list-style: none;
}

.lg-dash .stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  text-align: center;
}

.lg-dash .stage-dot {
  display: grid;
  width: 23px;
  height: 23px;
  place-items: center;
  border: 2px solid #dce5e9;
  border-radius: 50%;
  background: #f3f6f7;
}

.lg-dash .stage-label {
  color: #8999a6;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.35;
}

.lg-dash .stage.done .stage-dot {
  border-color: #15966a;
  background: #15966a;
  color: #fff;
}

.lg-dash .stage.done .stage-label {
  color: #15966a;
}

.lg-dash .stage.current .stage-dot {
  border-color: #3292dc;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(50,146,220,.13);
}

.lg-dash .stage.current .stage-dot i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3292dc;
}

.lg-dash .stage.current .stage-label {
  color: #327dc3;
}

.lg-dash .current-status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
  padding: 14px;
  border: 1px solid #b8e0e4;
  border-radius: 15px;
  background: #f0fafb;
  box-shadow: 0 4px 14px rgba(16,142,160,.08);
}

.lg-dash .current-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lg-dash .current-icon {
  display: grid;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid #b9e1e6;
  border-radius: 12px;
  background: linear-gradient(145deg,#effcfd,#d8f1f3);
  color: #1199aa;
  box-shadow: 0 4px 11px rgba(15,126,144,.12);
}

.lg-dash .current-eyebrow {
  color: #1395a6;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: .8px;
}

.lg-dash .current-name {
  margin-top: 3px;
  font-size: 13px;
  font-weight: 900;
}

.lg-dash .current-note {
  margin-top: 3px;
  color: #8296a4;
  font-size: 9px;
}

.lg-dash .track-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 39px;
  padding: 0 14px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(135deg,#19adbd,#07869c);
  color: #fff;
  font-size: 10px;
  font-weight: 850;
  box-shadow: 0 5px 13px rgba(9,148,165,.18);
  transition: .2s ease;
}

.lg-dash .track-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 17px rgba(9,148,165,.25);
}

/* ORDERS */

.lg-dash .orders {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.lg-dash .order {
  padding: 15px;
  border: 1px solid #c2e1e5;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 4px 14px rgba(10,108,128,.07);
  transition: .2s ease;
}

.lg-dash .order:hover {
  border-color: #98d0d8;
  box-shadow: 0 7px 20px rgba(19,77,93,.11);
  transform: translateY(-2px);
}

.lg-dash .order-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.lg-dash .order-id {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: #203e53;
  font-size: 13px;
  font-weight: 850;
}

.lg-dash .order-price {
  color: #173e53;
  font-size: 14px;
  font-weight: 900;
}

.lg-dash .tag {
  padding: 4px 7px;
  border-radius: 6px;
  font-size: 8px;
  font-weight: 900;
  letter-spacing: .5px;
}

.lg-dash .tag.booking {
  background: #eff2f7;
  color: #66778c;
}

.lg-dash .tag.active {
  background: #e4f7f8;
  color: #078c9f;
}

.lg-dash .tag.ready {
  background: #e4f7ed;
  color: #168356;
}

.lg-dash .order-meta {
  margin-top: 8px;
  color: #899aa8;
  font-size: 11px;
}

.lg-dash .order-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
}

.lg-dash .qr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid #bfe5e8;
  border-radius: 9px;
  background: #f2fbfb;
  color: #078c9f;
  font-size: 10px;
  font-weight: 850;
}

.lg-dash .qr-btn:hover {
  background: #e0f5f6;
}

.lg-dash .ready-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 11px;
  color: #168356;
  font-size: 10px;
  font-weight: 750;
}

.lg-dash .orders-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  margin-top: 12px;
  padding: 11px;
  border: 1px dashed #c8e5e8;
  border-radius: 11px;
  background: #f7fcfc;
  color: #078c9f;
  font-size: 10px;
  font-weight: 800;
}

.lg-dash .orders-footer:hover {
  background: #eaf8f9;
}

/* SERVICES */

.lg-dash .info {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  margin-bottom: 14px;
  padding: 13px 15px;
  border: 1px solid #bedfe5;
  border-radius: 13px;
  background: #eef8fa;
  box-shadow: 0 4px 14px rgba(10,108,128,.06);
}

.lg-dash .info-icon {
  display: grid;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid #bfe2e7;
  border-radius: 11px;
  background: linear-gradient(145deg,#f8ffff,#d9f1f4);
  color: #128da0;
  box-shadow: 0 4px 10px rgba(15,126,144,.1);
}

.lg-dash .info strong {
  display: block;
  color: #25495d;
  font-size: 11px;
  font-weight: 850;
}

.lg-dash .info p {
  margin-top: 4px;
  color: #738b99;
  font-size: 10px;
  line-height: 1.5;
}

.lg-dash .services {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.lg-dash .service-card {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  padding: 17px;
  border-color: #b9dce2;
  transition: .2s ease;
}

.lg-dash .service-card:hover {
  border-color: #7fc7d1;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(19,77,93,.06);
}

.lg-dash .service-card-icon {
  display: grid;
  flex-shrink: 0;
  width: 49px;
  height: 49px;
  place-items: center;
  border: 1px solid #c1e3e8;
  border-radius: 15px;
  background: radial-gradient(circle at 30% 20%, #fff, #dff4f6);
  color: #078fa3;
  box-shadow: 0 5px 13px rgba(15,126,144,.12);
}

.lg-dash .service-card-icon svg {
  width: 26px;
  height: 26px;
  stroke-width: 2.15;
}

.lg-dash .service-card-content {
  flex: 1;
  min-width: 0;
}

.lg-dash .service-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.lg-dash .service-top h3 {
  color: #25465a;
  font-size: 12px;
  font-weight: 850;
  line-height: 1.4;
}

.lg-dash .service-top strong {
  color: #0796a8;
  font-size: 12px;
  font-weight: 900;
  white-space: nowrap;
}

.lg-dash .service-desc {
  margin-top: 6px;
  color: #8294a2;
  font-size: 10px;
  line-height: 1.6;
}

.lg-dash .est {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
  padding: 5px 9px;
  border-radius: 7px;
  background: #eef8f8;
  color: #178b9b;
  font-size: 9px;
  font-weight: 800;
}

/* TIPS */

.lg-dash .tips {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 12px;
}

.lg-dash .tip {
  padding: 15px;
  border-color: #bfdce6;
  transition: .2s ease;
}

.lg-dash .tip:hover {
  border-color: #8bc6d4;
  transform: translateY(-3px);
  box-shadow: 0 9px 22px rgba(19,77,93,.07);
}

.lg-dash .tip-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.lg-dash .tip-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 1px solid #c3e3e8;
  border-radius: 14px;
  background: linear-gradient(145deg,#fff,#e2f5f7);
  color: #078fa3;
  box-shadow: 0 4px 11px rgba(15,126,144,.12);
}

.lg-dash .tip-icon svg {
  width: 24px;
  height: 24px;
  stroke-width: 2.15;
}

.lg-dash .tip-number {
  color: #d4e3e8;
  font-size: 12px;
  font-weight: 900;
}

.lg-dash .tip h3 {
  margin-top: 13px;
  color: #29485c;
  font-size: 12px;
  font-weight: 850;
}

.lg-dash .tip p {
  margin-top: 6px;
  color: #8294a2;
  font-size: 10px;
  line-height: 1.6;
}

/* PICKUP AND HELP */

.lg-dash .pickup-grid {
  display: grid;
  gap: 13px;
  margin-top: 15px;
}

.lg-dash .steps {
  padding: 18px;
  border-color: #bddfe4;
}

.lg-dash .steps .label {
  margin-top: 0;
}

.lg-dash .step {
  display: flex;
  gap: 12px;
  padding: 13px 0;
}

.lg-dash .step + .step {
  border-top: 1px solid #edf2f4;
}

.lg-dash .step:last-child {
  padding-bottom: 0;
}

.lg-dash .step-no {
  display: grid;
  flex-shrink: 0;
  width: 29px;
  height: 29px;
  place-items: center;
  border-radius: 10px;
  background: #e4f6f7;
  color: #0b94a5;
  font-size: 11px;
  font-weight: 900;
}

.lg-dash .step h3 {
  color: #29485c;
  font-size: 11px;
  font-weight: 850;
  line-height: 1.5;
}

.lg-dash .step p {
  margin-top: 4px;
  color: #8294a2;
  font-size: 10px;
  line-height: 1.6;
}

.lg-dash .help {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  padding: 19px;
  border: 1px solid #b9dce2;
  border-radius: 19px;
  background: linear-gradient(135deg,#effafa,#e8f5fa);
}

.lg-dash .help-icon {
  display: grid;
  flex-shrink: 0;
  width: 45px;
  height: 45px;
  place-items: center;
  border: 1px solid #c5e4e8;
  border-radius: 15px;
  background: linear-gradient(145deg,#fff,#eaf8f9);
  color: #1097a8;
  box-shadow: 0 5px 13px rgba(19,77,93,.1);
}

.lg-dash .help h3 {
  margin-top: 6px;
  color: #24485d;
  font-size: 15px;
  font-weight: 900;
}

.lg-dash .help p {
  margin-top: 6px;
  color: #718998;
  font-size: 11px;
  line-height: 1.65;
}

/* BOTTOM NAVIGATION */

.lg-dash .tabbar {
  position: fixed;
  left: 50%;
  bottom: 0;
  z-index: 20;
  display: grid;
  grid-template-columns: repeat(5,1fr);
  width: 100%;
  max-width: 560px;
  padding: 11px 8px calc(11px + env(safe-area-inset-bottom));
  border: 1px solid #cbe4e8;
  border-bottom: 0;
  border-radius: 20px 20px 0 0;
  background: rgba(255,255,255,.97);
  box-shadow: 0 -7px 28px rgba(23,56,77,.09);
  transform: translateX(-50%);
  backdrop-filter: blur(16px);
}

.lg-dash .tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 2px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: #637f8e;
  font-size: 10px;
  font-weight: 750;
  transition: .2s ease;
}

.lg-dash .tab svg {
  width: 23px;
  height: 23px;
  stroke-width: 2.1;
  transition: transform .2s ease;
}

.lg-dash .tab.on {
  color: #078fa2;
  background: #e8f7f8;
}

.lg-dash .tab.on svg {
  stroke-width: 2.3;
}

.lg-dash .tab:hover {
  color: #078fa2;
  background: #f0f9fa;
}

.lg-dash .tab:hover svg {
  transform: translateY(-1px);
}
/* QR MODAL */

.lg-dash .overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(13,35,51,.56);
  backdrop-filter: blur(5px);
  animation: lg-fade .18s ease;
}

.lg-dash .modal {
  position: relative;
  width: 100%;
  max-width: 360px;
  padding: 27px 23px 23px;
  border: 1px solid rgba(255,255,255,.7);
  border-radius: 23px;
  background: #fff;
  text-align: center;
  box-shadow: 0 25px 70px rgba(13,35,51,.25);
  animation: lg-modal-in .22s ease;
}

.lg-dash .modal-close {
  position: absolute;
  top: 12px;
  right: 14px;
  width: 31px;
  height: 31px;
  border: 0;
  border-radius: 9px;
  background: #f0f5f6;
  color: #647d8b;
  font-size: 22px;
}

.lg-dash .modal-icon {
  display: grid;
  width: 43px;
  height: 43px;
  margin: 0 auto 15px;
  place-items: center;
  border-radius: 13px;
  background: #e6f7f8;
  color: #078fa2;
}

.lg-dash .qr {
  display: block;
  width: 185px;
  height: 185px;
  margin: 17px auto 0;
  padding: 10px;
  border: 1px solid #e4ecef;
  border-radius: 14px;
  background: #fff;
}

.lg-dash .modal-note {
  margin-top: 15px;
  color: #7c8f9d;
  font-size: 11px;
  line-height: 1.6;
}

.lg-dash .track-btn.wide {
  width: 100%;
  margin-top: 18px;
}

/* TOAST */

.lg-dash .toast {
  position: fixed;
  left: 50%;
  bottom: 95px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 9px;
  max-width: calc(100% - 30px);
  padding: 12px 17px;
  border: 1px solid rgba(255,255,255,.15);
  border-radius: 12px;
  background: #173c52;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  box-shadow: 0 9px 25px rgba(13,35,51,.2);
  transform: translateX(-50%);
  animation: lg-fade .2s ease;
}

.lg-dash .toast svg {
  flex-shrink: 0;
  color: #5ed2b0;
}

@keyframes lg-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes lg-modal-in {
  from { opacity: 0; transform: translateY(10px) scale(.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* TABLET */

@media (min-width: 640px) {
  .lg-dash .hero-inner,
  .lg-dash .content {
    padding-left: 32px;
    padding-right: 32px;
  }

  .lg-dash .hero {
    padding-top: 12px;
    padding-bottom: 14px;
  }

  .lg-dash .hero-body {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 14px;
  }

  .lg-dash .quick {
    width: min(430px,55%);
    flex-shrink: 0;
  }

  .lg-dash .services {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }

  .lg-dash .pickup-grid {
    grid-template-columns: 1.3fr 1fr;
    align-items: stretch;
  }

  .lg-dash .tips {
    grid-template-columns: repeat(4,minmax(0,1fr));
  }
}

/* DESKTOP */

@media (min-width: 960px) {
  .lg-dash .hero {
    padding: 8px 0 10px;
  }

  .lg-dash .hero-inner,
  .lg-dash .content {
    padding-left: 48px;
    padding-right: 48px;
  }

  .lg-dash .hero-body {
    grid-template-columns: 1fr 520px;
    gap: 18px;
    margin-top: 8px;
  }

  .lg-dash .greeting h1 {
    font-size: 18px;
  }

  .lg-dash .quick {
    width: 400px;
  }

  .lg-dash .content {
    padding-bottom: 75px;
  }

  .lg-dash .top-grid {
    grid-template-columns: minmax(0,1.2fr) minmax(340px,.85fr);
    align-items: start;
    gap: 28px;
  }

  .lg-dash .col {
    gap: 23px;
  }

  .lg-dash .orders-block {
    margin-top: 0;
  }

  .lg-dash .services {
    grid-template-columns: repeat(3,minmax(0,1fr));
  }

  .lg-dash .service-card {
    min-height: 145px;
  }

  .lg-dash .pickup-grid {
    grid-template-columns: 1.4fr 1fr;
  }

  .lg-dash .tabbar {
    position: absolute;
    top: 4px;
    right: calc(max(0px, (100vw - 1280px) / 2) + 155px);
    left: auto;
    bottom: auto;
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    width: auto;
    max-width: none;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    transform: none;
    backdrop-filter: none;
  }

  .lg-dash .tab {
    min-width: 64px;
    padding: 6px 9px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,.2);
    color: rgba(255,255,255,.96);
    font-size: 10px;
  }

  .lg-dash .tab svg {
    width: 21px;
    height: 21px;
  }

  .lg-dash .tab.on,
  .lg-dash .tab:hover {
    background: rgba(255,255,255,.17);
    color: #fff;
  }

}

/* LARGE DESKTOP */

@media (min-width: 1200px) {
  .lg-dash .hero-inner,
  .lg-dash .content {
    padding-left: 55px;
    padding-right: 55px;
  }

  .lg-dash .top-grid {
    gap: 32px;
  }

  .lg-dash .progress {
    padding: 24px;
  }

  .lg-dash .promo {
    min-height: 225px;
  }

  .lg-dash .promo-text {
    padding: 23px;
  }

  .lg-dash .promo-text h2 {
    font-size: 17px;
  }

  .lg-dash .promo-big {
    font-size: 29px;
  }
}

/* SMALL PHONES */

@media (max-width: 380px) {
  .lg-dash .hero-inner,
  .lg-dash .content {
    padding-left: 14px;
    padding-right: 14px;
  }

  .lg-dash .quick-icon {
    width: 40px;
    height: 40px;
  }

  .lg-dash .quick-label {
    font-size: 9px;
  }

  .lg-dash .progress {
    padding: 15px 12px;
  }

  .lg-dash .current-status {
    align-items: flex-start;
    flex-direction: column;
  }

  .lg-dash .current-status .track-btn {
    width: 100%;
  }

  .lg-dash .promo {
    min-height: 190px;
  }

  .lg-dash .promo-text {
    padding: 14px 9px 14px 13px;
  }

  .lg-dash .promo-text h2 {
    font-size: 12px;
  }

  .lg-dash .promo-text p {
    font-size: 10px;
  }

  .lg-dash .promo-big {
    font-size: 18px;
  }

  .lg-dash .tips {
    gap: 8px;
  }

  .lg-dash .tip {
    padding: 12px;
  }
}

/* SIDEBAR DASHBOARD LAYOUT */

.lg-dash {
  min-height: 100vh;
  padding: 16px;
}

.dashboard-shell {
  display: block;
  width: 100%;
  max-width: 1600px;
  min-height: calc(100vh - 32px);
  margin: 0 auto;
  border: 1px solid var(--border);
  border-radius: 28px;
  background: transparent;
  box-shadow: 0 18px 48px rgba(10, 108, 128, .12);
}

.sidebar {
  position: fixed;
  top: 16px;
  left: max(16px, calc(50vw - 800px));
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: 228px;
  height: calc(100vh - 32px);
  min-height: 0;
  overflow-y: auto;
  padding: 24px 15px 18px;
  border-radius: 27px 0 0 27px;
  background: linear-gradient(160deg, #087f91 0%, #16a6b9 100%);
  color: #fff;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 6px 22px;
  border-bottom: 1px solid rgba(255, 255, 255, .2);
}

.sidebar-brand .brand-logo {
  flex: 0 0 auto;
}

.sidebar .brand-name {
  color: #fff;
}

.sidebar .brand-tag {
  color: rgba(255, 255, 255, .8);
}

.side-nav {
  display: grid;
  gap: 7px;
  margin-top: 21px;
}

.side-link {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: rgba(255, 255, 255, .8);
  font-size: 13px;
  font-weight: 750;
  text-align: left;
  transition: .2s ease;
}

.side-link svg {
  width: 19px;
  height: 19px;
  flex: 0 0 auto;
  stroke-width: 2;
}

.side-link:hover,
.side-link.on {
  border-color: rgba(255, 255, 255, .18);
  background: rgba(255, 255, 255, .16);
  color: #fff;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, .2);
}

.logout-link:hover {
  background: rgba(255, 255, 255, .12);
}

.dashboard-main {
  min-width: 0;
  min-height: calc(100vh - 32px);
  margin-left: 228px;
  border-radius: 0 27px 27px 0;
  background: transparent;
}

.main-topbar {
  position: sticky;
  top: 16px;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 76px;
  padding: 12px 27px;
  border-bottom: 1px solid #e5f0f2;
  border-radius: 0 27px 0 0;
  background: rgba(255, 255, 255, .97);
  box-shadow: 0 5px 16px rgba(18, 68, 84, .04);
  backdrop-filter: blur(12px);
}

.mobile-brand {
  display: none;
}

.toolbar-quick {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.toolbar-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid #c6e3e7;
  border-radius: 11px;
  background: #fff;
  color: #345166;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
  transition: .2s ease;
}

.toolbar-action svg {
  width: 17px;
  height: 17px;
  color: #128fa1;
}

.toolbar-action:hover {
  border-color: #83cbd4;
  background: #f3fbfc;
  transform: translateY(-1px);
}

.toolbar-action.primary {
  border-color: #078fa3;
  background: linear-gradient(135deg, #19adbd, #07869c);
  color: #fff;
  box-shadow: 0 5px 13px rgba(9, 148, 165, .16);
}

.toolbar-action.primary svg {
  color: #fff;
}

.main-topbar .round-btn {
  border-color: #c6e3e7;
  background: #eff9fa;
  color: #087f91;
}

.main-topbar .round-btn:hover {
  background: #ddf2f4;
}

.main-topbar .round-btn.avatar {
  border-color: #c6e3e7;
  background: linear-gradient(145deg, #fff, #e4f6f7);
  color: #087f91;
}

.dashboard-main .content {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 24px 27px 78px;
}

.dashboard-main .welcome-line {
  align-items: flex-start;
  margin: 0 0 20px;
}

.dashboard-main .welcome-line h2 {
  font-size: 25px;
}

.dashboard-main .welcome-line .dashboard-greeting {
  margin-top: 5px;
  color: #38586a;
  font-size: 12px;
  font-weight: 750;
}

.dashboard-main .welcome-line .dashboard-location {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  color: #718998;
  font-size: 11px;
}

.dashboard-location svg {
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
  color: #128fa1;
}

.dashboard-main .welcome-line .dashboard-caption {
  margin-top: 4px;
  color: #8295a1;
  font-size: 10px;
}

.dashboard-main .dashboard-card-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
}

.dashboard-card-row > section {
  min-width: 0;
}

.dashboard-card-row .promo {
  grid-template-columns: 36% 64%;
  min-height: 205px;
  height: 250px;
}

.dashboard-card-row .promo-text {
  padding: 14px 8px 12px;
  overflow: hidden;
}

.dashboard-card-row .promo-label {
  gap: 4px;
  font-size: 7.5px;
}

.dashboard-card-row .promo-text h2 {
  margin-top: 7px;
  font-size: 11.5px;
  line-height: 1.2;
}

.dashboard-card-row .promo-text p {
  margin-top: 5px;
  font-size: 8.5px;
  line-height: 1.35;
}

.dashboard-card-row .promo-big {
  margin-top: 7px;
  font-size: clamp(16px, 1.4vw, 20px);
}

.dashboard-card-row .promo-dates {
  margin-top: 3px;
  font-size: 8px;
  line-height: 1.25;
}

.dashboard-card-row .promo-btn {
  gap: 5px;
  min-height: 32px;
  margin-top: 8px;
  padding: 0 9px;
  font-size: 10px;
}

.dashboard-card-row .promo-btn svg {
  width: 16px;
  height: 16px;
}

.dashboard-card-row .promo-photo img {
  object-fit: contain;
  object-position: center;
}

.dashboard-card-row .progress {
  height: auto;
  padding: 17px;
}

.dashboard-card-row .progress-top {
  margin-top: 13px;
}

.dashboard-card-row .progress-divider {
  margin: 13px 0 10px;
}

.dashboard-card-row .progress-bar {
  margin-top: 7px;
}

.dashboard-card-row .stage-details {
  margin-top: 11px;
  padding-top: 9px;
  border-top: 1px solid #e6f0f2;
}

.dashboard-card-row .stage-details summary {
  color: #078fa3;
  cursor: pointer;
  font-size: 10px;
  font-weight: 800;
}

.dashboard-card-row .stage-details[open] .stages {
  gap: 10px 4px;
  margin-top: 12px;
}

.dashboard-card-row .stage-details .current-status {
  margin-top: 14px;
}

.progress-action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding-top: 11px;
  border-top: 1px solid #e6f0f2;
  color: #718998;
  font-size: 10px;
  font-weight: 750;
}

.progress-action-row .track-btn {
  min-height: 34px;
  padding: 0 11px;
  font-size: 9px;
}

.order-summary {
  display: flex;
  flex-direction: column;
  min-height: 225px;
  padding: 19px;
}

.summary-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.summary-icon {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid #b9e1e6;
  border-radius: 12px;
  background: linear-gradient(145deg, #effcfd, #d8f1f3);
  color: #1199aa;
  box-shadow: 0 4px 11px rgba(15, 126, 144, .12);
}

.summary-icon svg {
  width: 19px;
  height: 19px;
}

.summary-label {
  margin-top: 14px;
  color: #718998;
  font-size: 11px;
  font-weight: 750;
}

.summary-count {
  margin-top: 2px;
  color: #15334b;
  font-size: 34px;
  font-weight: 900;
  line-height: 1.1;
}

.summary-details {
  display: grid;
  gap: 10px;
  margin-top: 13px;
}

.summary-details > div {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #718998;
  font-size: 10px;
}

.summary-details strong {
  color: #29485c;
  font-size: 11px;
}

.summary-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  border-radius: 50%;
}

.summary-dot.ready {
  background: #15966a;
}

.summary-dot.active {
  background: #3292dc;
}

.summary-dot.pending {
  background: #e5a331;
}

.summary-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  margin-top: auto;
  padding: 11px 0 0;
  border: 0;
  background: transparent;
  color: #078fa3;
  font-size: 10px;
  font-weight: 850;
  text-align: left;
}

.summary-link svg {
  width: 15px;
  height: 15px;
}

.summary-link:hover {
  color: #075f70;
}

.dashboard-main .orders-block {
  margin-top: 24px;
  padding: 18px;
  border: 1px solid #bfdfe4;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 6px 20px rgba(10, 108, 128, .075), 0 0 0 1px rgba(22, 166, 185, .05);
}

.orders-table-head {
  display: none;
}

@media (min-width: 640px) and (max-width: 959px) {
  .lg-dash {
    padding: 12px;
  }

  .dashboard-shell {
    display: block;
    min-height: calc(100vh - 24px);
    border-radius: 22px;
  }

  .sidebar {
    display: none;
  }

  .dashboard-main {
    margin-left: 0;
    border-radius: 21px;
  }

  .main-topbar {
    top: 12px;
    padding: 12px 22px;
    border-radius: 21px 21px 0 0;
  }

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #15334b;
    font-size: 15px;
    font-weight: 900;
    white-space: nowrap;
  }

  .mobile-brand .brand-logo {
    width: 34px;
    height: 34px;
    border: 1px solid #c6e3e7;
    border-radius: 11px;
  }

  .toolbar-quick {
    margin-left: auto;
  }

  .dashboard-main .content {
    padding: 22px 22px 92px;
  }

  .dashboard-main .dashboard-card-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-card-row .order-summary {
    grid-column: 1 / -1;
    min-height: 0;
  }

  .summary-details {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 960px) {
  .lg-dash {
    padding: 16px;
  }

  .dashboard-main .tabbar {
    display: none;
  }

  .dashboard-main .orders {
    gap: 0;
    overflow: hidden;
    border: 1px solid #c6e3e7;
    border-radius: 15px;
    background: #fff;
  }

  .orders-table-head,
  .dashboard-main .order {
    display: grid;
    grid-template-columns: minmax(130px, 1.2fr) minmax(180px, 1.7fr) minmax(170px, 1.3fr) minmax(75px, .6fr);
    align-items: center;
    column-gap: 14px;
  }

  .orders-table-head {
    padding: 11px 16px;
    border-bottom: 1px solid #dcecef;
    background: #f3fbfc;
    color: #718998;
    font-size: 9px;
    font-weight: 850;
    letter-spacing: .8px;
    text-transform: uppercase;
  }

  .dashboard-main .order {
    padding: 14px 16px;
    border: 0;
    border-bottom: 1px solid #e8f1f3;
    border-radius: 0;
    box-shadow: none;
  }

  .dashboard-main .order:last-child {
    border-bottom: 0;
  }

  .dashboard-main .order:hover {
    background: #f8fcfc;
    box-shadow: none;
    transform: none;
  }

  .dashboard-main .order-top {
    display: contents;
  }

  .dashboard-main .order-id {
    grid-column: 1;
    grid-row: 1;
  }

  .dashboard-main .order-meta {
    grid-column: 2;
    grid-row: 1;
    margin-top: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dashboard-main .order-bottom {
    grid-column: 3;
    grid-row: 1;
    margin-top: 0;
  }

  .dashboard-main .order-price {
    grid-column: 4;
    grid-row: 1;
    text-align: right;
  }

  .dashboard-main .ready-note {
    grid-column: 2 / -1;
    grid-row: 2;
    margin-top: 8px;
  }
}

@media (max-width: 639px) {
  .lg-dash {
    padding: 0;
  }

  .dashboard-shell {
    display: block;
    min-height: 100vh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .sidebar {
    display: none;
  }

  .dashboard-main {
    min-height: 100vh;
    margin-left: 0;
    border-radius: 0;
  }

  .main-topbar {
    position: sticky;
    top: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "brand actions"
      "quick quick";
    gap: 11px;
    padding: 11px 14px;
    border-radius: 0;
  }

  .mobile-brand {
    display: flex;
    grid-area: brand;
    align-items: center;
    gap: 8px;
    color: #15334b;
    font-size: 14px;
    font-weight: 900;
    white-space: nowrap;
  }

  .mobile-brand .brand-logo {
    width: 32px;
    height: 32px;
    border: 1px solid #c6e3e7;
    border-radius: 10px;
  }

  .mobile-brand .brand-name {
    color: #15334b;
    font-size: 14px;
  }

  .mobile-brand .brand-tag {
    display: none;
  }

  .main-topbar .top-actions {
    grid-area: actions;
    gap: 6px;
  }

  .main-topbar .round-btn {
    width: 36px;
    height: 36px;
  }

  .toolbar-quick {
    grid-area: quick;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    width: 100%;
  }

  .toolbar-action {
    min-width: 0;
    min-height: 35px;
    gap: 5px;
    padding: 0 6px;
    font-size: 9px;
  }

  .toolbar-action svg {
    width: 15px;
    height: 15px;
    flex: 0 0 auto;
  }

  .dashboard-main .content {
    padding: 18px 14px 112px;
  }

  .dashboard-main .welcome-line {
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 17px;
  }

  .dashboard-main .welcome-line h2 {
    font-size: 22px;
  }

  .dashboard-main .today-chip {
    padding: 7px 9px;
    font-size: 9px;
  }

  .dashboard-main .dashboard-card-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .dashboard-card-row .promo {
    min-height: 205px;
    height: auto;
  }

  .dashboard-card-row .progress,
  .dashboard-card-row .order-summary {
    min-height: 0;
    height: auto;
  }

  .dashboard-main .orders-block {
    margin-top: 20px;
    padding: 14px;
  }

  .orders-table-head {
    display: none;
  }

  .dashboard-main .orders {
    gap: 10px;
    overflow: visible;
    border: 0;
    background: transparent;
  }

  .dashboard-main .order {
    display: block;
    padding: 14px;
    border: 1px solid #c2e1e5;
    border-radius: 15px;
    background: #fff;
    box-shadow: 0 4px 14px rgba(10, 108, 128, .07);
  }

  .dashboard-main .order-top {
    display: flex;
  }

  .dashboard-main .order-meta {
    margin-top: 8px;
    white-space: normal;
  }

  .dashboard-main .order-bottom {
    margin-top: 12px;
  }

  .dashboard-main .ready-note {
    margin-top: 11px;
  }
}

/* REDUCED MOTION */

@media (prefers-reduced-motion: reduce) {
  .lg-dash *,
  .lg-dash *::before,
  .lg-dash *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;
