import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer,
} from "recharts";
import { AdminPage, Icon, Pill } from "./AdminUI";
import {
  peso, fmtDateTime,
  FLOW, PENDING, REJECTED,
} from "../../services/adminService";
import { getStaffOrders } from "../../services/staffOrderService.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import {
  addShopDays, formatShopDate, shopDateKey, shopDateParts, shopDateStart, shopDayStart,
} from "../../services/shopTime.js";
import "../../styles/admin-improved.css";
import "../../styles/portal.css";

/* =====================================================================
   Dashboard.jsx  –  LaundryGo Admin Dashboard
   VISUAL redesign + active-count data fix. API calls and routes unchanged.
   ===================================================================== */

/* ── Safe date parser ──────────────────────────────────────────────
   Handles: ISO strings, numeric ms timestamps, numeric second timestamps,
   Firestore-like { seconds, nanoseconds } objects.
   Returns null (never throws, never yields "Invalid Date").
   ─────────────────────────────────────────────────────────────────── */
function safeDate(raw) {
  if (raw == null) return null;
  // Firestore Timestamp object
  if (typeof raw === "object" && typeof raw.seconds === "number") {
    const date = new Date(raw.seconds * 1000);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  // Numeric: treat values < 1e10 as seconds, otherwise ms
  if (typeof raw === "number") {
    const ms = raw < 1e10 ? raw * 1000 : raw;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof raw === "string") {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  }
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
  return null;
}

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function normalizeOrders(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((order) => order && typeof order === "object")
    .map((order) => {
      const payment = order.payment && typeof order.payment === "object"
        ? order.payment
        : {};
      return {
        ...order,
        id: order.id == null ? "" : String(order.id),
        customer: typeof order.customer === "string" ? order.customer : "Customer",
        status: typeof order.status === "string" ? order.status : "",
        total: safeNumber(order.total),
        payment: {
          ...payment,
          amount: safeNumber(payment.amount),
        },
      };
    });
}

/* ── Date helpers ──────────────────────────────────────────────────── */
function startOfDay(d) {
  return shopDayStart(d);
}
function addDays(d, n) {
  return addShopDays(d, n);
}
function isSameDay(a, b) {
  if (!a || !b) return false;
  const aKey = shopDateKey(a);
  return aKey !== "" && aKey === shopDateKey(b);
}
function dayKey(d) {
  return shopDateKey(d);
}

/* ── Income helpers ─────────────────────────────────────────────────── */
function paidOf(orders) {
  return (Array.isArray(orders) ? orders : []).filter((order) => {
    if (order?.payment?.state !== "paid") return false;
    return safeDate(order.payment.paidAt) !== null;
  });
}

function incomeBetween(orders, from, to) {
  return paidOf(orders)
    .filter((o) => {
      const t = safeDate(o?.payment?.paidAt);
      return t >= from && t < to;
    })
    .reduce((sum, order) => sum + safeNumber(order?.payment?.amount), 0);
}

/* ── Series builders ───────────────────────────────────────────────────
   Every point: { dayOffset, label, cur, prev }
   dayOffset = int key so cur/prev are always aligned by the same slot,
               not by array index.
   ─────────────────────────────────────────────────────────────────── */

/**
 * Build a map of dayKey → total income for all paid orders.
 * Used to look up income by exact local date, avoiding timezone drift.
 */
function buildIncomeMap(orders) {
  const map = {};
  paidOf(orders).forEach((o) => {
    const d = safeDate(o?.payment?.paidAt);
    if (!d) return;
    const k = dayKey(d);
    map[k] = (map[k] || 0) + safeNumber(o?.payment?.amount);
  });
  return map;
}

function dailySeries(orders) {
  const map = buildIncomeMap(orders);
  const today = startOfDay(new Date());
  /* Current week: days [-6 … 0] relative to today */
  const cur = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    const k = dayKey(d);
    return { slot: i, label: formatShopDate(d, { weekday: "short" }), cur: map[k] || 0, curKey: k };
  });
  /* Previous week: same slots shifted back 7 days */
  const prev = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6 - 7);
    const k = dayKey(d);
    return { slot: i, prev: map[k] || 0 };
  });
  return cur.map((pt, i) => ({ ...pt, prev: prev[i].prev }));
}

function weeklySeries(orders) {
  const map = buildIncomeMap(orders);
  const today = startOfDay(new Date());
  return Array.from({ length: 4 }, (_, i) => {
    const start = addDays(today, (i - 3) * 7);
    const end   = addDays(start, 7);
    const prevStart = addDays(start, -28);
    const prevEnd   = addDays(end,   -28);
    /* Weekly income: sum keys that fall in [start, end) */
    let cur = 0, prev = 0;
    for (let d = new Date(start); d < end; d = addDays(d, 1)) {
      cur += map[dayKey(d)] || 0;
    }
    for (let d = new Date(prevStart); d < prevEnd; d = addDays(d, 1)) {
      prev += map[dayKey(d)] || 0;
    }
    return {
      slot: i,
      label: "Wk " + (i + 1) + " (" + formatShopDate(start, { month: "short", day: "numeric" }) + ")",
      cur,
      prev,
    };
  });
}

function monthlySeries(orders) {
  const map = buildIncomeMap(orders);
  const now = shopDateParts(new Date());
  return Array.from({ length: 6 }, (_, i) => {
    const monthIndex = now.month - 1 - (5 - i);
    const year = now.year + Math.floor(monthIndex / 12);
    const month = ((monthIndex % 12) + 12) % 12;
    const start = shopDateStart(year, month + 1, 1);
    const end = shopDateStart(year, month + 2, 1);
    const prevStart = shopDateStart(year - 1, month + 1, 1);
    const prevEnd = shopDateStart(year - 1, month + 2, 1);
    let cur = 0, prev = 0;
    for (let d = new Date(start); d < end; d = addDays(d, 1)) {
      cur += map[dayKey(d)] || 0;
    }
    for (let d = new Date(prevStart); d < prevEnd; d = addDays(d, 1)) {
      prev += map[dayKey(d)] || 0;
    }
    return {
      slot: i,
      label: formatShopDate(start, { month: "short" }),
      cur,
      prev,
    };
  });
}

/* ── Y-axis peso formatter ─────────────────────────────────────────── */
function pesoK(v) {
  if (v === 0) return "0";
  if (v >= 1000) return "₱" + (v / 1000).toFixed(0) + "k";
  return "₱" + String(Math.round(v));
}

/* ── Recharts custom tooltip ───────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) return null;
  const cur  = safeNumber(payload.find((p) => p?.dataKey === "cur")?.value);
  const prev = safeNumber(payload.find((p) => p?.dataKey === "prev")?.value);
  const diff = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
  return (
    <div style={{
      background: "rgba(15,42,67,0.93)", color: "#fff",
      borderRadius: 8, padding: "8px 12px", fontSize: 12, lineHeight: 1.6,
    }}>
      <div style={{ color: "rgba(255,255,255,.65)", marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{peso(cur)}
        {diff !== null && (
          <span style={{ marginLeft: 6, color: diff >= 0 ? "#A7F3D0" : "#FCA5A5" }}>
            {diff >= 0 ? "↑" : "↓"}{Math.abs(diff)}%
          </span>
        )}
      </div>
      {prev > 0 && (
        <div style={{ color: "rgba(255,255,255,.5)", fontSize: 11 }}>
          prev: {peso(prev)}
        </div>
      )}
    </div>
  );
}

/* ── Animated counter ───────────────────────────────────────────────── */
function AnimatedNumber({ value, duration = 650, format = (n) => n }) {
  const [display, setDisplay] = useState(typeof value === "number" ? 0 : value);
  const previous = useRef(typeof value === "number" ? 0 : value);
  const prefersReducedMotion = typeof window !== "undefined"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (prefersReducedMotion || typeof from !== "number" || typeof value !== "number" || from === value) return;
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
  }, [duration, prefersReducedMotion, value]);
  return format(prefersReducedMotion || typeof value !== "number" ? value : display);
}

/* ── Sparkline (60×24, no axes) ────────────────────────────────────── */
function Sparkline({ values, color = "#0891B2" }) {
  const safeValues = Array.isArray(values) ? values.map(safeNumber) : [];
  if (safeValues.length < 2) return null;
  const h = 24, w = 60;
  const min = Math.min(...safeValues), max = Math.max(...safeValues);
  const range = max - min || 1;
  const pts = safeValues.map((v, i) => {
    const x = (i / (safeValues.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
    </svg>
  );
}

/* ── Donut chart (active statuses only) ────────────────────────────── */
const DONUT_SEGS = [
  { key: "Received", label: "Received", color: "#0EA5E9" },
  { key: "Washing",  label: "Washing",  color: "#0D9488" },
  { key: "Paid",     label: "Paid",     color: "#10B981" },
  { key: "Ready",    label: "Ready",    color: "#16797E" },
];
const GAP_DEG = 2.5;

function DonutChart({ counts = {}, activeTotal = 0, releasedCount = 0 }) {
  const [hovered, setHovered] = useState(null);
  const safeCounts = counts && typeof counts === "object" ? counts : {};
  const safeActiveTotal = safeNumber(activeTotal);
  const safeReleasedCount = safeNumber(releasedCount);

  const SZ = 160, CX = SZ / 2, CY = SZ / 2, R = 65;
  const circ = 2 * Math.PI * R;
  const usable = 360 - GAP_DEG * DONUT_SEGS.length;

  const segs = DONUT_SEGS.map((s) => {
    const rawCount = s.key === "Washing"
      ? safeNumber(safeCounts["Washing"]) + safeNumber(safeCounts["Drying"]) + safeNumber(safeCounts["Folding"])
      : s.key === "Ready"
        ? safeNumber(safeCounts["Ready for Pickup"])
        : safeNumber(safeCounts[s.key]);
    return { ...s, count: rawCount, pct: safeActiveTotal > 0 ? rawCount / safeActiveTotal : 0 };
  });

  const slices = segs.map((s, i) => {
    const deg = s.pct * usable;
    const startDeg = segs
      .slice(0, i)
      .reduce((total, segment) => total + segment.pct * usable, 0)
      + i * GAP_DEG - 90;
    return { ...s, deg, startDeg, dashLen: (deg / 360) * circ };
  });

  const hoverSeg = hovered !== null ? slices[hovered] : null;
  const centerNum = hoverSeg ? Math.round(hoverSeg.pct * 100) + "%" : safeActiveTotal;
  const centerSub = hoverSeg ? hoverSeg.label : "active";

  return (
    <div className="ad-donut-wrap">
      <svg width={SZ} height={SZ} viewBox={`0 0 ${SZ} ${SZ}`}
           aria-label={`Order status: ${safeActiveTotal} active orders`} role="img">
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#E6F1F6" strokeWidth="20" />
        {slices.map((s, i) =>
          s.deg > 0.5 ? (
            <circle
              key={s.key}
              cx={CX} cy={CY} r={R}
              fill="none"
              stroke={s.color}
              strokeWidth={hovered === i ? 23 : 20}
              strokeDasharray={`${s.dashLen} ${circ}`}
              transform={`rotate(${s.startDeg} ${CX} ${CY})`}
              strokeLinecap="butt"
              style={{
                transition: "stroke-width 0.15s ease, opacity 0.15s ease",
                cursor: "pointer",
                opacity: hovered === null || hovered === i ? 1 : 0.3,
              }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              tabIndex={0}
              aria-label={`${s.label}: ${s.count} orders, ${Math.round(s.pct * 100)}%`}
            />
          ) : null
        )}
        <text x={CX} y={CY + 2} textAnchor="middle" dominantBaseline="middle"
              fontFamily="Inter,sans-serif" fontSize="28" fontWeight="600" fill="#0F2A43">
          {centerNum}
        </text>
        <text x={CX} y={CY + 24} textAnchor="middle"
              fontFamily="Inter,sans-serif" fontSize="12" fill="#5B7589">
          {centerSub}
        </text>
        {hoverSeg && (
          <text x={CX} y={CY - 18} textAnchor="middle"
                fontFamily="Inter,sans-serif" fontSize="11" fill={hoverSeg.color}>
            {hoverSeg.count} order{hoverSeg.count !== 1 ? "s" : ""}
          </text>
        )}
      </svg>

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

      <div className="ad-released-strip">
        <span>Released</span>
        <span className="ad-released-num">{safeReleasedCount} completed</span>
      </div>
    </div>
  );
}

/* ── Recharts Line + Area chart ─────────────────────────────────────
   - 240px fixed height inside ResponsiveContainer
   - XAxis: label field, 12px tick, #5B7589, no axis line
   - YAxis: pesoK formatter, 4 ticks, no axis line, gridlines #E3EFF5
   - Current period: 2.5px line #0891B2 + 12% area fill
   - Previous period: 1.5px dashed #9FB6C4, only when data exists
   ─────────────────────────────────────────────────────────────────── */
function LineAreaChart({
  data = [],
  hasPrev = false,
  legendLabels = ["Current period", "Previous period"],
}) {
  const noMotion = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chartData = Array.isArray(data) ? data : [];
  const safeLegendLabels = Array.isArray(legendLabels)
    ? legendLabels
    : ["Current period", "Previous period"];

  const axisSx = { fontSize: 12, fill: "#5B7589" };

  return (
    <div className="ad-line-chart-wrap">
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="curFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#0891B2" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#0891B2" stopOpacity={0.01} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="0"
            vertical={false}
            stroke="#E3EFF5"
            strokeWidth={1}
          />

          <XAxis
            dataKey="label"
            tick={axisSx}
            axisLine={false}
            tickLine={false}
            dy={6}
          />

          <YAxis
            tickFormatter={pesoK}
            tick={axisSx}
            axisLine={false}
            tickLine={false}
            tickCount={5}
            width={46}
          />

          <RTooltip content={<ChartTooltip />} />

          {hasPrev && (
            <Area
              type="monotone"
              dataKey="prev"
              stroke="#9FB6C4"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              fill="none"
              dot={false}
              activeDot={false}
              isAnimationActive={!noMotion}
              animationDuration={500}
              name={safeLegendLabels[1] || "Previous period"}
            />
          )}

          <Area
            type="monotone"
            dataKey="cur"
            stroke="#0891B2"
            strokeWidth={2.5}
            fill="url(#curFill)"
            dot={false}
            activeDot={{ r: 5, fill: "#fff", stroke: "#0891B2", strokeWidth: 2.5 }}
            isAnimationActive={!noMotion}
            animationDuration={500}
            name={safeLegendLabels[0] || "Current period"}
          />
        </AreaChart>
      </ResponsiveContainer>

      {hasPrev && (
        <div className="ad-line-legend">
          <span className="ad-line-legend-item">
            <span className="ad-line-swatch solid" aria-hidden="true" />
            {safeLegendLabels[0] || "Current period"}
          </span>
          <span className="ad-line-legend-item">
            <span className="ad-line-swatch dashed" aria-hidden="true" />
            {safeLegendLabels[1] || "Previous period"}
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Customer-initials avatar ───────────────────────────────────────── */
const AVATAR_PALETTE = [
  ["#E2E8F0","#334155"],
  ["#E2E8F0","#475569"],
  ["#D1FAE5","#065F46"],
  ["#FEF0D0","#92400E"],
  ["#FEE2E2","#991B1B"],
];
function initialsOf(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}
function Avatar({ name, index = 0 }) {
  const [bg, fg] = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
  return (
    <span className="ad-row-avatar" style={{ background: bg, color: fg }} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

/* ── Small trend element (only when comparison data exists) ────────── */
function TrendPct({ current, previous }) {
  if (!(previous > 0)) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return null;
  const up = pct > 0;
  return (
    <span className={`ad-sales-tile__trend ${up ? "up" : "down"}`}>
      {up ? "↑" : "↓"} {Math.abs(pct)}%
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════ */

const SERIES_BUILDERS = {
  Daily:   { build: dailySeries,   labels: ["This week", "Last week"] },
  Weekly:  { build: weeklySeries,  labels: ["This 4 weeks", "Previous 4 weeks"] },
  Monthly: { build: monthlySeries, labels: ["This 6 months", "Previous 6 months"] },
};

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [serverLoading, setServerLoading] = useState(true);
  const [serverError, setServerError] = useState("");
  const [period, setPeriod] = useState("Daily");

  const refreshOrders = useCallback(async () => {
    try {
      const result = await getStaffOrders();
      if (!Array.isArray(result)) {
        throw new Error("The order overview response was invalid.");
      }
      setOrders(normalizeOrders(result));
      setServerError("");
    } catch (error) {
      setServerError(error instanceof Error && error.message
        ? error.message
        : "The order overview could not be loaded.");
    } finally {
      setServerLoading(false);
    }
  }, []);
  useLiveRefresh(refreshOrders);

  /* ── Live stats ─────────────────────────────────────────────────── */
  const today = startOfDay(new Date());
  const todayOrders = orders.filter((o) => isSameDay(safeDate(o.createdAt), today));
  const yesterdayOrders = orders.filter((o) =>
    isSameDay(safeDate(o.createdAt), addDays(today, -1))
  );

  const pendingCount = orders.filter((o) => o.status === PENDING).length;
  const readyCount   = orders.filter((o) => o.status === "Ready for Pickup").length;
  const paidToday     = incomeBetween(orders, today, addDays(today, 1));
  const paidYesterday = incomeBetween(orders, addDays(today, -1), today);

  /* Order trend: only when yesterday > 0 and change is meaningful */
  const orderTrendPct = yesterdayOrders.length > 0
    ? Math.round(((todayOrders.length - yesterdayOrders.length) / yesterdayOrders.length) * 100)
    : null;
  const showOrderPill = orderTrendPct !== null && orderTrendPct !== 0;
  const orderNeutral = todayOrders.length === 0
    ? "No orders yet today"
    : yesterdayOrders.length === 0
      ? `${todayOrders.length} order${todayOrders.length !== 1 ? "s" : ""} so far`
      : null;

  /* Sales trend (hero card) */
  const salesTrendPct = paidYesterday > 0
    ? Math.round(((paidToday - paidYesterday) / paidYesterday) * 100)
    : null;
  const showSalesPill = salesTrendPct !== null && salesTrendPct !== 0;
  const salesNeutral = paidToday === 0
    ? "No paid sales yet today"
    : paidYesterday === 0
      ? `${todayOrders.length} order${todayOrders.length !== 1 ? "s" : ""} today`
      : null;

  /* ── Stage counts (all statuses) ─────────────────────────────────── */
  const stageCounts = {};
  FLOW.forEach((s) => { stageCounts[s] = 0; });
  orders.forEach((o) => { if (stageCounts[o.status] !== undefined) stageCounts[o.status]++; });

  const washingCount = (stageCounts["Washing"] || 0)
    + (stageCounts["Drying"] || 0) + (stageCounts["Folding"] || 0);
  /* DATA FIX: donut totals count ONLY the four active segments */
  const activeTotal = (stageCounts["Received"] || 0)
    + washingCount
    + (stageCounts["Paid"] || 0)
    + readyCount;
  const releasedCount = stageCounts["Released"] || 0;

  /* ── Chart series (real paid income, joined by slot) ─────────────── */
  const builder = SERIES_BUILDERS[period] || SERIES_BUILDERS.Daily;
  const chartData = builder.build(orders);  // [{ slot, label, cur, prev }]
  const hasPrevData = chartData.some((point) => safeNumber(point?.prev) > 0);

  /* Diagnostic: log first/last item so the date field name is visible */
  if (import.meta.env.DEV && chartData.length > 0) {
    const first = chartData[0], last = chartData[chartData.length - 1];
    console.log("[Dashboard chart] first:", first, "last:", last);
  }

  /* ── Sparkline data (current week daily cur values) ────────────── */
  const dailyData = period === "Daily" ? chartData : dailySeries(orders);
  const sparkData = dailyData.map((p) => p.cur);

  /* ── Summary tiles (real sums + real trends) ────────────────────── */
  const now = new Date();
  const shopNow = shopDateParts(now);
  const monthStart = shopDateStart(shopNow.year, shopNow.month, 1);
  const nextMonthStart = shopDateStart(shopNow.year, shopNow.month + 1, 1);
  const prevMonthStart = shopDateStart(shopNow.year, shopNow.month - 1, 1);

  const weekIncome      = incomeBetween(orders, addDays(today, -6), addDays(today, 1));
  const prevWeekIncome  = incomeBetween(orders, addDays(today, -13), addDays(today, -6));
  const monthIncome     = incomeBetween(orders, monthStart, nextMonthStart);
  const prevMonthIncome = incomeBetween(orders, prevMonthStart, monthStart);

  const SUMMARY_TILES = [
    { label: "Today",      period: "Daily",
      value: peso(paidToday),
      trend: <TrendPct current={paidToday} previous={paidYesterday} /> },
    { label: "This Week",  period: "Weekly",
      value: peso(weekIncome),
      trend: <TrendPct current={weekIncome} previous={prevWeekIncome} /> },
    { label: "This Month", period: "Monthly",
      value: peso(monthIncome),
      trend: <TrendPct current={monthIncome} previous={prevMonthIncome} /> },
  ];

  /* ── Recent orders ──────────────────────────────────────────────── */
  const recent = [...orders]
    .filter((o) => o.status !== REJECTED)
    .sort((a, b) =>
      (safeDate(b.createdAt)?.getTime() ?? 0) - (safeDate(a.createdAt)?.getTime() ?? 0)
    )
    .slice(0, 5);

  // Compact date format: "Nov 28, 3:54 PM"
  function fmtCompactDateTime(iso) {
    if (!iso) return "";
    const d = safeDate(iso);
    if (!d) return "";

    const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const timeStr = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

    return `${dateStr}, ${timeStr}`;
  }

  return (
    <AdminPage
      className="ad-page--dashboard"
      title="Dashboard"
      subtitle="Overview of your laundry shop today."
    >
      {serverLoading && <p className="ad-notice" role="status">Loading live order data…</p>}
      {serverError && <p className="ad-notice error" role="alert">{serverError}</p>}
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
          <div className="ad-stat-card__icon" aria-hidden="true">
            <Icon name="clipboard" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-orders-label">Today's Orders</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-orders-label">
              <AnimatedNumber value={todayOrders.length} />
            </p>
            <div className="ad-stat-card__trend">
              {showOrderPill ? (
                <>
                  <span className={`ad-trend-badge ${orderTrendPct > 0 ? "up" : "down"}`}>
                    {orderTrendPct > 0 ? "↑" : "↓"} {Math.abs(orderTrendPct)}%
                  </span>
                  <span className="ad-trend-muted">vs yesterday</span>
                </>
              ) : (
                <span className="ad-trend-muted">
                  {orderNeutral ?? (pendingCount + " pending approval")}
                </span>
              )}
              <span className="ad-stat-card__spark">
                <Sparkline values={sparkData} color="#0891B2" />
              </span>
            </div>
          </div>
        </article>

        {/* Card 2: Pending Approval */}
        <article className="ad-stat-card ad-dash-entrance" style={{ "--dash-delay": "70ms" }}>
          <div className="ad-stat-card__icon" aria-hidden="true">
            <Icon name="bell" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-pending-label">Pending Approval</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-pending-label">
              <AnimatedNumber value={pendingCount} />
            </p>
            <div className="ad-stat-card__trend">
              <span className="ad-trend-muted">
                {pendingCount > 0 ? "Need your action" : "All clear"}
              </span>
            </div>
          </div>
        </article>

        {/* Card 3: Ready for Pickup */}
        <article className="ad-stat-card ad-dash-entrance" style={{ "--dash-delay": "140ms" }}>
          <div className="ad-stat-card__icon" aria-hidden="true">
            <Icon name="package" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-ready-label">Ready for Pickup</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-ready-label">
              <AnimatedNumber value={readyCount} />
            </p>
            <div className="ad-stat-card__trend">
              <span className="ad-trend-muted">
                Awaiting customer
              </span>
            </div>
          </div>
        </article>

        {/* Card 4: Today's Sales — hero */}
        <article className="ad-stat-card ad-stat-card--hero ad-dash-entrance" style={{ "--dash-delay": "210ms" }}>
          <div className="ad-stat-card__icon" aria-hidden="true">
            <Icon name="peso" size={24} />
          </div>
          <div className="ad-stat-card__body">
            <p className="ad-stat-card__label" id="stat-sales-label">Today's Sales</p>
            <p className="ad-stat-card__number" aria-labelledby="stat-sales-label">
              <AnimatedNumber value={paidToday} format={peso} />
            </p>
            <div className="ad-stat-card__trend">
              {showSalesPill ? (
                <>
                  <span className="ad-trend-badge hero-up">
                    {salesTrendPct > 0 ? "↑" : "↓"} {Math.abs(salesTrendPct)}%
                  </span>
                  <span className="ad-trend-muted">
                    vs yesterday
                  </span>
                </>
              ) : (
                <span className="ad-trend-muted">
                  {salesNeutral ?? (todayOrders.length + " orders today")}
                </span>
              )}
              <span className="ad-stat-card__spark">
                <Sparkline values={sparkData} color="#0F766E" />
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
              {Object.keys(SERIES_BUILDERS).map((p) => (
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
              <div key={t.label}
                   className={`ad-sales-tile${period === t.period ? " is-active" : ""}`}>
                <span className="ad-sales-tile__label">{t.label}</span>
                <span className="ad-sales-tile__value">{t.value}</span>
                {t.trend}
              </div>
            ))}
          </div>

          {/* Line + area chart */}
          <LineAreaChart
            data={chartData}
            hasPrev={hasPrevData}
            legendLabels={builder.labels}
          />
        </section>

      </div>

      {/* ── Recent Orders ─────────────────────────────────────────── */}
      <section className="ad-card ad-dash-entrance ad-dash-recent-orders-card" style={{ marginTop: 16, "--dash-delay": "420ms" }}>
        <div className="ad-dash-recent-header">
          <h2 className="ad-dash-recent-title">Recent orders</h2>
          <Link to="/admin/orders" className="ad-dash-recent-link">
            See all
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="ad-muted" style={{ marginTop: 10, fontSize: 14 }}>No orders yet.</p>
        ) : (
          <div className="ad-dash-recent-list">
            {recent.map((o, idx) => {
              const [avBg, avFg] = AVATAR_PALETTE[idx % AVATAR_PALETTE.length];
              const statusTone =
                o.status === PENDING            ? "amber"  :
                o.status === REJECTED           ? "red"    :
                o.status === "Ready for Pickup" ? "teal"   :
                o.status === "Received"         ? "sky"    :
                o.status === "Paid" || o.status === "Released" ? "green" : "teal";

              return (
                <Link
                  key={o.id}
                  to={"/admin/orders/" + o.id}
                  className="ad-dash-recent-row"
                >
                  {/* Avatar */}
                  <span
                    className="ad-dash-recent-avatar"
                    style={{ background: avBg, color: avFg }}
                    aria-hidden="true"
                  >
                    {initialsOf(o.customer)}
                  </span>

                  {/* Order ID */}
                  <span className="ad-dash-recent-order-id">#{o.id}</span>

                  {/* Customer & Time */}
                  <span className="ad-dash-recent-customer">
                    <span className="ad-dash-recent-name">{o.customer}</span>
                    <span className="ad-dash-recent-time">{fmtCompactDateTime(o.createdAt)}</span>
                  </span>

                  {/* Status */}
                  <span className={`ad-dash-recent-status tone-${statusTone}`}>
                    <span className="ad-dash-recent-status-dot" aria-hidden="true" />
                    {o.status}
                  </span>

                  {/* Price */}
                  <span className="ad-dash-recent-price">{peso(o.total)}</span>

                  {/* Chevron */}
                  <span className="ad-dash-recent-chevron" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

    </AdminPage>
  );
}
