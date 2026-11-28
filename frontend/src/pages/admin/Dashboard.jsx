import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPage, Icon, Pill, useStore } from "./AdminUI";
import { getOrders, getNotifications, peso, fmtDateTime, FLOW, PENDING, REJECTED } from "../../services/adminService";

/* =====================================================================
   Dashboard.jsx  –  LaundryGo Admin Dashboard
   Uses AdminPage frame → consistent sidebar navigation.
   Uses admin.css for all styling.
   ===================================================================== */

const CHARTS = {
  Daily:   { labels: ["M","T","W","T","F","S","S"], values: [40,55,35,62,48,78,58] },
  Weekly:  { labels: ["W1","W2","W3","W4"],         values: [60,82,70,90] },
  Monthly: { labels: ["J","F","M","A","M","J"],     values: [45,60,52,75,68,90] },
};

const SALES_TOTALS = [
  { label: "Today",      value: "₱8,450" },
  { label: "This Week",  value: "₱52,300" },
  { label: "This Month", value: "₱185,600" },
];

function AnimatedNumber({ value, duration = 650, format = (number) => number }) {
  const [display, setDisplay] = useState(typeof value === "number" ? 0 : value);
  const previous = useRef(typeof value === "number" ? 0 : value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (typeof from !== "number" || typeof value !== "number" || from === value) {
      setDisplay(value);
      return undefined;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return undefined;
    }

    let frame;
    const started = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - started) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, value]);

  return format(display);
}

export default function Dashboard() {
  const orders  = useStore(getOrders);
  const notes   = useStore(getNotifications);
  const [period, setPeriod] = useState("Daily");

  const chart = CHARTS[period];
  const max   = Math.max(...chart.values);
  const peak  = chart.values.indexOf(max);

  /* Live stats derived from real order data */
  const todayOrders   = orders.filter((o) => {
    const d = new Date(o.createdAt);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  });
  const pendingCount  = orders.filter((o) => o.status === PENDING).length;
  const readyCount    = orders.filter((o) => o.status === "Ready for Pickup").length;
  const unreadNotifs  = notes.filter((n) => !n.read).length;

  const todaySales = todayOrders
    .filter((o) => o.payment.state === "paid")
    .reduce((s, o) => s + (o.payment.amount || 0), 0);

  /* Stage counts */
  const stageCounts = {};
  FLOW.forEach((s) => { stageCounts[s] = 0; });
  orders.forEach((o) => { if (stageCounts[o.status] !== undefined) stageCounts[o.status]++; });

  const STAGES = [
    { label: "Received",        value: stageCounts["Received"] || 0 },
    { label: "Washing",         value: (stageCounts["Washing"] || 0) + (stageCounts["Drying"] || 0) + (stageCounts["Folding"] || 0) },
    { label: "Paid",            value: stageCounts["Paid"] || 0 },
    { label: "Ready",           value: readyCount, highlight: true },
    { label: "Released",        value: stageCounts["Released"] || 0 },
  ];

  /* Recent orders (last 5) */
  const recent = [...orders]
    .filter((o) => o.status !== REJECTED)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const OVERVIEW = [
    { icon: "clipboard", tone: "teal",   value: todayOrders.length,       title: "Today's Orders",   note: pendingCount + " pending approval",  noteTone: pendingCount > 0 ? "orange" : "green" },
    { icon: "bell",      tone: "orange", value: pendingCount,              title: "Pending Approval", note: pendingCount ? "Need your action" : "All clear", noteTone: pendingCount > 0 ? "orange" : "green" },
    { icon: "clipboard", tone: "purple", value: readyCount,                title: "Ready for Pickup", note: "Awaiting customer",                 noteTone: "purple" },
    { icon: "peso",      tone: "green",  value: todaySales, format: peso,   title: "Today's Sales",    note: todayOrders.length + " total orders", noteTone: "green" },
  ];

  return (
    <AdminPage
      title="Dashboard"
      subtitle="Overview of your laundry shop today."
      actions={
        unreadNotifs > 0 ? (
          <Link to="/admin/notifications" className="ad-btn ghost small">
            <Icon name="bell" size={15} />
            {unreadNotifs} unread alert{unreadNotifs !== 1 ? "s" : ""}
          </Link>
        ) : null
      }
    >
      {/* Overview tiles */}
      <div className="ad-dash-grid">
        {OVERVIEW.map((c) => (
          <article className="ad-dash-tile ad-dash-entrance" key={c.title} style={{ "--dash-delay": `${OVERVIEW.indexOf(c) * 70}ms` }}>
            <div className="ad-dash-tile-top">
              <div className={"ad-dash-chip " + c.tone}>
                <Icon name={c.icon} size={18} />
              </div>
            </div>
            <p className="ad-dash-big"><AnimatedNumber value={c.value} format={c.format} /></p>
            <p className="ad-dash-tile-title">{c.title}</p>
            <p className={"ad-dash-tile-note " + c.noteTone}>{c.note}</p>
          </article>
        ))}
      </div>

      {/* Order Status */}
      <section className="ad-card ad-dash-entrance" style={{ marginTop: 16, "--dash-delay": "280ms" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2>Order Status</h2>
          <Link to="/admin/orders" className="ad-link" style={{ fontSize: 12 }}>
            View all →
          </Link>
        </div>
        <p style={{ marginTop: 6, fontSize: 12.5, color: "#7c3aed", fontWeight: 700 }}>
          {readyCount} order{readyCount !== 1 ? "s" : ""} ready for pickup
        </p>
        <p className="ad-muted" style={{ marginTop: 2 }}>
          {orders.filter((o) => o.status !== REJECTED && o.status !== "Released").length} active orders total
        </p>

        <div className="ad-dash-stages">
          {STAGES.map((s) => (
            <div className={"ad-dash-stage" + (s.highlight ? " highlight" : "")} key={s.label}>
              <strong>{s.highlight ? <span className="ad-dash-progress" style={{ "--progress": `${Math.min(readyCount / Math.max(orders.length, 1), 1) * 100}%` }}><AnimatedNumber value={s.value} /></span> : <AnimatedNumber value={s.value} />}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Sales Overview */}
      <section className="ad-card ad-dash-entrance" style={{ marginTop: 16, "--dash-delay": "350ms" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <h2>Sales Overview</h2>
          <div className="ad-dash-seg" role="tablist" aria-label="Sales period">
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

        <p className="ad-dash-trend">↑ 8.4% vs yesterday</p>

        <div className="ad-dash-totals">
          {SALES_TOTALS.map((t) => (
            <div key={t.label}>
              <strong>{t.value}</strong>
              <span>{t.label}</span>
            </div>
          ))}
        </div>

        <div className="ad-dash-bars" key={period} role="img" aria-label={period + " sales chart"}>
          {chart.values.map((v, i) => (
            <div className="ad-dash-bar-col" key={i}>
              <div className="ad-dash-bar-track">
                <div
                  className={"ad-dash-bar" + (i === peak ? " is-peak" : "")}
                  style={{ height: (v / max) * 100 + "%" }}
                />
              </div>
              <span>{chart.labels[i]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      <section className="ad-card ad-dash-entrance" style={{ marginTop: 16, "--dash-delay": "420ms" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2>Recent Orders</h2>
          <Link to="/admin/orders" className="ad-link" style={{ fontSize: 12 }}>
            See All →
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="ad-muted" style={{ marginTop: 10 }}>No orders yet.</p>
        ) : (
          <ul className="ad-dash-recent-orders">
            {recent.map((o) => (
              <li key={o.id}>
                <div>
                  <p className="ad-dash-order-id">
                    <Link to={"/admin/orders/" + o.id} className="ad-link">#{o.id}</Link>
                  </p>
                  <p className="ad-muted">{fmtDateTime(o.createdAt)}</p>
                  <p style={{ marginTop: 4, fontSize: 12.5, color: "#52627f" }}>
                    {o.customer} · {o.weight ? o.weight + " kg" : "~" + o.estWeight + " kg"}
                  </p>
                </div>
                <div className="ad-dash-order-side">
                  <strong>{peso(o.total)}</strong>
                  <Pill tone={o.status === PENDING ? "amber" : o.status === "Ready for Pickup" ? "green" : o.status === REJECTED ? "red" : "teal"}>
                    {o.status}
                  </Pill>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quick links */}
      <section className="ad-card ad-dash-entrance" style={{ marginTop: 16, "--dash-delay": "490ms" }}>
        <h2>Quick Actions</h2>
        <div className="ad-btn-row" style={{ marginTop: 12 }}>
          <Link to="/admin/orders" className="ad-btn ghost small">
            <Icon name="clipboard" size={14} /> View Orders
          </Link>
          <Link to="/admin/payments" className="ad-btn ghost small">
            <Icon name="peso" size={14} /> Payments
          </Link>
          <Link to="/admin/services" className="ad-btn ghost small">
            <Icon name="services" size={14} /> Services
          </Link>
          <Link to="/admin/reports" className="ad-btn ghost small">
            <Icon name="report" size={14} /> Reports
          </Link>
        </div>
      </section>
    </AdminPage>
  );
}
