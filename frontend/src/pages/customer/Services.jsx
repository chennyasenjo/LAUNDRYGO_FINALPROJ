import { useNavigate, useLocation } from "react-router-dom";

/* =====================================================================
   Services.jsx  –  LaundryGo "Our Services" screen
   JSX is on top, CSS is at the bottom (injected via <style>).
   Responsive: phone (<640px), desktop (1024px+)

   Route:  <Route path="/services" element={<Services />} />

   Photos: set `image` on each service to a URL or an imported file,
   e.g. image: "/images/wash-fold.jpg". Without one, a colored
   placeholder with the emoji is shown.
   ===================================================================== */

const services = [
  {
    id: "wash-dry-fold",
    emoji: "✨",
    name: "Wash, Dry & Fold",
    price: 30,
    desc: "Everyday clothes washed, dried, and neatly folded.",
    eta: "Est. 24 hours",
    image: "/images/service-wash-fold.jpg",
    tint: "linear-gradient(135deg, #f9c5d1, #8fb8e8)",
  },
  {
    id: "wash-dry-press",
    emoji: "👔",
    name: "Wash, Dry & Press",
    price: 50,
    desc: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
    eta: "Est. 24–48 hours",
    image: "/images/service-wash-press.jpg",
    tint: "linear-gradient(135deg, #a9b8d6, #5f7fb0)",
  },
  {
    id: "heavy-laundry",
    emoji: "🛏️",
    name: "Heavy Laundry",
    price: 40,
    desc: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
    eta: "Est. 24–48 hours",
    image: "/images/service-heavy-laundry.jpg",
    tint: "linear-gradient(135deg, #9aa5ae, #4b5963)",
  },
  {
    id: "comforter-curtains",
    emoji: "",
    name: "Comforter & Curtains",
    price: 70,
    desc: "Special care for bulky bedding and curtains.",
    eta: "",
    image: "/images/service-comforters-curtains.jpg",
    tint: "linear-gradient(135deg, #8cc7d9, #3f8fb0)",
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
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (type) {
    case "home":
      return (
        <svg {...p}>
          <path d="M3 11l9-8 9 8" />
          <path d="M5 10v10h14V10" />
          <path d="M10 20v-6h4v6" />
        </svg>
      );
    case "orders":
      return (
        <svg {...p}>
          <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
          <path d="M8 12h8M8 16h8M8 8h4" />
        </svg>
      );
    case "services":
      return active ? (
        <svg {...p} stroke="none">
          <circle cx="12" cy="12" r="10" fill="currentColor" />
          <path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l3 3 5-6" />
        </svg>
      );
    case "alerts":
      return (
        <svg {...p}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      );
    case "profile":
      return (
        <svg {...p}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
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

export default function Services() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <>
      <style>{css}</style>

      <div className="sv-app">
        {/* Navigation: bottom bar on phone, left sidebar on desktop */}
        <nav className="sv-nav" aria-label="Main navigation">
          <div className="sv-nav-brand">
            <div className="sv-logo"><Logo /></div>
            <span>LaundryGo</span>
          </div>
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                type="button"
                key={item.label}
                className={`sv-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.path)}
              >
                <NavIcon type={item.icon} active={active} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sv-main">
          {/* Header */}
          <header className="sv-header">
            <div className="sv-header-inner">
              <div className="sv-header-top">
                <div className="sv-brand">
                  <div className="sv-logo"><Logo /></div>
                  <span className="sv-brand-name">LaundryGo</span>
                </div>
                <div className="sv-header-actions">
                  <button type="button" className="sv-bell" aria-label="Notifications" onClick={() => navigate("/alerts")}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9z" />
                      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                    </svg>
                  </button>
                  <button type="button" className="sv-avatar" aria-label="Profile" onClick={() => navigate("/profile")}>MS</button>
                </div>
              </div>
              <h1 className="sv-title">Our Services</h1>
              <p className="sv-sub">Browse our laundry services &amp; pricing</p>
            </div>
          </header>

          <main className="sv-content">
            {/* Info banner */}
            <section className="sv-info" role="note">
              <span className="sv-info-icon" aria-hidden="true">i</span>
              <div>
                <p className="sv-info-title">Browse only — no booking here</p>
                <p className="sv-info-text">
                  This page shows our services and prices. To place an order, use the <strong>Book Now</strong> button on the home screen.
                </p>
              </div>
            </section>

            <h2 className="sv-section">Services &amp; Pricing</h2>

            <div className="sv-grid">
              {services.map((s) => (
                <article className="sv-card" key={s.id}>
                  <div
                    className="sv-photo"
                    style={{ background: s.tint }}
                    role="img"
                    aria-label={s.name}
                  >
                    {s.image && (
                      <img
                        className="sv-photo-image"
                        src={s.image}
                        alt=""
                        onError={(event) => { event.currentTarget.hidden = true; }}
                      />
                    )}
                    <span className="sv-photo-emoji">{s.emoji || "🧺"}</span>
                  </div>

                  <div className="sv-body">
                    <div className="sv-body-top">
                      <h3 className="sv-name">
                        {s.emoji && <span aria-hidden="true">{s.emoji} </span>}
                        {s.name}
                      </h3>
                      <p className="sv-price">
                        ₱{s.price}<span>/kg</span>
                      </p>
                    </div>
                    <p
                      className="sv-desc"
                      style={{
                        display: "block",
                        visibility: "visible",
                        opacity: 1,
                        color: "#334155",
                      }}
                    >
                      {s.desc}
                    </p>
                    {s.eta && <p className="sv-eta">⏱ {s.eta}</p>}
                  </div>
                </article>
              ))}
            </div>

            <div className="sv-cta-wrap">
              {/* Point this at your booking route */}
              <button type="button" className="sv-cta" onClick={() => navigate("/book")}>
                BOOK LAUNDRY NOW
              </button>
            </div>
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
button:focus-visible { outline: 2px solid #1c7d90; outline-offset: 2px; }

/* ================= PHONE (default, < 640px) ================= */
.sv-app { position: relative; min-height: 100vh; width: 100%; padding-bottom: 92px; }
.sv-main { width: 100%; }

/* Header */
.sv-header {
  background: linear-gradient(160deg, #3bb9cc 0%, #2a9fb5 100%);
  color: #fff;
  padding: 22px 20px 20px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.25);
}
.sv-header-inner { max-width: 1100px; margin: 0 auto; }
.sv-header-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.sv-brand { display: flex; align-items: center; gap: 8px; }
.sv-brand-name { font-size: 14px; font-weight: 700; }
.sv-header-actions { display: flex; align-items: center; gap: 10px; }

.sv-logo {
  width: 30px; height: 30px; background: #fff;
  border-radius: 9px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.sv-logo svg { width: 19px; height: 19px; }

.sv-bell {
  width: 34px; height: 34px; border-radius: 50%; border: none;
  background: rgba(255, 255, 255, 0.22);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background 0.2s ease;
}
.sv-bell:hover { background: rgba(255, 255, 255, 0.32); }

.sv-avatar {
  width: 34px; height: 34px; border-radius: 50%; border: none;
  background: #fff; color: #1c7d90;
  font-size: 12px; font-weight: 800; cursor: pointer;
}

.sv-title { font-size: 22px; font-weight: 800; margin-bottom: 2px; }
.sv-sub { font-size: 12px; opacity: 0.92; }

/* Content */
.sv-content { max-width: 1100px; margin: 0 auto; padding: 18px 16px 0; }

/* Info banner */
.sv-info {
  display: flex; align-items: flex-start; gap: 14px;
  background: #dff4f8;
  border: 1px solid #c4e8ef;
  border-radius: 18px;
  padding: 16px;
  margin-bottom: 20px;
}
.sv-info-icon {
  width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
  background: linear-gradient(160deg, #6d86a8, #44597a);
  color: #fff; font-size: 17px; font-weight: 800; font-family: Georgia, serif;
  display: flex; align-items: center; justify-content: center;
  margin-top: 2px;
}
.sv-info-title { font-size: 14px; font-weight: 800; color: #1c8ea4; margin-bottom: 4px; }
.sv-info-text { font-size: 12.5px; line-height: 1.5; color: #4b6270; }
.sv-info-text strong { color: #1c2b36; }

.sv-section {
  font-size: 11px; font-weight: 700; letter-spacing: 0.8px;
  text-transform: uppercase; color: #6f7d89;
  margin-bottom: 12px; padding-left: 4px;
}

/* Service cards */
.sv-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }

.sv-card {
  display: flex;
  align-items: stretch;
  background: #fff;
  border: 1px solid #d5eef1;
  border-radius: 18px;
  overflow: hidden;
  min-height: 120px;
  box-shadow: 0 4px 16px rgba(20, 50, 70, 0.09);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.sv-photo {
  position: relative;
  width: 34%; max-width: 140px; flex-shrink: 0;
  overflow: hidden;
  display: flex; align-items: center; justify-content: center;
}
.sv-photo-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sv-photo-emoji { font-size: 32px; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25)); }

.sv-body {
  flex: 1 1 auto;
  min-width: 0;
  padding: 14px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sv-body-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.sv-name { font-size: 15px; font-weight: 800; line-height: 1.25; color: #0f2a33; }
.sv-price {
  font-size: 18px; font-weight: 800; color: #1c8ea4;
  white-space: nowrap; line-height: 1.1; flex-shrink: 0;
}
.sv-price span { font-size: 11px; font-weight: 600; color: #6f7d89; margin-left: 1px; }

article.sv-card .sv-body p.sv-desc {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  font-size: 12.5px !important;
  line-height: 1.45 !important;
  color: #334155 !important;
  overflow-wrap: break-word !important;
  word-break: break-word !important;
  max-height: none !important;
}

.sv-eta { font-size: 11px; font-weight: 600; color: #0e7c87; margin-top: auto; }

/* CTA */
.sv-cta-wrap { padding: 18px 0 8px; display: flex; justify-content: center; }
.sv-cta {
  width: 100%; max-width: 360px; height: 46px;
  border: none; border-radius: 12px;
  background: linear-gradient(160deg, #3bb9cc, #2a9fb5);
  color: #fff; font-size: 13px; font-weight: 800; letter-spacing: 0.8px;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(42, 159, 181, 0.35);
  transition: transform 0.1s ease, box-shadow 0.2s ease;
}
.sv-cta:hover { box-shadow: 0 8px 20px rgba(42, 159, 181, 0.45); }
.sv-cta:active { transform: scale(0.98); }

/* Navigation (bottom bar) */
.sv-nav {
  position: fixed; left: 0; right: 0; bottom: 0;
  height: 68px; background: #fff;
  display: flex; justify-content: space-around; align-items: center;
  border-top: 1px solid #eef1f4;
  box-shadow: 0 -4px 14px rgba(20, 50, 70, 0.06);
  z-index: 20;
}
.sv-nav-brand { display: none; }
.sv-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  background: none; border: none; color: #6f7d89;
  font-size: 10px; font-weight: 600;
  cursor: pointer; min-width: 56px; padding: 6px 4px; border-radius: 10px;
}
.sv-nav-item.active { color: #1c8ea4; font-weight: 700; }

/* ================= DESKTOP (1024px+) ================= */
@media (min-width: 1024px) {
  .sv-app { display: grid; grid-template-columns: 240px 1fr; padding-bottom: 0; }

  .sv-nav {
    position: sticky; top: 0; left: auto; bottom: auto;
    transform: none; width: auto; height: 100vh;
    flex-direction: column; justify-content: flex-start; align-items: stretch;
    gap: 6px; padding: 24px 16px;
    border: none; border-right: 1px solid #e6ebef; border-radius: 0; box-shadow: none;
  }
  .sv-nav-brand {
    display: flex; align-items: center; gap: 10px;
    font-size: 18px; font-weight: 800; color: #1c8ea4;
    padding: 4px 12px 24px;
  }
  .sv-nav-brand .sv-logo { border: 1px solid #d7e9ee; }
  .sv-nav-item {
    flex-direction: row; justify-content: flex-start; gap: 14px;
    font-size: 14px; padding: 12px 14px; min-width: 0; border-radius: 12px;
    transition: background 0.2s ease;
  }
  .sv-nav-item:hover { background: #f0f6f8; }
  .sv-nav-item.active { background: #e3f4f7; }

  /* Brand lives in the sidebar on desktop */
  .sv-brand { visibility: hidden; }

  .sv-header { padding: 32px 48px 30px; border-radius: 0 0 40px 40px; }
  .sv-title { font-size: 32px; }

  .sv-content { padding: 32px 48px 48px; }
  .sv-grid { gap: 22px; }
  .sv-card:hover { box-shadow: 0 10px 26px rgba(20, 50, 70, 0.14); transform: translateY(-2px); }
  .sv-cta { height: 50px; font-size: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;