import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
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

export default function Dashboard({ orders = [], setSelected }) {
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
  const paymentDue = orders
    .filter(order => order.status === 'Weighed' && order.payment?.state !== 'paid')
    .reduce((total, order) => total + Number(order.total || 0), 0);
  const [queueFilter, setQueueFilter] = useState('today');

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

  const peakHour = period.hourBuckets.reduce(
    (peak, bucket) => bucket.count > peak.count ? bucket : peak,
    period.hourBuckets[0],
  );
  const queueOrders = (queueFilter === 'today'
    ? todayOrders
    : queueFilter === 'payment'
      ? orders.filter(order => order.status === 'Weighed' && order.payment?.state !== 'paid')
      : orders.filter(order => order.status === 'Ready for Pickup' && order.payment?.state === 'paid'))
    .slice()
    .sort((a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0));

  const metrics = [
    {
      label: 'Orders Today',
      value: todayOrders.length,
      badge: todayOrders.length ? `${todayOrders.length} today` : 'No orders',
      helper: 'Bookings created today',
      icon: 'package',
      color: 'teal',
      badgeTone: 'blue',
    },
    {
      label: 'In Progress',
      value: inProgress,
      badge: inProgress ? `${inProgress} active` : 'All clear',
      helper: 'Orders moving through service',
      icon: 'clock',
      color: 'blue',
      badgeTone: inProgress ? 'blue' : 'muted',
    },
    {
      label: 'Ready for Pickup',
      value: ready,
      badge: ready ? `${ready} to collect` : 'Racks clear',
      helper: 'Awaiting customer collection',
      icon: 'check',
      color: 'green',
      badgeTone: 'green',
    },
    {
      label: 'Awaiting Payment',
      value: awaitingPayment,
      badge: paymentDue ? `₱${paymentDue.toFixed(2)} due` : 'All settled',
      helper: 'Weighed orders to confirm',
      icon: 'cash',
      color: 'gold',
      badgeTone: paymentDue ? 'gold' : 'muted',
    },
  ];

  return (
    <section className="st-page st-dashboard">
      <div className="st-dashboard-toolbar">
        <span
          className="st-dashboard-caption"
          data-range={range === 'today' ? "today's live activity" : range === '7days' ? 'last 7 days' : 'last 30 days'}
        >
          Orders and service activity
        </span>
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
            <div className="st-metric-top">
              <div className="st-metric-copy">
                <span>{metric.label}</span>
                <div className="st-metric-value-row">
                  <strong><AnimatedCount value={metric.value} /></strong>
                  <small className={`st-metric-badge st-metric-badge--${metric.badgeTone}`}>{metric.badge}</small>
                </div>
              </div>
              <span className={`st-metric-icon st-metric-icon--${metric.color}`} aria-hidden="true">
                <Icon name={metric.icon} size={18} />
              </span>
            </div>
            <small className="st-metric-helper">{metric.helper}</small>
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
                    <Area
                      key={`${item.key}-area`}
                      type="monotone"
                      dataKey={item.key}
                      stroke="none"
                      fill={item.color}
                      fillOpacity={0.1}
                      isAnimationActive={false}
                      tooltipType="none"
                    />
                  ))}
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
            {peakHour.count > 0 && (
              <span className="st-peak-hour">Peak: {peakHour.label} ({peakHour.count})</span>
            )}
          </div>
          <div className="st-chart-body">
            {period.hasOrders ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={period.hourBuckets} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#e4edf0" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 10 }} interval={2} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#718696', fontSize: 11 }} />
                  <Tooltip content={<OrdersTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Orders"
                    fill="#0d9488"
                    background={{ fill: '#f1f5f9', radius: [4, 4, 0, 0] }}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="st-chart-empty">Hourly activity will appear here as shared bookings come in.</p>}
          </div>
        </section>
      </div>

      <section className="st-card st-recent-orders">
        <div className="st-recent-orders-heading">
          <div className="st-recent-orders-title">
            <h2>Recent &amp; Actionable Orders</h2>
            <span>{queueOrders.length} {queueOrders.length === 1 ? 'order' : 'orders'}</span>
          </div>
          <div className="st-recent-orders-filters" role="tablist" aria-label="Filter dashboard orders">
            {[
              { key: 'today', label: 'All Today' },
              { key: 'payment', label: 'Weighed / Payment' },
              { key: 'pickup', label: 'Pickup Queue' },
            ].map(filter => (
              <button
                type="button"
                role="tab"
                aria-selected={queueFilter === filter.key}
                className={queueFilter === filter.key ? 'is-selected' : ''}
                key={filter.key}
                onClick={() => setQueueFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {queueOrders.length ? (
          <div className="st-recent-orders-table-wrap">
            <table className="st-recent-orders-table">
              <thead>
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Service</th>
                  <th scope="col">Weight</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="st-recent-orders-action-heading">Quick Action</th>
                </tr>
              </thead>
              <tbody>
                {queueOrders.slice(0, 6).map(order => {
                  const weight = order.weight ?? order.estWeight;
                  const needsPayment = order.status === 'Weighed' && order.payment?.state !== 'paid';
                  const statusClass = String(order.status || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                  return (
                    <tr key={order.id}>
                      <td className="st-recent-orders-id">#{order.id}</td>
                      <td>{order.customer || '—'}</td>
                      <td className="st-recent-orders-service">{order.service || '—'}</td>
                      <td>{weight == null ? '—' : `${Number(weight).toFixed(1)} kg`}</td>
                      <td className="st-recent-orders-amount">₱{Number(order.total || 0).toFixed(2)}</td>
                      <td><span className={`st-recent-orders-status st-recent-orders-status--${statusClass}`}>{order.status}</span></td>
                      <td className="st-recent-orders-action">
                        <button type="button" onClick={() => setSelected(order)}>
                          {needsPayment ? 'Confirm Payment' : 'Manage'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="st-recent-orders-empty">
            {queueFilter === 'payment'
              ? 'No weighed orders are awaiting payment.'
              : queueFilter === 'pickup'
                ? 'No paid orders are waiting for pickup.'
                : 'No orders were created today.'}
          </p>
        )}
      </section>
    </section>
  );
}
