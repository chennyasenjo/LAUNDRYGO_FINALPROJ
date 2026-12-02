import { useEffect, useRef, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  BarChart as RBarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
} from "recharts";
import { AdminPage, Icon, useToastState } from "./AdminUI";
import {
  dayKey, downloadCsv, fmtDateTime, getOwnerReport,
  log, peso, validateDateRange,
} from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX                                     ║
   ║  Reports: income, orders per week, processing     ║
   ║  time, and CSV export                             ║
   ╚═══════════════════════════════════════════════════╝ */

export default function Reports() {
  const [toastEl, toast] = useToastState();
  const [serverReport, setServerReport] = useState(null);
  const [previousServerReport, setPreviousServerReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState("");

  const todayKey  = dayKey(new Date());
  const [form, setForm] = useState(() => ({
    from: daysAgoKey(27), to: todayKey, groupBy: "weekly",
  }));
  const [activePreset, setActivePreset] = useState("Last 28 days");
  const [showDatePopover, setShowDatePopover] = useState(false);
  const [showExportMenu,  setShowExportMenu]  = useState(false);
  const exportRef = useRef(null);
  const popoverRef = useRef(null);
  const [datePopoverStyle, setDatePopoverStyle] = useState({ position: "fixed", top: 100, right: 16, zIndex: 1000 });

  /* Close menus on outside click */
  useEffect(() => {
    function onDown(e) {
      if (exportRef.current  && !exportRef.current.contains(e.target))  setShowExportMenu(false);
      if (popoverRef.current && !popoverRef.current.contains(e.target)) setShowDatePopover(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  /* Close popover on Escape key */
  useEffect(() => {
    if (!showDatePopover) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setShowDatePopover(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showDatePopover]);

  const errors  = useMemo(() => validateDateRange({ from: form.from, to: form.to }), [form.from, form.to]);
  useEffect(() => {
    if (Object.keys(errors).length) return undefined;
    let current = true;
    getOwnerReport(form.from, form.to)
      .then((value) => { if (current) setServerReport(value); })
      .catch((error) => { if (current) { setServerReport(null); setReportError(error.message || "Could not load report data."); } })
      .finally(() => { if (current) setReportLoading(false); });
    return () => { current = false; };
  }, [form.from, form.to, errors]);

  const previousRange = useMemo(() => {
    if (Object.keys(errors).length) return null;
    const start = new Date(`${form.from}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() - 1);
    const previousStart = new Date(end);
    const rangeDays = Math.round((
      Date.UTC(new Date(`${form.to}T00:00:00`).getFullYear(), new Date(`${form.to}T00:00:00`).getMonth(), new Date(`${form.to}T00:00:00`).getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
    ) / 86400000) + 1;
    previousStart.setDate(previousStart.getDate() - rangeDays + 1);
    return { from: dayKey(previousStart), to: dayKey(end) };
  }, [form.from, form.to, errors]);

  useEffect(() => {
    if (!previousRange) return undefined;
    let current = true;
    getOwnerReport(previousRange.from, previousRange.to)
      .then((value) => {
        if (current) setPreviousServerReport({ key: `${previousRange.from}:${previousRange.to}`, value });
      })
      .catch(() => {
        if (current) setPreviousServerReport({ key: `${previousRange.from}:${previousRange.to}`, value: null });
      });
    return () => { current = false; };
  }, [previousRange]);

  const report = useMemo(() => {
    if (Object.keys(errors).length || !serverReport) return null;
    let buckets = serverReport.buckets || [];
    if (form.groupBy === "weekly") {
      const weeks = new Map();
      for (const bucket of buckets) {
        const date = new Date(`${bucket.date}T00:00:00Z`);
        const weekday = (date.getUTCDay() + 6) % 7;
        date.setUTCDate(date.getUTCDate() - weekday);
        const key = date.toISOString().slice(0, 10);
        const current = weeks.get(key) || { key, label: fmtDateShort(key), orders: 0, income: 0, avgHours: null };
        current.orders += bucket.orders;
        current.income += bucket.confirmedIncome;
        weeks.set(key, current);
      }
      buckets = [...weeks.values()];
    } else {
      buckets = buckets.map((bucket) => ({
        key: bucket.date,
        label: fmtDateShort(bucket.date),
        orders: bucket.orders,
        income: bucket.confirmedIncome,
        avgHours: null,
      }));
    }
    return {
      ...serverReport,
      buckets,
      orders: (serverReport.orders || []).map((order) => ({
        id: order.orderCode ?? order.orderId,
        customer: order.customerNameSnapshot ?? "",
        phone: order.customerPhoneSnapshot ?? "",
        service: order.serviceNameSnapshot ?? "",
        weight: order.actualWeightKg ?? order.estimatedWeightKg,
        total: order.orderTotal ?? order.paidAmount ?? 0,
        status: order.status ?? "",
        createdAt: order.createdAt,
        releasedAt: order.releasedAt,
        payment: {
          method: order.preferredPaymentMethod ?? "",
          state: order.paymentStatus === "confirmed" ? "paid" : (order.paymentStatus ?? "unpaid"),
          reference: order.paymentReference ?? "",
        },
      })),
      totals: {
        orders: serverReport.totals.orders,
        income: serverReport.totals.confirmedIncome,
        avgOrder: serverReport.totals.orders ? serverReport.totals.confirmedIncome / serverReport.totals.orders : 0,
        avgHours: serverReport.totals.averageProcessingHours,
      },
    };
  }, [serverReport, form.groupBy, errors]);
  const hasData = !!report && (report.totals.orders > 0 || report.totals.income > 0);
  const previousForRange = previousRange && previousServerReport?.key === `${previousRange.from}:${previousRange.to}`
    ? previousServerReport.value
    : null;
  const previousReport = useMemo(() => {
    if (!previousForRange) return null;
    return {
      totals: {
        orders: previousForRange.totals.orders,
        income: previousForRange.totals.confirmedIncome,
        avgOrder: previousForRange.totals.orders
          ? previousForRange.totals.confirmedIncome / previousForRange.totals.orders
          : 0,
        avgHours: previousForRange.totals.averageProcessingHours,
      },
    };
  }, [previousForRange]);
  const sparkSeries = useMemo(() => {
    if (!report) return null;

    return {
      income: report.buckets.map((bucket) => bucket.income),
      orders: report.buckets.map((bucket) => bucket.orders),
      averageOrder: report.buckets.map((bucket) => bucket.orders ? bucket.income / bucket.orders : null),
      processingTime: report.buckets.map((bucket) => bucket.avgHours),
    };
  }, [report]);

  /* Flag the last (and potentially first) bucket as partial */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  function isBucketPartial(b, idx, all) {
    const lastIdx = all.length - 1;
    if (idx !== lastIdx) return false;
    // Last bucket is partial if the range end is in the future
    const rangeEnd = new Date(form.to + "T23:59:59");
    return rangeEnd >= today;
  }

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (field === "from" || field === "to") {
      setActivePreset(null);
      setReportLoading(true);
      setReportError("");
    }
  };
  const applyPreset = (p) => {
    setForm({ from: p.from(), to: todayKey, groupBy: p.groupBy });
    setReportLoading(true);
    setReportError("");
    setActivePreset(p.label);
    setShowDatePopover(false);
  };

  /* Range label for the date button */
  const rangeLabel = (() => {
    if (!form.from || !form.to) return "Select dates";
    return fmtDateShort(form.from) + " – " + fmtDateShort(form.to);
  })();

  /* Calculate popover position from button */
  const getPopoverStyle = () => {
    if (!popoverRef.current) {
      return { position: 'fixed', top: 100, right: 16, zIndex: 1000 };
    }

    const rect = popoverRef.current.getBoundingClientRect();
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

    if (isMobile) {
      return {
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        borderRadius: '16px 16px 0 0',
      };
    }

    // Desktop: position below button, aligned to right
    return {
      position: 'fixed',
      top: rect.bottom + 8,
      right: Math.max(16, window.innerWidth - rect.right),
      zIndex: 1000,
    };
  };

  /* Export handlers (unchanged logic) */
  function exportSummary() {
    if (!report) return;
    const rows = [
      ["Period","Orders","Income (PHP)","Average processing time (hours)"],
      ...report.buckets.map((b) => [b.label, b.orders, b.income, b.avgHours ?? ""]),
      ["Total", report.totals.orders, report.totals.income, report.totals.avgHours ?? ""],
    ];
    downloadCsv("laundrygo-summary-" + form.from + "-to-" + form.to + ".csv", rows);
    log("Report exported", "Summary", form.from + " to " + form.to);
    toast("Summary exported.");
    setShowExportMenu(false);
  }
  function exportOrders() {
    if (!report) return;
    const rows = [
      ["Order ID","Customer","Mobile","Service","Weight (kg)","Total (PHP)","Status","Payment method","Payment status","Reference","Booked on","Released on"],
      ...report.orders.map((o) => [
        o.id, o.customer, o.phone, o.service, o.weight || "", o.total,
        o.status, o.payment.method, o.payment.state, o.payment.reference,
        fmtDateTime(o.createdAt), o.releasedAt ? fmtDateTime(o.releasedAt) : "",
      ]),
    ];
    downloadCsv("laundrygo-orders-" + form.from + "-to-" + form.to + ".csv", rows);
    log("Report exported", "Orders", form.from + " to " + form.to);
    toast("Orders exported.");
    setShowExportMenu(false);
  }

  return (
    <AdminPage
      title="Reports"
      subtitle="Income, orders and processing time."
      showNotifications={false}
      actions={
        <div className="rp-export-wrap" ref={exportRef}>
          <button
            type="button"
            className="ad-btn primary"
            disabled={!hasData}
            onClick={() => setShowExportMenu((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={showExportMenu}
          >
            <Icon name="download" size={15} /> Export
            <Icon name="chevron" size={13} />
          </button>
          {showExportMenu && (
            <div className="rp-export-menu" role="menu">
              <button role="menuitem" type="button" onClick={exportSummary}>
                Export summary
              </button>
              <button role="menuitem" type="button" onClick={exportOrders}>
                Export orders
              </button>
            </div>
          )}
        </div>
      }
    >
      {/* ── Filter bar ───────────────────────────── */}
      <div className="rp-filter-bar">
        {/* Preset segmented control */}
        <div className="rp-seg-wrap">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={"rp-seg-btn" + (activePreset === p.label ? " is-active" : "")}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Date range popover trigger */}
        <div className="rp-date-wrap" ref={popoverRef}>
          <button
            type="button"
            className={"rp-date-btn" + (showDatePopover ? " is-open" : "")}
            onClick={(e) => {
              e.stopPropagation();
              setDatePopoverStyle(getPopoverStyle());
              setShowDatePopover((v) => !v);
            }}
            aria-haspopup="dialog"
            aria-expanded={showDatePopover}
          >
            <Icon name="calendar" size={14} />
            {rangeLabel}
          </button>
          {showDatePopover && createPortal(
            <>
              <div
                className="rp-date-backdrop"
                onClick={() => setShowDatePopover(false)}
              />
              <div
                className="rp-date-popover-portal"
                role="dialog"
                aria-label="Date range"
                style={datePopoverStyle}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="rp-date-row">
                  <label className="rp-date-label" htmlFor="rp-from">From</label>
                  <input
                    id="rp-from"
                    type="date"
                    className="rp-date-input"
                    max={todayKey}
                    value={form.from}
                    onChange={set("from")}
                  />
                </div>
                <div className="rp-date-row">
                  <label className="rp-date-label" htmlFor="rp-to">To</label>
                  <input
                    id="rp-to"
                    type="date"
                    className="rp-date-input"
                    max={todayKey}
                    value={form.to}
                    onChange={set("to")}
                  />
                </div>
                {errors.from && <p className="ad-error">{errors.from}</p>}
                {errors.to   && <p className="ad-error">{errors.to}</p>}
              </div>
            </>,
            document.body
          )}
        </div>

        {/* Show-by segmented control */}
        <div className="rp-seg-wrap rp-seg-right">
          {[
            { value: "daily",  label: "Day" },
            { value: "weekly", label: "Week" },
          ].map((g) => (
            <button
              key={g.value}
              type="button"
              className={"rp-seg-btn" + (form.groupBy === g.value ? " is-active" : "")}
              onClick={() => setForm((f) => ({ ...f, groupBy: g.value }))}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Results ──────────────────────────────── */}
      {Object.keys(errors).length ? (
        <p className="ad-hint" style={{ marginTop: 16 }}>Fix the dates above to see the report.</p>
      ) : reportLoading ? (
        <p className="ad-hint" style={{ marginTop: 16 }} role="status">Loading report data…</p>
      ) : reportError ? (
        <p className="ad-error" style={{ marginTop: 16 }} role="alert">{reportError}</p>
      ) : !report ? (
        <p className="ad-hint" style={{ marginTop: 16 }}>No report data available.</p>
      ) : !hasData ? (
        <div className="rp-empty">
          <span className="rp-empty-icon" aria-hidden="true">
            <Icon name="bar-chart" size={28} />
          </span>
          <strong>No orders in this range</strong>
          <p>Try widening the date range to see more data.</p>
          <button
            type="button"
            className="ad-btn ghost small"
            onClick={() => applyPreset(PRESETS.find((p) => p.label === "This month") || PRESETS[0])}
          >
            This month
          </button>
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="rp-kpis" key={`${form.from}-${form.to}-${form.groupBy}`}>
            <div className="rp-kpi rp-kpi-hero">
              <div className="rp-kpi-head">
                <div className="rp-kpi-tile">
                  <Icon name="coin" size={20} />
                </div>
                <span className="rp-kpi-more" aria-hidden="true" />
              </div>
              <div className="rp-kpi-body">
                <span className="rp-kpi-label">Total income</span>
                <strong className="rp-kpi-num">
                  <AnimatedNumber value={report.totals.income} precision={2} format={peso} />
                </strong>
                <div className="rp-kpi-footer">
                  <span className={`rp-kpi-change ${getTrend(report.totals.income, previousReport?.totals.income).tone}`}>
                    {getTrend(report.totals.income, previousReport?.totals.income).label}
                  </span>
                  <MiniSparkline values={sparkSeries?.income} />
                </div>
              </div>
            </div>
            <div className="rp-kpi rp-kpi-purple">
              <div className="rp-kpi-head">
                <div className="rp-kpi-tile">
                  <Icon name="clipboard" size={20} />
                </div>
                <span className="rp-kpi-more" aria-hidden="true" />
              </div>
              <div className="rp-kpi-body">
                <span className="rp-kpi-label">Orders</span>
                <strong className="rp-kpi-num">
                  <AnimatedNumber value={report.totals.orders} />
                </strong>
                <div className="rp-kpi-footer">
                  <span className={`rp-kpi-change ${getTrend(report.totals.orders, previousReport?.totals.orders).tone}`}>
                    {getTrend(report.totals.orders, previousReport?.totals.orders).label}
                  </span>
                  <MiniSparkline values={sparkSeries?.orders} />
                </div>
              </div>
            </div>
            <div className="rp-kpi rp-kpi-blue">
              <div className="rp-kpi-head">
                <div className="rp-kpi-tile">
                  <Icon name="receipt" size={20} />
                </div>
                <span className="rp-kpi-more" aria-hidden="true" />
              </div>
              <div className="rp-kpi-body">
                <span className="rp-kpi-label">Average order</span>
                <strong className="rp-kpi-num">
                  <AnimatedNumber value={report.totals.avgOrder} precision={2} format={peso} />
                </strong>
                <div className="rp-kpi-footer">
                  <span className={`rp-kpi-change ${getTrend(report.totals.avgOrder, previousReport?.totals.avgOrder).tone}`}>
                    {getTrend(report.totals.avgOrder, previousReport?.totals.avgOrder).label}
                  </span>
                  <MiniSparkline values={sparkSeries?.averageOrder} />
                </div>
              </div>
            </div>
            <div className="rp-kpi rp-kpi-amber">
              <div className="rp-kpi-head">
                <div className="rp-kpi-tile">
                  <Icon name="hourglass" size={20} />
                </div>
                <span className="rp-kpi-more" aria-hidden="true" />
              </div>
              <div className="rp-kpi-body">
                <span className="rp-kpi-label">Avg processing time</span>
                <strong className="rp-kpi-num">
                  {report.totals.avgHours === null
                    ? "—"
                    : <AnimatedNumber value={report.totals.avgHours} precision={1} format={fmtHours} />}
                </strong>
                <div className="rp-kpi-footer">
                  <span className={`rp-kpi-change ${getTrend(report.totals.avgHours, previousReport?.totals.avgHours, true).tone}`}>
                    {getTrend(report.totals.avgHours, previousReport?.totals.avgHours, true).label}
                  </span>
                  <MiniSparkline values={sparkSeries?.processingTime} />
                </div>
                <span className="rp-kpi-note">Accepted to released</span>
              </div>
            </div>
          </div>

          {/* Charts side by side */}
          <div className="rp-charts">
            <BarChart
              title={form.groupBy === "weekly" ? "Income per week" : "Income per day"}
              buckets={report.buckets}
              valueOf={(b) => b.income}
              format={compactPeso}
              isPartial={isBucketPartial}
            />
            <BarChart
              title={form.groupBy === "weekly" ? "Orders per week" : "Orders per day"}
              buckets={report.buckets}
              valueOf={(b) => b.orders}
              format={String}
              isPartial={isBucketPartial}
            />
          </div>

          {/* Summary table */}
          <div className="rp-table-card" style={{ marginTop: 16 }}>
            <div className="rp-table-scroll">
              <table className="rp-table ptbl-table" aria-label="Report summary">
                <thead>
                  <tr>
                    <th scope="col">Period</th>
                    <th scope="col" className="rp-num">Orders</th>
                    <th scope="col">Income</th>
                    <th scope="col" className="rp-num">Avg. time</th>
                  </tr>
                </thead>
                <tbody>
                  {[...report.buckets].reverse().map((b, ri) => {
                    const partial = isBucketPartial(b, report.buckets.length - 1 - ri, report.buckets);
                    const maxInc = Math.max(...report.buckets.map((x) => x.income), 1);
                    const barW   = report.totals.income > 0 ? (b.income / maxInc) * 100 : 0;
                    return (
                      <tr key={b.key} className="rp-row">
                        <td className="rp-cell-period">
                          <span>{b.label}{partial ? " *" : ""}</span>
                          {partial && <span className="rp-inprogress-pill">in progress</span>}
                        </td>
                        <td className="rp-num">{b.orders}</td>
                        <td>
                          <div className="rp-income-cell">
                            <span className="rp-income-val">{peso(b.income)}</span>
                            <div className="rp-income-bar-track" aria-hidden="true">
                              <div className="rp-income-bar" style={{ width: barW + "%" }} />
                            </div>
                          </div>
                        </td>
                        <td className="rp-num">{fmtHours(b.avgHours)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="rp-total-row">
                    <td><strong>Total</strong></td>
                    <td className="rp-num"><strong>{report.totals.orders}</strong></td>
                    <td><strong>{peso(report.totals.income)}</strong></td>
                    <td className="rp-num"><strong>{fmtHours(report.totals.avgHours)}</strong></td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {report.buckets.some((b, i, a) => isBucketPartial(b, i, a)) && (
              <p className="rp-footnote">* Week in progress. Totals so far.</p>
            )}
          </div>
        </>
      )}

      {toastEl}
    </AdminPage>
  );
}

function AnimatedNumber({ value, duration = 700, precision = 0, format = (number) => number.toLocaleString() }) {
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const prefersReducedMotion = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (prefersReducedMotion) {
      displayRef.current = value;
      return;
    }

    const from = displayRef.current;
    if (from === value) return;

    const scale = 10 ** precision;
    const started = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min((now - started) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const next = Math.round((from + (value - from) * eased) * scale) / scale;
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        displayRef.current = value;
        setDisplay(value);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, precision, prefersReducedMotion, value]);

  return format(prefersReducedMotion ? value : display);
}

function MiniSparkline({ values }) {
  const points = values?.filter((value) => Number.isFinite(value)) || [];
  if (points.length < 2) return null;

  const width = 72;
  const height = 28;
  const min = Math.min(...points);
  const range = Math.max(...points) - min;
  const coordinates = points.map((value, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = range
      ? height - ((value - min) / range) * (height - 6) - 3
      : height / 2;
    return `${x},${y}`;
  });

  return (
    <svg className="rp-kpi-spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline points={coordinates.join(" ")} />
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════
   BAR CHART — fixed height, smart grouping, no overlap
   ═══════════════════════════════════════════════════════ */
function BarChart({ title, buckets, valueOf, format, isPartial }) {
  const [hovered, setHovered] = useState(null);
  const noMotion = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const values = buckets.map(valueOf);
  const hasAny = values.some((v) => v > 0);

  // Smart grouping: limit to 7-14 bars
  const getGroupedData = () => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const targetBars = isMobile ? 7 : 14;

    if (buckets.length <= targetBars) {
      return buckets.map((b, i) => ({
        ...b,
        value: valueOf(b),
        isLast: i === buckets.length - 1,
        originalIndex: i,
      }));
    }

    // Group into chunks
    const groupSize = Math.ceil(buckets.length / targetBars);
    const grouped = [];

    for (let i = 0; i < buckets.length; i += groupSize) {
      const chunk = buckets.slice(i, Math.min(i + groupSize, buckets.length));
      const totalValue = chunk.reduce((sum, b) => sum + valueOf(b), 0);

      // Short label: just first item's short date
      let shortLabel = chunk[0].label;
      if (shortLabel.includes('*')) {
        shortLabel = shortLabel.replace(/\s*\*.*$/, '');
      }
      if (shortLabel.includes('(')) {
        shortLabel = shortLabel.split('(')[0].trim();
      }
      // Extract just month + day if possible
      const dateMatch = shortLabel.match(/([A-Za-z]{3})\s+(\d+)/);
      if (dateMatch) {
        shortLabel = `${dateMatch[1]} ${dateMatch[2]}`;
      }

      grouped.push({
        key: `group-${i}`,
        label: shortLabel,
        fullLabel: chunk.length > 1
          ? `${chunk[0].label} - ${chunk[chunk.length - 1].label}`
          : chunk[0].label,
        value: totalValue,
        isLast: i + groupSize >= buckets.length,
        isPartialGroup: chunk.some((b) => isPartial(b, buckets.indexOf(b), buckets)),
        originalIndex: i,
      });
    }

    return grouped;
  };

  const displayData = getGroupedData();

  // No data state
  if (!hasAny) {
    return (
      <section className="rp-chart-card">
        <h3 className="rp-chart-title">{title}</h3>
        <div style={{
          height: 260,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#7A929B',
          fontSize: 14,
        }}>
          No data for this period
        </div>
      </section>
    );
  }

  const isRevenueChart = title.toLowerCase().includes('income') || title.toLowerCase().includes('revenue');

  return (
    <section className="rp-chart-card">
      <h3 className="rp-chart-title">{title}</h3>

      <div style={{ height: 260, width: '100%', position: 'relative' }}>
        <ResponsiveContainer width="100%" height={260}>
          <RBarChart
            data={displayData}
            margin={{ top: 16, right: 16, left: 0, bottom: 8 }}
            barGap={4}
          >
            <CartesianGrid
              strokeDasharray="0"
              vertical={false}
              stroke="#E3EFF5"
              strokeWidth={1}
            />

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#7A929B' }}
              interval="preserveStartEnd"
              minTickGap={16}
              angle={0}
            />

            <YAxis
              tickFormatter={format}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#7A929B' }}
              tickCount={5}
              width={48}
            />

            <RTooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const data = payload[0].payload;
                return (
                  <div style={{
                    background: 'rgba(15, 42, 67, 0.95)',
                    color: '#fff',
                    borderRadius: 8,
                    padding: '10px 14px',
                    fontSize: 13,
                    lineHeight: 1.6,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  }}>
                    <div style={{ color: 'rgba(255,255,255,0.7)', marginBottom: 4, fontSize: 12 }}>
                      {data.fullLabel || data.label}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>
                      {format(data.value)}
                    </div>
                    {data.isPartialGroup && (
                      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 }}>
                        In progress
                      </div>
                    )}
                  </div>
                );
              }}
              cursor={{ fill: 'rgba(14, 159, 180, 0.08)' }}
            />

            <Bar
              dataKey="value"
              maxBarSize={28}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!noMotion}
              animationDuration={500}
              onMouseEnter={(data, index) => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            >
              {displayData.map((entry, index) => {
                const isLast = entry.isLast;
                const isHovered = hovered === index;
                const baseColor = isRevenueChart ? '#0891B2' : '#16797E';
                const lightColor = isRevenueChart ? '#CFF0F7' : '#CCFBF1';
                const fillColor = isLast ? baseColor : lightColor;

                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={isHovered ? darken(fillColor) : fillColor}
                  />
                );
              })}
            </Bar>
          </RBarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   PART 2 — REPORT HELPERS
   ═══════════════════════════════════════════════════════ */

function daysAgoKey(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
}

function fmtDateShort(isoKey) {
  if (!isoKey) return "";
  const d = new Date(isoKey + "T00:00:00");
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

const PRESETS = [
  { label: "Last 7 days",  from: () => daysAgoKey(6),  groupBy: "daily"  },
  { label: "Last 28 days", from: () => daysAgoKey(27), groupBy: "weekly" },
  { label: "This month",   from: () => new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2,"0") + "-01", groupBy: "weekly" },
  { label: "3 months",     from: () => daysAgoKey(89), groupBy: "weekly" },
  { label: "This year",    from: () => new Date().getFullYear() + "-01-01", groupBy: "weekly" },
];

function compactPeso(value) {
  return value >= 1000 ? "₱" + (value / 1000).toFixed(1) + "k" : "₱" + Math.round(value);
}

function fmtHours(hours) {
  if (hours === null || hours === undefined) return "—";
  return hours < 48
    ? hours + " hrs"
    : Math.round((hours / 24) * 10) / 10 + " days";
}

function getTrend(current, previous, lowerIsBetter = false) {
  if (current === null || current === undefined) {
    return { label: "No completed orders", tone: "neutral" };
  }
  if (previous === null || previous === undefined) {
    return { label: "No prior data", tone: "neutral" };
  }
  if (previous === 0) {
    return current === 0
      ? { label: "No change", tone: "neutral" }
      : { label: "New this period", tone: lowerIsBetter ? "neutral" : "up" };
  }

  const change = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(change) < 0.05) return { label: "No change", tone: "neutral" };

  const wentUp = change > 0;
  const isPositive = lowerIsBetter ? !wentUp : wentUp;
  return {
    label: `${wentUp ? "↑" : "↓"} ${Math.abs(change).toFixed(1)}% vs prior period`,
    tone: isPositive ? "up" : "down",
  };
}

/** Slightly darken a hex color for hover state */
function darken(hex) {
  const n = parseInt(hex.replace("#",""), 16);
  const r = Math.max(0, (n >> 16) - 20);
  const g = Math.max(0, ((n >> 8) & 0xff) - 20);
  const b = Math.max(0, (n & 0xff) - 20);
  return "#" + [r,g,b].map((c) => c.toString(16).padStart(2,"0")).join("");
}
