import { useMemo, useState } from "react";
import { AdminPage, EmptyState, Field, Icon, useStore, useToastState } from "./AdminUI";
import { buildReport, dayKey, downloadCsv, fmtDateTime, getOrders, log, peso, validateDateRange } from "../../services/adminService";

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 1 — JSX  (what you see on the screen)       ║
   ║  Reports: income, orders per week, processing     ║
   ║  time, and CSV export                             ║
   ╚═══════════════════════════════════════════════════╝ */

export default function Reports() {
  const orders = useStore(getOrders);
  const [toastEl, toast] = useToastState();

  const todayKey = dayKey(new Date());
  const [form, setForm] = useState(() => ({ from: daysAgoKey(27), to: todayKey, groupBy: "weekly" }));

  // Checks the dates every time they change
  const errors = useMemo(() => validateDateRange(form), [form]);
  const report = useMemo(() => (Object.keys(errors).length ? null : buildReport(orders, form)), [orders, form, errors]);
  const hasData = !!report && (report.totals.orders > 0 || report.totals.income > 0);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const applyPreset = (p) => setForm({ from: p.from(), to: todayKey, groupBy: p.groupBy });

  /* ---------- Export ---------- */
  function exportSummary() {
    if (!report) return;
    const rows = [
      ["Period", "Orders", "Income (PHP)", "Average processing time (hours)"],
      ...report.buckets.map((b) => [b.label, b.orders, b.income, b.avgHours === null ? "" : b.avgHours]),
      ["Total", report.totals.orders, report.totals.income, report.totals.avgHours === null ? "" : report.totals.avgHours],
    ];
    downloadCsv("laundrygo-summary-" + form.from + "-to-" + form.to + ".csv", rows);
    log("Report exported", "Summary", form.from + " to " + form.to);
    toast("Summary exported.");
  }

  function exportOrders() {
    if (!report) return;
    const rows = [
      ["Order ID", "Customer", "Mobile", "Service", "Weight (kg)", "Total (PHP)", "Status", "Payment method", "Payment status", "Reference", "Booked on", "Released on"],
      ...report.orders.map((o) => [
        o.id,
        o.customer,
        o.phone,
        o.service,
        o.weight || "",
        o.total,
        o.status,
        o.payment.method,
        o.payment.state,
        o.payment.reference,
        fmtDateTime(o.createdAt),
        o.releasedAt ? fmtDateTime(o.releasedAt) : "",
      ]),
    ];
    downloadCsv("laundrygo-orders-" + form.from + "-to-" + form.to + ".csv", rows);
    log("Report exported", "Orders", form.from + " to " + form.to);
    toast("Orders exported.");
  }

  return (
    <AdminPage
      title="Reports"
      subtitle="Income, orders and processing time."
      actions={
        <>
          <button type="button" className="ad-btn ghost" disabled={!hasData} onClick={exportSummary}>
            <Icon name="download" /> Export summary
          </button>
          <button type="button" className="ad-btn ghost" disabled={!hasData} onClick={exportOrders}>
            <Icon name="download" /> Export orders
          </button>
        </>
      }
    >
      {/* Date range */}
      <section className="ad-card">
        <h2>Choose the dates</h2>
        <div className="ad-range">
          <Field id="rp-from" label="From" type="date" max={todayKey} error={errors.from} value={form.from} onChange={set("from")} />
          <Field id="rp-to" label="To" type="date" max={todayKey} error={errors.to} value={form.to} onChange={set("to")} />
          <div className="full">
            <Field id="rp-group" as="select" label="Show by" value={form.groupBy} onChange={set("groupBy")}>
              <option value="weekly">Week</option>
              <option value="daily">Day</option>
            </Field>
          </div>
        </div>

        <div className="ad-presets">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="ad-chip" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* Results */}
      {!report ? (
        <p className="ad-hint" style={{ marginTop: 16 }}>
          Fix the dates above to see the report.
        </p>
      ) : !hasData ? (
        <div style={{ marginTop: 16 }}>
          <EmptyState title="No data for these dates" text="Try a longer date range." />
        </div>
      ) : (
        <>
          <div className="ad-kpis">
            <Kpi label="Total income" value={peso(report.totals.income)} />
            <Kpi label="Orders" value={report.totals.orders} />
            <Kpi label="Average order" value={peso(report.totals.avgOrder)} />
            <Kpi label="Average processing time" value={fmtHours(report.totals.avgHours)} note="From accepted to released" />
          </div>

          <div className="ad-charts">
            <BarChart title={form.groupBy === "weekly" ? "Income per week" : "Income per day"} buckets={report.buckets} valueOf={(b) => b.income} format={compactPeso} />
            <BarChart title={form.groupBy === "weekly" ? "Orders per week" : "Orders per day"} buckets={report.buckets} valueOf={(b) => b.orders} format={String} alt />
          </div>

          <section className="ad-card ad-table-card" style={{ marginTop: 16 }}>
            <div className="ad-table-wrap">
              <table className="ad-table" style={{ minWidth: 560 }}>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th className="num">Orders</th>
                    <th className="num">Income</th>
                    <th className="num">Avg. processing time</th>
                  </tr>
                </thead>
                <tbody>
                  {report.buckets.map((b) => (
                    <tr key={b.key}>
                      <td>{b.label}</td>
                      <td className="num">{b.orders}</td>
                      <td className="num">{peso(b.income)}</td>
                      <td className="num">{fmtHours(b.avgHours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {toastEl}
    </AdminPage>
  );
}

/* ---------- Small JSX pieces ---------- */

function Kpi({ label, value, note }) {
  return (
    <div className="ad-card ad-stat">
      <span className="ad-stat-label">{label}</span>
      <strong className="ad-stat-value">{value}</strong>
      {note && <span className="ad-stat-note">{note}</span>}
    </div>
  );
}

function BarChart({ title, buckets, valueOf, format, alt }) {
  const max = Math.max(...buckets.map(valueOf), 1);
  return (
    <section className="ad-card">
      <h2>{title}</h2>
      <div className="ad-chart">
        <div className="ad-chart-bars" role="img" aria-label={title}>
          {buckets.map((b) => {
            const value = valueOf(b);
            const height = value ? Math.max((value / max) * 100, 3) : 0;
            return (
              <div className="ad-bar-col" key={b.key} title={b.label + ": " + format(value)}>
                <span className="ad-bar-val">{value ? format(value) : ""}</span>
                <div className="ad-bar-track">
                  <span className={"ad-bar-fill" + (alt ? " alt" : "")} style={{ height: height + "%" }} />
                </div>
                <span className="ad-bar-label">{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ╔═══════════════════════════════════════════════════╗
   ║  PART 2 — LOGIC                                   ║
   ╚═══════════════════════════════════════════════════╝ */

function daysAgoKey(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
}

// Quick date buttons
const PRESETS = [
  { label: "Last 7 days", from: () => daysAgoKey(6), groupBy: "daily" },
  { label: "Last 28 days", from: () => daysAgoKey(27), groupBy: "weekly" },
  { label: "Last 3 months", from: () => daysAgoKey(89), groupBy: "weekly" },
  { label: "This year", from: () => new Date().getFullYear() + "-01-01", groupBy: "weekly" },
];

// 1250 becomes ₱1.3k (short, so it fits above the bar)
function compactPeso(value) {
  return value >= 1000 ? "₱" + (value / 1000).toFixed(1) + "k" : "₱" + Math.round(value);
}

// 30 hours stays "30 hrs". 72 hours becomes "3 days".
function fmtHours(hours) {
  if (hours === null || hours === undefined) return "—";
  return hours < 48 ? hours + " hrs" : Math.round((hours / 24) * 10) / 10 + " days";
}
