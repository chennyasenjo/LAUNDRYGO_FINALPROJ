import { useState } from "react";

/* ===================== JSX ===================== */

/* Small inline icon set (24x24, stroke based) */
const ICONS = {
  clipboard: (
    <>
      <rect x="6" y="4" width="12" height="17" rx="2.5" />
      <path d="M9.5 4h5v3h-5zM9.5 12h5M9.5 16h3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  bag: (
    <>
      <rect x="3" y="8" width="18" height="12" rx="2.5" />
      <path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M3 13.5h18" />
    </>
  ),
  peso: (
    <>
      <circle cx="12" cy="12" r="9" />
      <text x="12" y="16.3" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" stroke="none">₱</text>
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14c2.5 0 4.5 1.8 4.5 4.5" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z" />
      <path d="M10 21h4" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  services: (
    <>
      <path d="M20.5 12a8.5 8.5 0 1 1-3.2-6.6" />
      <path d="M8.5 12l2.6 2.6L19.5 6.5" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.3" />
      <circle cx="12" cy="12" r="1.3" />
      <circle cx="19" cy="12" r="1.3" />
    </>
  ),
};

function Icon({ name, size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

const HERO_STATS = [
  { icon: "clipboard", tone: "teal", value: "8", label: "Orders Today" },
  { icon: "peso", tone: "green", value: "₱2.3k", label: "Sales Today" },
  { icon: "users", tone: "purple", value: "15", label: "Customers" },
];

const OVERVIEW = [
  { icon: "clipboard", tone: "teal", value: "8", title: "Today's Orders", note: "0 pending approval", noteTone: "green" },
  { icon: "clock", tone: "orange", value: "0", title: "Pending Orders", note: "All clear", noteTone: "green" },
  { icon: "bag", tone: "purple", value: "6", title: "Ready for Pickup", note: "Awaiting customer", noteTone: "purple" },
  { icon: "peso", tone: "green", value: "₱2,340", title: "Today's Sales", note: "15 total customers", noteTone: "green" },
];

const STAGES = [
  { label: "Received", value: 0 },
  { label: "Washing", value: 1 },
  { label: "Drying", value: 1 },
  { label: "Folding", value: 0 },
  { label: "Ready for Pickup", value: 6, highlight: true },
];

const SALES_TOTALS = [
  { label: "Today", value: "₱8,450" },
  { label: "This Week", value: "₱52,300" },
  { label: "This Month", value: "₱185,600" },
];

const CHARTS = {
  Daily: { labels: ["M", "T", "W", "T", "F", "S", "S"], values: [40, 55, 35, 62, 48, 78, 58] },
  Weekly: { labels: ["W1", "W2", "W3", "W4"], values: [60, 82, 70, 90] },
  Monthly: { labels: ["J", "F", "M", "A", "M", "J"], values: [45, 60, 52, 75, 68, 90] },
};

const ORDERS = [
  { id: "#LG-2001", date: "Sep 7, 2026", customer: "Maria Santos", weight: "6.2 kg", price: "₱186", status: "Washing" },
  { id: "#LG-2002", date: "Sep 7, 2026", customer: "Pedro Santos", weight: "5.5 kg", price: "₱220", status: "Drying" },
];

/* Set a number in `badge` to show a count bubble on that tab */
const NAV = [
  { key: "dashboard", label: "Dashboard", icon: "grid" },
  { key: "orders", label: "Orders", icon: "clipboard" },
  { key: "customers", label: "Customers", icon: "users" },
  { key: "services", label: "Services", icon: "services", badge: 11 },
  { key: "more", label: "More", icon: "more" },
];

export default function OwnerDashboard({ onNavigate }) {
  const [period, setPeriod] = useState("Daily");
  const [tab, setTab] = useState("dashboard");

  const chart = CHARTS[period];
  const max = Math.max(...chart.values);
  const peak = chart.values.indexOf(max);

  const go = (key) => {
    setTab(key);
    if (onNavigate) onNavigate(key);
  };

  return (
    <>
      <style>{css}</style>

      <div className="od-screen">
        {/* ---------- Hero ---------- */}
        <header className="od-hero">
          <div className="od-top">
            <div className="od-logo" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="30" height="30" fill="none" stroke="#2a9fc2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="24" cy="24" r="16" />
                <circle cx="24" cy="25" r="8" />
                <path d="M17 25c2-3 5-3 7 0s5 3 7 0" />
                <path d="M14 11h.01M19 11h.01" />
              </svg>
            </div>
            <div className="od-brand">
              <p className="od-brand-name">LaundryGo</p>
              <p className="od-brand-tag">Fresh Clothes. Easy Tracking.</p>
            </div>
            <button type="button" className="od-circle" aria-label="Notifications">
              <Icon name="bell" size={18} />
            </button>
            <div className="od-circle od-avatar" aria-label="Owner account">OW</div>
          </div>

          <p className="od-greet">Good morning,</p>
          <h1 className="od-owner">Laundry Shop Owner</h1>
          <p className="od-online">
            <span className="od-dot" aria-hidden="true" />
            Online · Until 7:00 PM
          </p>
        </header>

        <main className="od-main">
          {/* ---------- Quick stats ---------- */}
          <section className="od-quick" aria-label="Today at a glance">
            {HERO_STATS.map((s) => (
              <div className="od-quick-item" key={s.label}>
                <span className={`od-chip od-${s.tone}`}>
                  <Icon name={s.icon} size={18} />
                </span>
                <strong>{s.value}</strong>
                <span className="od-quick-label">{s.label}</span>
              </div>
            ))}
          </section>

          {/* ---------- Overview ---------- */}
          <h2 className="od-section">Overview</h2>
          <div className="od-grid">
            {OVERVIEW.map((c) => (
              <article className="od-tile" key={c.title}>
                <div className="od-tile-top">
                  <span className={`od-chip od-chip-lg od-${c.tone}`}>
                    <Icon name={c.icon} size={20} />
                  </span>
                  <span className="od-arrow"><Icon name="chevron" size={14} /></span>
                </div>
                <p className={`od-big od-text-${c.tone}`}>{c.value}</p>
                <p className="od-tile-title">{c.title}</p>
                <p className={`od-note od-text-${c.noteTone}`}>{c.note}</p>
              </article>
            ))}
          </div>

          {/* ---------- Order status ---------- */}
          <section className="od-panel">
            <div className="od-panel-head">
              <h3>Order Status</h3>
              <span className="od-muted">8 active</span>
            </div>
            <p className="od-ready">6 orders ready for pickup</p>
            <p className="od-muted od-total">Total active orders: 8</p>

            <div className="od-stages">
              {STAGES.map((s) => (
                <div className="od-stage" key={s.label}>
                  <strong className={s.highlight ? "od-text-purple" : ""}>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* ---------- Sales overview ---------- */}
          <section className="od-panel">
            <div className="od-panel-head">
              <h3>Sales Overview</h3>
              <div className="od-seg" role="tablist" aria-label="Sales period">
                {Object.keys(CHARTS).map((p) => (
                  <button
                    key={p}
                    type="button"
                    role="tab"
                    aria-selected={period === p}
                    className={period === p ? "is-active" : ""}
                    onClick={() => setPeriod(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <p className="od-trend">↑ 8.4% vs yesterday</p>

            <div className="od-totals">
              {SALES_TOTALS.map((t) => (
                <div key={t.label}>
                  <strong>{t.value}</strong>
                  <span>{t.label}</span>
                </div>
              ))}
            </div>

            <div className="od-bars" role="img" aria-label={`${period} sales chart`}>
              {chart.values.map((v, i) => (
                <div className="od-bar-col" key={i}>
                  <div className="od-bar-track">
                    <div
                      className={`od-bar ${i === peak ? "is-peak" : ""}`}
                      style={{ height: `${(v / max) * 100}%` }}
                    />
                  </div>
                  <span>{chart.labels[i]}</span>
                </div>
              ))}
            </div>
          </section>

          {/* ---------- Recent orders ---------- */}
          <section className="od-panel">
            <div className="od-panel-head">
              <h3>Recent Orders</h3>
              <a href="/orders" className="od-link">See All</a>
            </div>

            <ul className="od-orders">
              {ORDERS.map((o) => (
                <li key={o.id}>
                  <div className="od-order-main">
                    <p className="od-order-id">{o.id}</p>
                    <p className="od-muted">{o.date}</p>
                    <p className="od-order-who">{o.customer} · Final Weight: {o.weight}</p>
                  </div>
                  <div className="od-order-side">
                    <strong>{o.price}</strong>
                    <span className={`od-pill od-pill-${o.status.toLowerCase()}`}>
                      <i aria-hidden="true">·</i> {o.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </main>

        {/* ---------- Bottom navigation ---------- */}
        <nav className="od-nav" aria-label="Main">
          {NAV.map((n) => (
            <button
              key={n.key}
              type="button"
              className={tab === n.key ? "is-active" : ""}
              aria-current={tab === n.key ? "page" : undefined}
              onClick={() => go(n.key)}
            >
              <span className="od-nav-icon">
                <Icon name={n.icon} size={22} />
                {n.badge ? <em>{n.badge}</em> : null}
              </span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}

/* ===================== CSS ===================== */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");

.od-screen {
  --od-teal: #1f9bb0;
  --od-teal-soft: #d9f3f8;
  --od-green: #16a34a;
  --od-green-soft: #dcf8e6;
  --od-orange: #ea580c;
  --od-orange-soft: #ffeddc;
  --od-purple: #7c3aed;
  --od-purple-soft: #ece6ff;
  --od-ink: #14212b;
  --od-muted: #7a8a94;
  --od-bg: #eef9fb;
  --od-line: #dcecf1;
  --od-focus: rgba(31, 155, 176, 0.35);

  width: 100%;
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
  background: var(--od-bg);
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  color: var(--od-ink);
  position: relative;
}

.od-screen *,
.od-screen *::before,
.od-screen *::after { box-sizing: border-box; }

.od-screen p,
.od-screen h1,
.od-screen h2,
.od-screen h3 { margin: 0; }

.od-screen button { font: inherit; cursor: pointer; }

.od-screen button:focus-visible,
.od-screen a:focus-visible {
  outline: 3px solid var(--od-focus);
  outline-offset: 2px;
}

/* ----- Hero ----- */
.od-hero {
  padding: 28px 20px 84px;
  color: #fff;
  background:
    radial-gradient(circle at 85% 8%, rgba(255, 255, 255, 0.22) 0, rgba(255, 255, 255, 0) 38%),
    linear-gradient(165deg, #1a9db3 0%, #35b9cb 55%, #8fdbe5 100%);
}

.od-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.od-logo {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 6px 14px rgba(8, 80, 95, 0.2);
}

.od-brand { flex: 1; min-width: 0; }

.od-brand-name {
  font-size: 15px;
  font-weight: 700;
}

.od-brand-tag {
  margin-top: 2px;
  font-size: 11px;
  opacity: 0.9;
}

.od-circle {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
}

.od-avatar {
  font-size: 12px;
  font-weight: 700;
  cursor: default;
}

.od-greet {
  font-size: 14px;
  opacity: 0.95;
}

.od-owner {
  margin-top: 4px;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.od-online {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 12px;
  font-weight: 500;
}

.od-dot {
  width: 9px;
  height: 9px;
  background: #4ade80;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgba(74, 222, 128, 0.3);
}

/* ----- Main ----- */
.od-main {
  padding: 0 16px 112px;
}

.od-quick {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: -60px;
  padding: 18px 12px;
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 12px 28px rgba(14, 90, 110, 0.18);
  position: relative;
}

.od-quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.od-quick-item strong {
  font-size: 15px;
  font-weight: 800;
}

.od-quick-label {
  font-size: 10px;
  color: var(--od-muted);
}

/* chips + tones */
.od-chip {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 11px;
}

.od-chip-lg {
  width: 44px;
  height: 44px;
  border-radius: 13px;
}

.od-teal { color: var(--od-teal); background: var(--od-teal-soft); }
.od-green { color: var(--od-green); background: var(--od-green-soft); }
.od-orange { color: var(--od-orange); background: var(--od-orange-soft); }
.od-purple { color: var(--od-purple); background: var(--od-purple-soft); }

.od-text-teal { color: var(--od-teal); }
.od-text-green { color: var(--od-green); }
.od-text-orange { color: var(--od-orange); }
.od-text-purple { color: var(--od-purple); }

.od-muted { font-size: 11px; color: var(--od-muted); }

.od-section {
  margin: 28px 0 12px 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--od-muted);
  text-transform: uppercase;
}

/* ----- Overview grid ----- */
.od-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.od-tile {
  padding: 14px 14px 16px;
  background: #fff;
  border: 1px solid var(--od-line);
  border-radius: 18px;
  box-shadow: 0 4px 14px rgba(14, 90, 110, 0.07);
}

.od-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.od-arrow { color: #a5b3bb; }

.od-big {
  margin-top: 14px;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.od-tile-title {
  margin-top: 6px;
  font-size: 12px;
  color: #3d4f5a;
}

.od-note {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 600;
}

/* ----- Panels ----- */
.od-panel {
  margin-top: 16px;
  padding: 18px 16px;
  background: #fff;
  border: 1px solid var(--od-line);
  border-radius: 18px;
  box-shadow: 0 4px 14px rgba(14, 90, 110, 0.07);
}

.od-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.od-panel-head h3 {
  font-size: 14px;
  font-weight: 700;
}

.od-ready {
  margin-top: 12px;
  font-size: 12px;
  font-weight: 700;
  color: var(--od-purple);
}

.od-total { margin-top: 4px; }

.od-stages {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--od-line);
}

.od-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
}

.od-stage strong {
  font-size: 18px;
  font-weight: 800;
}

.od-stage span {
  font-size: 9.5px;
  line-height: 1.25;
  color: var(--od-muted);
}

/* ----- Sales overview ----- */
.od-seg {
  display: inline-flex;
  padding: 3px;
  background: #eef6f8;
  border-radius: 10px;
}

.od-seg button {
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  color: var(--od-muted);
  background: none;
  border: 0;
  border-radius: 8px;
}

.od-seg button.is-active {
  color: var(--od-teal);
  background: #fff;
  box-shadow: 0 1px 4px rgba(14, 90, 110, 0.15);
}

.od-trend {
  margin-top: 14px;
  font-size: 12px;
  font-weight: 700;
  color: var(--od-green);
}

.od-totals {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 12px;
}

.od-totals div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.od-totals strong {
  font-size: 14px;
  font-weight: 800;
}

.od-totals span {
  font-size: 10px;
  color: var(--od-muted);
}

.od-bars {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  height: 130px;
  margin-top: 18px;
}

.od-bar-col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.od-bar-track {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
}

.od-bar {
  width: 100%;
  background: #bfe6ee;
  border-radius: 8px 8px 4px 4px;
  transition: height 0.3s ease;
}

.od-bar.is-peak {
  background: linear-gradient(180deg, #35b9cb, #1f9bb0);
}

.od-bar-col span {
  font-size: 10px;
  font-weight: 600;
  color: var(--od-muted);
}

/* ----- Recent orders ----- */
.od-link {
  font-size: 12px;
  font-weight: 700;
  color: var(--od-teal);
  text-decoration: none;
}

.od-link:hover { text-decoration: underline; }

.od-orders {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}

.od-orders li {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--od-line);
}

.od-orders li:first-child { border-top: 0; padding-top: 4px; }

.od-order-id {
  font-size: 13px;
  font-weight: 700;
}

.od-order-who {
  margin-top: 6px;
  font-size: 12px;
  color: #3d4f5a;
}

.od-order-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.od-order-side strong {
  font-size: 14px;
  font-weight: 800;
}

.od-pill {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 999px;
}

.od-pill i { font-style: normal; font-size: 18px; line-height: 0; }

.od-pill-washing { color: #0b78b8; background: #dff1fc; }
.od-pill-drying { color: var(--od-orange); background: var(--od-orange-soft); }

/* ----- Bottom nav ----- */
.od-nav {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  padding: 8px 4px calc(8px + env(safe-area-inset-bottom, 0px));
  background: #fff;
  border-top: 1px solid var(--od-line);
  box-shadow: 0 -6px 20px rgba(14, 90, 110, 0.08);
  z-index: 20;
}

.od-nav button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  font-size: 10px;
  font-weight: 600;
  color: #8a99a2;
  background: none;
  border: 0;
}

.od-nav button.is-active { color: var(--od-teal); }

.od-nav-icon {
  position: relative;
  display: grid;
  place-items: center;
}

.od-nav-icon em {
  position: absolute;
  top: -6px;
  left: 14px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  display: grid;
  place-items: center;
  font-style: normal;
  font-size: 9px;
  font-weight: 700;
  color: #fff;
  background: #ef4444;
  border-radius: 999px;
}

@media (prefers-reduced-motion: reduce) {
  .od-bar { transition: none; }
}
`;