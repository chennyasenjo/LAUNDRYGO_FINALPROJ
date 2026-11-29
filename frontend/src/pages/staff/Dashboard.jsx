import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Icon from './Icon';

const ACTIVE_STAGES = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding'];
const SERVICE_COLORS = ['#148b98', '#e3a238', '#4d91d7', '#8667c8'];
const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7days', label: '7 days' },
  { key: '30days', label: '30 days' },
];

function AnimatedCount({ value }) {
  const [count, setCount] = useState(0);
  const displayed = useRef(0);

  useEffect(() => {
    const startValue = displayed.current;
    if (startValue === value) return undefined;

    let frame;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      frame = requestAnimationFrame(() => {
        displayed.current = value;
        setCount(value);
      });
      return () => cancelAnimationFrame(frame);
    }

    const startedAt = performance.now();
    const duration = 650;
    const animate = now => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startValue + (value - startValue) * eased);
      displayed.current = next;
      setCount(next);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{count}</>;
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function hourLabel(hour) {
  const suffix = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 || 12;
  return `${displayHour} ${suffix}`;
}

function OrdersTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const entries = payload.filter(item => Number(item.value) > 0);
  if (!entries.length) return null;

  return (
    <div className="st-chart-tooltip">
      <b>{label}</b>
      {entries.map(item => (
        <span key={item.dataKey} style={{ color: item.color }}>
          {item.name}: {item.value}
        </span>
      ))}
    </div>
  );
}

export default function Dashboard({ orders = [], go, setSelected, openWalkIn }) {
  const [range, setRange] = useState('7days');
  const todayStart = startOfDay(new Date());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);
  const todayOrders = orders.filter(order => {
    const created = parseDate(order.createdAt);
    return created && created >= todayStart && created < todayEnd;
  });
  const inProgress = orders.filter(order => ACTIVE_STAGES.includes(order.status)).length;
  const ready = orders.filter(order => order.status === 'Ready for Pickup').length;
  const awaitingPayment = orders.filter(order =>
    order.status === 'Weighed' && order.payment?.state !== 'paid',
  ).length;
  const attention = orders.filter(order =>
    ['Pending Approval', 'Ready for Pickup'].includes(order.status),
  ).slice(0, 5);

  const period = useMemo(() => {
    const now = new Date();
    const start = startOfDay(now);
    if (range === '7days') start.setDate(start.getDate() - 6);
    if (range === '30days') start.setDate(start.getDate() - 29);
    const filtered = orders.filter(order => {
      const created = parseDate(order.createdAt);
      return created && created >= start && created <= now;
    });

    const totals = new Map();
    filtered.forEach(order => {
      const service = String(order.service || 'Other');
      totals.set(service, (totals.get(service) || 0) + 1);
    });
    const rankedServices = [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([service]) => service);
    const topServices = rankedServices.slice(0, 3);
    const series = [
      ...topServices.map((service, index) => ({
        key: service,
        label: service,
        color: SERVICE_COLORS[index],
      })),
    ];
    if (rankedServices.length > topServices.length) {
      series.push({ key: 'Other', label: 'Other', color: SERVICE_COLORS[3] });
    }

    const bucketCount = range === 'today' ? 14 : range === '7days' ? 7 : 30;
    const data = Array.from({ length: bucketCount }, (_, index) => {
      const date = new Date(start);
      const hour = range === 'today' ? index + 7 : null;
      if (range === 'today') date.setHours(hour, 0, 0, 0);
      else date.setDate(date.getDate() + index);
      return {
        label: range === 'today'
          ? hourLabel(hour)
          : date.toLocaleDateString('en', range === '7days'
            ? { weekday: 'short' }
            : { month: 'short', day: 'numeric' }),
        date,
        ...(range === 'today' ? { hour } : {}),
        ...Object.fromEntries(series.map(item => [item.key, 0])),
      };
    });

    filtered.forEach(order => {
      const created = parseDate(order.createdAt);
      if (!created) return;
      const index = range === 'today'
        ? created.getHours() - 7
        : Math.floor((startOfDay(created) - startOfDay(start)) / 86400000);
      if (index < 0 || index >= data.length) return;
      const service = String(order.service || 'Other');
      const key = topServices.includes(service) ? service : 'Other';
      if (series.some(item => item.key === key)) data[index][key] += 1;
    });

    const hourBuckets = Array.from({ length: 14 }, (_, index) => ({
      label: hourLabel(index + 7),
      hour: index + 7,
      count: 0,
    }));
    filtered.forEach(order => {
      const created = parseDate(order.createdAt);
      const index = created ? created.getHours() - 7 : -1;
      if (index >= 0 && index < hourBuckets.length) hourBuckets[index].count += 1;
    });

    return { data, series, hourBuckets, hasOrders: filtered.length > 0 };
  }, [orders, range]);

  const metrics = [
    { label: 'Orders Today', value: todayOrders.length, helper: 'Bookings created today', icon: 'package', color: 'teal' },
    { label: 'In Progress', value: inProgress, helper: 'Orders moving through service', icon: 'clock', color: 'blue' },
    { label: 'Ready for Pickup', value: ready, helper: 'Awaiting customer collection', icon: 'check', color: 'green' },
    { label: 'Awaiting Payment', value: awaitingPayment, helper: 'Weighed orders to confirm', icon: 'cash', color: 'gold' },
  ];

  return (
    <section className="st-page st-dashboard">
      <header className="st-page-heading">
        <div>
          <p className="st-eyebrow">STAFF WORKSPACE</p>
          <h1>Dashboard</h1>
          <p className="st-muted">Overview of today’s shop operations.</p>
        </div>
        <span className="st-live-indicator"><i aria-hidden="true" />Live updates</span>
      </header>

      <div className="st-dashboard-toolbar">
        <span className="st-dashboard-caption">Orders and service activity</span>
        <div className="st-dashboard-ranges" role="group" aria-label="Chart date range">
          {RANGES.map(item => (
            <button
              type="button"
              key={item.key}
              className={range === item.key ? 'is-selected' : ''}
              aria-pressed={range === item.key}
              onClick={() => setRange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="st-metrics">
        {metrics.map(metric => (
          <article className={`st-card st-metric st-metric--${metric.color}`} key={metric.label}>
            <span>{metric.label}</span>
            <Icon name={metric.icon} size={42} className="st-metric-icon" />
            <strong><AnimatedCount value={metric.value} /></strong>
            <small>{metric.helper}</small>
            <i className="st-metric-accent" aria-hidden="true" />
          </article>
        ))}
      </div>

      <div className="st-dashboard-charts">
        <section className="st-card st-chart-card">
          <div className="st-chart-heading">
            <div>
              <h2>Orders Overview</h2>
              <p>{range === 'today' ? 'Orders by service, by hour' : 'Daily orders by service'}</p>
            </div>
            <div className="st-chart-legend">
              {period.series.map(item => (
                <span key={item.key}><i style={{ backgroundColor: item.color }} />{item.label}</span>
              ))}
            </div>
          </div>
          <div className="st-chart-body">
            {period.hasOrders ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={period.data} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#e4edf0" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 11 }} interval={range === '30days' ? 4 : 0} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 11 }} />
                  <Tooltip content={<OrdersTooltip />} />
                  {period.series.map(item => (
                    <Line
                      key={item.key}
                      type="monotone"
                      dataKey={item.key}
                      name={item.label}
                      stroke={item.color}
                      strokeWidth={2.5}
                      dot={{ r: 3, strokeWidth: 2, fill: '#fff' }}
                      activeDot={{ r: 5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="st-chart-empty">Order activity will appear here as shared bookings come in.</p>}
          </div>
        </section>

        <section className="st-card st-chart-card">
          <div className="st-chart-heading">
            <div><h2>Orders by Hour</h2><p>Order creation time in this range</p></div>
          </div>
          <div className="st-chart-body">
            {period.hasOrders ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={period.hourBuckets} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#e4edf0" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 10 }} interval={2} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 11 }} />
                  <Tooltip content={<OrdersTooltip />} />
                  <Bar dataKey="count" name="Orders" fill="#1598a6" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="st-chart-empty">Hourly activity will appear here as shared bookings come in.</p>}
          </div>
        </section>
      </div>

      <section className="st-card st-quick-actions" aria-label="Quick actions">
        <div className="st-section-heading"><h2>Quick actions</h2></div>
        <div className="st-action-grid">
          <button type="button" className="st-action-card" onClick={openWalkIn}>
            <Icon name="plus" size={19} /><span><b>New walk-in</b><small>Create a counter order</small></span>
          </button>
          <button type="button" className="st-action-card" onClick={() => go('scan')}>
            <Icon name="scan" size={19} /><span><b>Scan pickup</b><small>Verify a customer QR code</small></span>
          </button>
          <button type="button" className="st-action-card" onClick={() => go('orders')}>
            <Icon name="orders" size={19} /><span><b>View orders</b><small>Search the shared order queue</small></span>
          </button>
        </div>
      </section>

      <section className="st-card st-attention">
        <div className="st-section-heading">
          <div><h2>Needs attention</h2><p className="st-muted">Pending bookings and orders ready for pickup</p></div>
          <button type="button" className="st-link-button" onClick={() => go('orders')}>View all</button>
        </div>
        {attention.length ? (
          <div className="st-attention-list">
            {attention.map(order => (
              <button type="button" className="st-attention-row" key={order.id} onClick={() => setSelected(order)}>
                <span><b>#{order.id}</b><small>{order.customer} · {order.service}</small></span>
                <span className={`st-status st-status--${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
              </button>
            ))}
          </div>
        ) : <p className="st-empty-message">No orders need attention right now.</p>}
      </section>
    </section>
  );
}
