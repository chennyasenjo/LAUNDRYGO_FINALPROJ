import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getCurrentCustomer } from "../../services/authService.js";
import "../../styles/portal.css";

function buildUserState(account) {
  const name = account?.name || "Customer";
  const words = name.trim().split(/\s+/);
  return {
    id: String(account?.id || "LG-MEMBER"),
    name,
    firstName: words[0] || "Customer",
    initials: (
      (words[0]?.[0] || "C") +
      (words.length > 1 ? words[words.length - 1][0] : "")
    ).toUpperCase(),
    address: account?.address || "Cebu City, Cebu",
  };
}

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [slide, setSlide] = useState(0);
  const tab = "home";
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null);
  const [toast, setToast] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const touchX = useRef(null);

  useEffect(() => {
    let active = true;

    Promise.resolve()
      .then(() => getCurrentCustomer())
      .then((account) => {
        if (!active) return;
        setUser(buildUserState(account));
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        // Safe fallback when backend fetch fails so dashboard never shows a fetch error
        setUser(buildUserState({ id: "LG-MEMBER", name: "Customer", address: "Cebu City, Cebu" }));
        setAuthLoading(false);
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

  const NAV_ITEMS = [
    { key: "home",     label: "Dashboard",     path: "/dashboard",  Icon: HomeIcon },
    { key: "orders",   label: "My Orders",     path: "/orders",     Icon: OrdersIcon },
    { key: "services", label: "Services",      path: "/services",   Icon: ServicesIcon },
    { key: "alerts",   label: "Notifications", path: "/alerts",     Icon: BellIcon },
    { key: "profile",  label: "My Profile",    path: "/profile",    Icon: ProfileIcon },
  ];

  return (
    <div className="lg-dash">
      {/* ── DESKTOP SIDEBAR ── */}
      <aside className="lg-sidebar" aria-label="Customer navigation">
        {/* Brand */}
        <div className="lg-sb-brand">
          <div className="lg-sb-logo-tile">
            <LogoIcon />
          </div>
          <div>
            <div className="lg-sb-name">LaundryGo</div>
            <div className="lg-sb-sub">Customer Portal</div>
          </div>
        </div>

        {/* User chip */}
        {user && (
          <div className="lg-sb-user">
            <div className="lg-sb-avatar">{user.initials}</div>
            <div className="lg-sb-user-info">
              <strong>{user.firstName}</strong>
              <small>Customer</small>
            </div>
          </div>
        )}

        {/* Nav */}
        <div className="lg-sb-nav-label">MENU</div>
        <nav aria-label="Main navigation">
          {NAV_ITEMS.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              className={"lg-sb-item" + (tab === key ? " active" : "")}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => goTab(key)}
            >
              <span className="lg-sb-icon">
                <Icon />
              </span>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* ── MAIN AREA (hero + content) ── */}
      <div className="lg-main-area">
        {/* HERO */}
        <header className="hero">
          <span className="bubble b1" />
          <span className="bubble b2" />
          <span className="bubble b3" />

          <div className="hero-inner">
            <div className="topbar">
              <div className="brand">
                <div className="brand-logo">
                  <LogoIcon />
                </div>

                <div>
                  <div className="brand-name">LaundryGo</div>
                  <div className="brand-tag">
                    Fresh Clothes. Easy Tracking.
                  </div>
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
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="hero-body">
              <div className="greeting">
                <p className="hello">{greeting()},</p>
                <h1>{user.firstName}! <span>👋</span></h1>

                <p className="where">
                  <PinIcon />
                  <span>{user.address}</span>
                </p>

                <div className="hero-caption">
                  Your laundry day, made easier.
                </div>
              </div>

              <nav className="quick" aria-label="Quick actions">
                {QUICK.map(({ key, label, path, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    className="quick-item"
                    onClick={() => open(path, label)}
                  >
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

        {/* MAIN CONTENT */}
        <main className="content">
          <div className="welcome-line">
            <div>
              <span className="section-kicker">CUSTOMER OVERVIEW</span>
              <h2>Your Dashboard</h2>
              <p>Here&apos;s what&apos;s happening with your laundry today.</p>
            </div>

            <div className="today-chip">
              <span className="online-dot" />
              LaundryGo
            </div>
          </div>

          <div className="top-grid">
            <div className="col">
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
                        src="/images/promo.jpg"
                        alt="LaundryGo promotion"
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

                <div className="current">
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
            </div>

            {/* MY ORDERS */}
            <section className="block orders-block">
              <div className="block-head">
                <div>
                  <span className="section-kicker">YOUR LAUNDRY</span>
                  <h2>
                    My Orders <span className="count">{TOTAL_ORDERS}</span>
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
          </div>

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
                  <div className="service-card-icon">{s.emoji}</div>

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
                    <span className="tip-icon">{t.emoji}</span>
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
                <span className="section-kicker">WE&apos;RE HERE TO HELP</span>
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
      </div>{/* end lg-main-area */}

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