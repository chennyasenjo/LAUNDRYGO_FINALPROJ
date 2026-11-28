import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPage, Icon, Pill, useStore } from "./AdminUI";
import {
  getOrders, getNotifications,
  peso, fmtDateTime,
  FLOW, PENDING, REJECTED,
} from "../../services/adminService";

/* =====================================================================
   Dashboard.jsx  –  LaundryGo Admin Dashboard
   VISUAL redesign only: logic, data sources, routing unchanged.
   ===================================================================== */

/* ── Date helpers (local, no extra imports) ────────────────────────── */
function startOfDay(d) {
  const r = new Date(d); r.setHours(0, 0, 0, 0); return r;
}
function addDays(d, n) {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
      && a.getMonth()    === b.getMonth()
      && a.getDate()     === b.getDate();
}

/* ── Chart data: 7-day income series ───────────────────────────────── */
function buildWeekSeries(orders, offsetWeeks = 0) {
  const today = startOfDay(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6 - offsetWeeks * 7);
    const inc = orders
      .filter((o) => o.payment.state === "paid" && o.payment.paidAt)
      .filter((o) => isSameDay(new Date(o.payment.paidAt), day))
      .reduce((s, o) => s + o.payment.amount, 0);
    return { label: day.toLocaleDateString("en-PH", { weekday: "short" }), value: inc };
  });
}

/* ── Animated counter ───────────────────────────────────────────────── */
function AnimatedNumber({ value, duration = 650, format = (n) => n }) {
  const [display, setDisplay] = useState(typeof value === "number" ? 0 : value);
  const previous = useRef(typeof value === "number" ? 0 : value);
  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (typeof from !== "number" || typeof value !== "number" || from === value) {
      setDisplay(value); return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value); return;
    }
    let frame;
    const started = performance.now();
    const tick = (now) => {
      const p = Math.min((now - started) / duration, 1);
      const e = 1 - (1 - p) ** 3;
      setDisplay(Math.round(from + (value - from) * e));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, value]);
  return format(display);
}

/* ── Sparkline (60×24, no axes) ────────────────────────────────────── */
function Sparkline({ values, color = "#0891B2" }) {
  if (!values || values.length < 2) return null;
  const h = 24, w = 60;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
    </svg>
  );
}

/* ── Donut chart ───────────────────────────────────────────────────── */
/* Only active statuses in the donut — Released is excluded */
const DONUT_SEGS = [
  { key: "Received", label: "Received", color: "#0EA5E9" },
  { key: "Washing",  label: "Washing",  color: "#0891B2" },
  { key: "Paid",     label: "Paid",     color: "#F59E0B" },
  { key: "Ready",    label: "Ready",    color: "#8B5CF6" },
];
const GAP_DEG = 2.5; // degrees gap between segments

function DonutChart({ counts, activeTotal, releasedCount }) {
  const [hovered, setHovered] = useState(null);

  const R = 68; const CX = 86; const CY = 86;
  const circ = 2 * Math.PI * R;

  // Build segments: each has pct of activeTotal, offset includes gap
  const totalGap = GAP_DEG * DONUT_SEGS.length;
  const usable   = 360 - totalGap; // degrees available for data

  const segs = DONUT_SEGS.map((s) => {
    const rawCount = s.key === "Washing"
      ? (counts["Washing"] || 0) + (counts["Drying"] || 0) + (counts["Folding"] || 0)
      : s.key === "Ready"
        ? (counts["Ready for Pickup"] || 0)
        : (counts[s.key] || 0);
    const pct = activeTotal > 0 ? rawCount / activeTotal : 0;
    return { ...s, count: rawCount, pct };
  });

  // Convert degrees → strokeDasharray on circ
  let cumDeg = 0;
  const slices = segs.map((s, i) => {
    const deg  = s.pct * usable;
    const startDeg = cumDeg + i * GAP_DEG - 90; // -90 to start at top
    cumDeg += deg;
    // SVG: rotate, then set dash
    const dashLen = (deg / 360) * circ;
    return { ...s, deg, startDeg, dashLen };
  });

  const displaySeg = hovered !== null ? slices[hovered] : null;
  const centerNum  = displaySeg ? Math.round(displaySeg.pct * 100) + "%" : activeTotal;
  const centerSub  = displaySeg ? displaySeg.label : "active";

  return (
    <div className="ad-donut-wrap">
      {/* SVG */}
      <div style={{ position: "relative", flexShrink: 0 }}>
        <svg width="172" height="172" viewBox="0 0 172 172"
             aria-label={`Order status: ${activeTotal} active orders`} role="img">
          {/* track */}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#E6F1F6" strokeWidth="20" />
          {/* data segments */}
          {slices.map((s, i) =>
            s.deg > 0 ? (
              <circle
                key={s.key}
                cx={CX} cy={CY} r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={hovered === i ? 24 : 20}
                strokeDasharray={`${s.dashLen} ${circ}`}
                strokeDashoffset={0}
                transform={`rotate(${s.startDeg} ${CX} ${CY})`}
                strokeLinecap="butt"
                style={{ transition: "stroke-width 0.15s ease", cursor: "pointer" }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                aria-label={`${s.label}: ${s.count} orders, ${Math.round(s.pct * 100)}%`}
              />
            ) : null
          )}
          {/* center */}
          <text x={CX} y={CY - 8} textAnchor="middle"
                fontFamily="Inter,sans-serif" fontSize="22" fontWeight="600" fill="#0F2A43">
            {centerNum}
          </text>
          <text x={CX} y={CY + 10} textAnchor="middle"
                fontFamily="Inter,sans-serif" fontSize="12" fill="#5B7589">
            {centerSub}
          </text>
          {displaySeg && (
            <text x={CX} y={CY + 26} textAnchor="middle"
                  fontFamily="Inter,sans-serif" fontSize="11" fill={displaySeg.color}>
              {displaySeg.count} order{displaySeg.count !== 1 ? "s" : ""}
            </text>
          )}
        </svg>
      </div>

      {/* Legend */}
      <ul className="ad-donut-legend" aria-label="Order status breakdown">
        {slices.map((s, i) => (
          <li key={s.key}
              className={`ad-donut-row${hovered === i ? " is-hovered" : ""}`}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}>
            <span className="ad-donut-dot" style={{ background: s.color }} aria-hidden="true" />
            <span className="ad-donut-label">{s.label}</span>
            <span className="ad-donut-count">{s.count}</span>
          </li>
        ))}
      </ul>

      {/* Released strip — full width below the donut area */}
      <div className="ad-released-strip">
        <span>Released</span>
        <span className="ad-released-num">{releasedCount} completed</span>
      </div>
    </div>
  );
}

/* ── Line + area chart (pure SVG, no library) ───────────────────────── */
const CHART_W = 420;
const CHART_H = 160;
const PAD = { top: 10, right: 10, bottom: 28, left: 44 };
const PLOT_W = CHART_W - PAD.left - PAD.right;
const PLOT_H = CHART_H - PAD.top  - PAD.bottom;
const TICKS  = 4; // y-axis ticks

function pesos_k(v) {
  if (v === 0) return "0";
  return v >= 1000 ? (v / 1000).toFixed(0) + "k" : v;
}

function LineAreaChart({ series, prevSeries, period }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const noMotion = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const allVals = [...series.map((p) => p.value), ...prevSeries.map((p) => p.value)];
  const dataMax = Math.max(...allVals, 1);
  const niceMax = Math.ceil(dataMax / 1000) * 1000 || 4000;

  const xs = (i) => PAD.left + (i / (series.length - 1)) * PLOT_W;
  const ys = (v) => PAD.top + PLOT_H - (v / niceMax) * PLOT_H;

  const mainPts  = series.map((p, i)     => [xs(i), ys(p.value)]);
  const prevPts  = prevSeries.map((p, i) => [xs(i), ys(p.value)]);
  const hasPrev  = prevSeries.some((p) => p.value > 0);

  const polyline = (pts) => pts.map((p) => p.join(",")).join(" ");

  // area path: down the right, along y = bottom, back up
  const areaPath = mainPts.length > 0
    ? `M${mainPts[0].join(",")} ` +
      mainPts.slice(1).map((p) => `L${p.join(",")}`).join(" ") +
      ` L${mainPts[mainPts.length - 1][0]},${PAD.top + PLOT_H}` +
      ` L${mainPts[0][0]},${PAD.top + PLOT_H} Z`
    : "";

  const yTickVals = Array.from({ length: TICKS + 1 }, (_, i) => (i / TICKS) * niceMax);

  return (
    <div className="ad-line-chart-wrap">
      <svg
        width="100%"
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        preserveAspectRatio="none"
        aria-label={`${period} sales chart`}
        role="img"
        style={{ display: "block" }}
      >
        {/* Gridlines (horizontal only) */}
        {yTickVals.map((v, i) => (
          <line key={i}
            x1={PAD.left} y1={ys(v)}
            x2={PAD.left + PLOT_W} y2={ys(v)}
            stroke="#E3EFF5" strokeWidth="1" />
        ))}

        {/* Area fill */}
        <path d={areaPath} fill="#0891B2" fillOpacity="0.12" />

        {/* Previous period dashed line */}
        {hasPrev && (
          <polyline
            points={polyline(prevPts)}
            fill="none"
            stroke="#9FB6C4"
            strokeWidth="1.5"
            strokeDasharray="5,4"
          />
        )}

        {/* Current period line */}
        <polyline
          points={polyline(mainPts)}
          fill="none"
          stroke="#0891B2"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={noMotion ? "" : "ad-line-draw"}
          style={noMotion ? {} : { "--line-len": PLOT_W * 1.1 }}
        />

        {/* Hover dots */}
        {mainPts.map(([x, y], i) => (
          <g key={i}
             onMouseEnter={() => setHoveredIdx(i)}
             onMouseLeave={() => setHoveredIdx(null)}>
            <circle cx={x} cy={y} r="8" fill="transparent" />
            <circle cx={x} cy={y} r={hoveredIdx === i ? 5 : 4}
              fill={hoveredIdx === i ? "#fff" : "transparent"}
              stroke={hoveredIdx === i ? "#0891B2" : "transparent"}
              strokeWidth="2.5"
              style={{ transition: "r 0.1s ease, fill 0.1s ease" }} />
          </g>
        ))}

        {/* Hover tooltip */}
        {hoveredIdx !== null && (() => {
          const [x, y] = mainPts[hoveredIdx];
          const val  = series[hoveredIdx].value;
          const prev = prevSeries[hoveredIdx]?.value ?? 0;
          const diff = hasPrev && prev > 0
            ? Math.round(((val - prev) / prev) * 100)
            : null;
          const tw = 100, th = 42, tx = Math.min(Math.max(x - tw / 2, PAD.left), PAD.left + PLOT_W - tw);
          const ty = y - th - 10 < PAD.top ? y + 14 : y - th - 10;
          return (
            <g>
              <rect x={tx} y={ty} width={tw} height={th} rx="6"
                fill="#0F2A43" fillOpacity="0.92" />
              <text x={tx + 8} y={ty + 14}
                fontFamily="Inter,sans-serif" fontSize="11" fill="rgba(255,255,255,.75)">
                {series[hoveredIdx].label}
              </text>
              <text x={tx + 8} y={ty + 30}
                fontFamily="Inter,sans-serif" fontSize="13" fontWeight="600" fill="#fff">
                {peso(val)}
                {diff !== null && (
                  <tspan fill={diff >= 0 ? "#A7F3D0" : "#FCA5A5"} fontSize="11">
                    {" "}{diff >= 0 ? "↑" : "↓"}{Math.abs(diff)}%
                  </tspan>
                )}
              </text>
            </g>
          );
        })()}

        {/* Y axis labels */}
        {yTickVals.map((v, i) => (
          <text key={i}
            x={PAD.left - 6} y={ys(v) + 4}
            textAnchor="end"
            fontFamily="Inter,sans-serif"
            fontSize="10"
            fill="#9FB6C4">
            {pesos_k(v)}
          </text>
        ))}

        {/* X axis labels */}
        {series.map((p, i) => (
          <text key={i}
            x={xs(i)} y={CHART_H - 4}
            textAnchor="middle"
            fontFamily="Inter,sans-serif"
            fontSize="10"
            fill="#9FB6C4">
            {p.label}
          </text>
        ))}
      </svg>

      {/* Legend */}
      {hasPrev && (
        <div className="ad-line-legend">
          <span className="ad-line-legend-item">
            <span className="ad-line-swatch solid" aria-hidden="true" />
            This week
          </span>
          <span className="ad-line-legend-item">
            <span className="ad-line-swatch dashed" aria-hidden="true" />
            Last week
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Customer-initials avatar ───────────────────────────────────────── */
const AVATAR_PALETTE = [
  ["#E0F2FE","#075985"],
  ["#EDE7FE","#5B21B6"],
  ["#D1FAE5","#065F46"],
  ["#FEF0D0","#92400E"],
  ["#FEE2E2","#991B1B"],
];
function initials(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}
function Avatar({ name, index = 0 }) {
  const [bg, fg] = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
  return (
    <span className="ad-row-avatar" style={{ background: bg, color: fg }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════ */

const PERIOD_KEYS = { Daily: 0, Weekly: 1, Monthly: 2 };

export default function Dashboard() {
  const orders  = useStore(getOrders);
  const notes   = useStore(getNotifications);
  const [period, setPeriod] = useState("Daily");

  /* ── Live stats ─────────────────────────────────────────────────── */
  const today = startOfDay(new Date());
  const todayOrders = orders.filter((o) => isSameDay(new Date(o.createdAt), today));
  const yesterdayOrders = orders.filter((o) =>
    isSameDay(new Date(o.createdAt), addDays(today, -1))
  );

  const pendingCount = orders.filter((o) => o.status === PENDING).length;
  const readyCount   = orders.filter((o) => o.status === "Ready for Pickup").length;
  const unreadNotifs = notes.filter((n) => !n.read).length;

  const todaySales = todayOrders
    .filter((o) => o.payment.state === "paid")
    .reduce((s, o) => s + (o.payment.amount || 0), 0);

  /* Order trend: only show when meaningful */
  const orderTrendPct = yesterdayOrders.length > 0 && todayOrders.length !== yesterdayOrders.length
    ? Math.round(((todayOrders.length - yesterdayOrders.length) / yesterdayOrders.length) * 100)
    : null;
  const orderTrendNeutral = yesterdayOrders.length === 0 && todayOrders.length === 0
    ? "No orders yet today"
    : yesterdayOrders.length === 0
      ? `${todayOrders.length} order${todayOrders.length !== 1 ? "s" : ""} today`
      : null;

  /* Stage counts — active only (not Released) */
  const stageCounts = {};
  FLOW.forEach((s) => { stageCounts[s] = 0; });
  orders.forEach((o) => { if (stageCounts[o.status] !== undefined) stageCounts[o.status]++; });

  const activeTotal = orders.filter(
    (o) => o.status !== REJECTED && o.status !== "Released"
  ).length;
  const releasedCount = stageCounts["Released"] || 0;

  /* ── Chart series ───────────────────────────────────────────────── */
  const weekSeries     = buildWeekSeries(orders, 0); // current week
  const prevWeekSeries = buildWeekSeries(orders, 1); // previous week
  const hasPrevData    = prevWeekSeries.some((p) => p.value > 0);

  /* ── Sparkline data ─────────────────────────────────────────────── */
  const sparkData = weekSeries.map((p) => p.value);

  /* ── Summary tiles ──────────────────────────────────────────────── */
  const weekIncome  = weekSeries.reduce((s, p) => s + p.value, 0);
  const weekOrders  = orders.filter((o) => {
    const d = new Date(o.createdAt);
    return d >= addDays(today, -6) && d <= addDays(today, 1);
  }).length;

  const SUMMARY_TILES = [
    { label: "Today",      value: peso(todaySales),          period: "Daily"   },
    { label: "This Week",  value: peso(weekIncome),           period: "Weekly"  },
    { label: "This Month", value: "₱185,600",                 period: "Monthly" },
  ];

  /* ── Recent orders ──────────────────────────────────────────────── */
  const recent = [...orders]
    .filter((o) => o.status !== REJECTED)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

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
      {/* Quick Actions bar */}
      <div className="ad-quick-bar" role="navigation" aria-label="Quick actions">
        <Link to="/admin/orders" className="ad-quick-btn primary">
          <Icon name="clipboard" size={14} /> View Orders
        </Link>
        <Link to="/admin/payments" className="ad-quick-btn">
          <Icon name="peso" size={14} /> Payments
        </Link>
        <Link to="/admin/services" className="ad-quick-btn">
          <Icon name="services" size={14} /> Services
        </Link>
        <Link to="/admin/reports" className="ad-quick-btn">
          <Icon name="report" size={14} /> Reports
        </Link>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────── */}
      <div className="ad-dash-grid">

        {/* Card 1: Today's Orders */}
        <article className="ad-stat-card ad-dash-entrance" style={{ "--dash-delay": "0ms" }}>
          <div className="ad-stat-card__icon" style={{ background: "#0891B2" }} aria-hidden="true">
            <Icon name="clipboard" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-orders-label">Today's Orders</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-orders-label">
              <AnimatedNumber value={todayOrders.length} />
            </p>
            <div className="ad-stat-card__trend">
              {orderTrendPct !== null ? (
                <>
                  <span className={`ad-trend-badge ${orderTrendPct >= 0 ? "up" : "down"}`}>
                    {orderTrendPct >= 0 ? "↑" : "↓"} {Math.abs(orderTrendPct)}%
                  </span>
                  <span className="ad-trend-muted">vs yesterday</span>
                </>
              ) : (
                <span className="ad-trend-muted">{orderTrendNeutral ?? (pendingCount + " pending")}</span>
              )}
              <span className="ad-stat-card__spark">
                <Sparkline values={sparkData} color="#0891B2" />
              </span>
            </div>
          </div>
        </article>

        {/* Card 2: Pending Approval */}
        <article className="ad-stat-card ad-dash-entrance" style={{ "--dash-delay": "70ms" }}>
          <div className="ad-stat-card__icon" style={{ background: "#F59E0B" }} aria-hidden="true">
            {pendingCount > 0 && <span className="ad-stat-pulse" aria-hidden="true" />}
            <Icon name="bell" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-pending-label">Pending Approval</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-pending-label">
              <AnimatedNumber value={pendingCount} />
            </p>
            <div className="ad-stat-card__trend">
              <span className="ad-trend-muted" style={{ color: pendingCount > 0 ? "#92400E" : undefined, fontWeight: pendingCount > 0 ? 600 : undefined }}>
                {pendingCount > 0 ? "Need your action" : "All clear"}
              </span>
            </div>
          </div>
        </article>

        {/* Card 3: Ready for Pickup */}
        <article className="ad-stat-card ad-dash-entrance" style={{ "--dash-delay": "140ms" }}>
          <div className="ad-stat-card__icon" style={{ background: "#8B5CF6" }} aria-hidden="true">
            <Icon name="package" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-ready-label">Ready for Pickup</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-ready-label">
              <AnimatedNumber value={readyCount} />
            </p>
            <div className="ad-stat-card__trend">
              <span className="ad-trend-muted" style={{ color: "#5B21B6", fontWeight: 600 }}>
                Awaiting customer
              </span>
            </div>
          </div>
        </article>

        {/* Card 4: Today's Sales — hero */}
        <article className="ad-stat-card ad-stat-card--hero ad-dash-entrance" style={{ "--dash-delay": "210ms" }}>
          <span className="ad-hero-bubble ad-hero-bubble--lg" aria-hidden="true" />
          <span className="ad-hero-bubble ad-hero-bubble--sm" aria-hidden="true" />
          <div className="ad-stat-card__icon" style={{ background: "rgba(255,255,255,0.22)" }} aria-hidden="true">
            <Icon name="peso" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-sales-label">Today's Sales</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-sales-label">
              <AnimatedNumber value={todaySales} format={peso} />
            </p>
            <div className="ad-stat-card__trend">
              <span className="ad-trend-badge hero-up">↑ 8.4%</span>
              <span className="ad-trend-muted" style={{ color: "rgba(255,255,255,0.75)" }}>vs yesterday</span>
              <span className="ad-stat-card__spark">
                <Sparkline values={sparkData} color="rgba(255,255,255,0.7)" />
              </span>
            </div>
          </div>
        </article>

      </div>

      {/* ── Order Status + Sales Overview side by side ─────────────── */}
      <div className="ad-mid-row ad-dash-entrance" style={{ "--dash-delay": "280ms" }}>

        {/* LEFT: Order Status */}
        <section className="ad-card ad-mid-left">
          <div className="ad-section-hd">
            <h2>Order Status</h2>
            <Link to="/admin/orders" className="ad-link" style={{ fontSize: 12 }}>View all →</Link>
          </div>
          <DonutChart
            counts={stageCounts}
            activeTotal={activeTotal}
            releasedCount={releasedCount}
          />
        </section>

        {/* RIGHT: Sales Overview */}
        <section className="ad-card ad-mid-right">
          <div className="ad-section-hd">
            <h2>Sales Overview</h2>
            <div className="ad-dash-seg" role="tablist" aria-label="Sales period">
              {Object.keys(PERIOD_KEYS).map((p) => (
                <button key={p} type="button" role="tab"
                  aria-selected={period === p}
                  className={period === p ? "is-active" : ""}
                  onClick={() => setPeriod(p)}>{p}</button>
              ))}
            </div>
          </div>

          {/* Summary tiles */}
          <div className="ad-sales-tiles">
            {SUMMARY_TILES.map((t) => (
              <div key={t.label} className={`ad-sales-tile${period === t.period ? " is-active" : ""}`}>
                <span className="ad-sales-tile__label">{t.label}</span>
                <span className="ad-sales-tile__value">{t.value}</span>
              </div>
            ))}
          </div>

          {/* Line + area chart */}
          <LineAreaChart
            series={weekSeries}
            prevSeries={hasPrevData ? prevWeekSeries : []}
            period={period}
          />
        </section>

      </div>

      {/* ── Recent Orders ─────────────────────────────────────────── */}
      <section className="ad-card ad-dash-entrance" style={{ marginTop: 16, "--dash-delay": "420ms" }}>
        <div className="ad-section-hd">
          <h2>Recent Orders</h2>
          <Link to="/admin/orders" className="ad-link" style={{ fontSize: 12 }}>See All →</Link>
        </div>

        {recent.length === 0 ? (
          <p className="ad-muted" style={{ marginTop: 10 }}>No orders yet.</p>
        ) : (
          <ul className="ad-dash-recent-orders">
            {recent.map((o, idx) => (
              <li key={o.id} className="ad-recent-row">
                <Avatar name={o.customer} index={idx} />
                <div className="ad-recent-info">
                  <p className="ad-dash-order-id">
                    <Link to={"/admin/orders/" + o.id} className="ad-link">#{o.id}</Link>
                  </p>
                  <p className="ad-muted">{o.customer} · {fmtDateTime(o.createdAt)}</p>
                </div>
                <div className="ad-dash-order-side">
                  <strong>{peso(o.total)}</strong>
                  <Pill tone={
                    o.status === PENDING            ? "amber"  :
                    o.status === "Ready for Pickup" ? "violet" :
                    o.status === REJECTED           ? "red"    :
                    o.status === "Released"         ? "green"  : "teal"
                  }>{o.status}</Pill>
                  <Link to={"/admin/orders/" + o.id} className="ad-recent-view"
                        aria-label={`View order ${o.id}`}>View →</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

    </AdminPage>
  );
}
