import { useMemo, useState } from 'react';
import { FLOW, nextStatus } from '../../services/adminService.js';
import { getServicePicture, Icon as PortalIcon, ServiceThumb } from '../admin/AdminUI.jsx';

const FILTERS = [
  { label: 'All', matches: () => true },
  { label: 'Pending', matches: order => order.status === 'Pending Approval' },
  { label: 'Accepted', matches: order => ['Received', 'Weighed', 'Paid'].includes(order.status) },
  { label: 'Processing', matches: order => ['Washing', 'Drying', 'Folding'].includes(order.status) },
  { label: 'Ready', matches: order => order.status === 'Ready for Pickup' },
  { label: 'Completed', matches: order => order.status === 'Released' },
  { label: 'Rejected', matches: order => order.status === 'Rejected' },
];

const STAGE_STATUSES = new Set(['Paid', 'Washing', 'Drying', 'Folding']);
const PAGE_SIZE = 10;

function timeAgo(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function QueueCard({ order, onOpen, onAdvance, onScan }) {
  const paid = order.payment?.state === 'paid';
  const stageIndex = FLOW.indexOf(order.status);
  const next = nextStatus(order);
  const action = order.status === 'Pending Approval'
    ? { label: 'Review order', run: () => onOpen(order), style: 'primary' }
    : order.status === 'Received'
      ? { label: 'Record weight', run: () => onOpen(order) }
      : order.status === 'Weighed' && !paid
        ? { label: 'Confirm payment', run: () => onOpen(order), style: 'payment' }
        : STAGE_STATUSES.has(order.status) && next
          ? { label: `${next} →`, run: () => onAdvance(order, next) }
          : order.status === 'Ready for Pickup'
            ? order.source === 'walk_in'
              ? { label: 'Release order', run: () => onOpen(order), style: 'primary' }
              : { label: 'Scan to release', run: onScan, style: 'primary' }
            : { label: 'View order', run: () => onOpen(order) };

  return (
    <article
      className={`st-queue-card st-queue-card--${order.status.toLowerCase().replaceAll(' ', '-')}`}
      role="button"
      tabIndex={0}
      aria-label={`Open order details for ${order.id}`}
      onClick={() => onOpen(order)}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(order);
        }
      }}
    >
      <header className="st-queue-card-header">
        <b>#{order.id}</b>
        <span className={`st-status st-status--${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
        <time dateTime={order.updatedAt || order.createdAt}>{timeAgo(order.updatedAt || order.createdAt)}</time>
      </header>

      <div className="st-queue-customer">
        <span className="st-customer-avatar">{order.customer?.trim().charAt(0).toUpperCase() || '?'}</span>
        <div><b>{order.customer}</b><small>{order.phone || 'No phone recorded'}</small></div>
      </div>

      <div className="st-queue-service">
        {getServicePicture(order.service).icon
          ? <ServiceThumb name={order.service} className="st-queue-service-thumb" />
          : <PortalIcon name="package" size={20} scale={1} />}
        <span>{order.service}</span>
        <small>{order.weight ? `${order.weight} kg` : order.estWeight ? `~${order.estWeight} kg (estimate)` : 'Not weighed yet'}</small>
      </div>

      <div className="st-queue-progress" aria-label={`${order.status} stage`}>
        {FLOW.map((stage, index) => (
          <span
            key={stage}
            className={index <= stageIndex ? 'is-complete' : ''}
            title={stage}
          />
        ))}
      </div>

      <footer className="st-queue-card-footer">
        <div className="st-queue-payment">
          <b>₱{Number(order.total || 0).toFixed(2)}</b>
          <span className={paid ? 'is-paid' : order.status === 'Weighed' ? 'is-awaiting' : 'is-unpaid'}>
            {paid ? 'Paid' : order.status === 'Weighed' ? 'Awaiting payment' : 'Not paid'}
          </span>
        </div>
        <button
          type="button"
          className={`st-button st-button--small${action.style ? ` st-button--${action.style}` : ''}`}
          onClick={event => {
            event.stopPropagation();
            action.run();
          }}
        >
          {action.label}
        </button>
      </footer>
    </article>
  );
}

export default function Queue({ orders = [], setSelected, go, updateOrder, flash }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const predicate = FILTERS.find(item => item.label === filter)?.matches || FILTERS[0].matches;
    return orders.filter(order => {
      const state = order.payment?.state || 'unpaid';
      const matchesPayment = paymentFilter === 'all'
        || state === paymentFilter;
      return predicate(order)
        && matchesPayment
        && `${order.id} ${order.customer} ${order.phone || ''} ${order.service}`.toLowerCase().includes(needle);
    }).sort((a, b) => {
      if (sort === 'total') return Number(b.total || 0) - Number(a.total || 0);
      if (sort === 'name') return String(a.customer || '').localeCompare(String(b.customer || ''));
      const difference = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sort === 'newest' ? -difference : difference;
    });
  }, [orders, query, filter, paymentFilter, sort]);
  const visible = filtered.slice(0, limit);

  async function advance(order, target) {
    try {
      const result = await updateOrder(order.id, { advanceIt: true });
      if (result?.ok) flash(`Order moved to ${target}.`);
      else flash(result?.error || 'The order could not be updated.');
    } catch (error) {
      flash(error.message || 'The order could not be updated.');
    }
  }

  function resetLimit() {
    setLimit(PAGE_SIZE);
  }

  return (
    <section className="st-page">
      <div className="st-queue-filters">
        <div className="st-filter-list" role="group" aria-label="Filter orders by status">
          {FILTERS.map(({ label, matches }) => (
            <button type="button" key={label} aria-pressed={filter === label} className={filter === label ? 'is-selected' : ''} onClick={() => { setFilter(label); resetLimit(); }}>
              {label}<span>{orders.filter(matches).length}</span>
            </button>
          ))}
        </div>
        <div className="st-queue-tools">
          <label className="st-search"><span className="st-sr-only">Search orders</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); resetLimit(); }} placeholder="Search order ID, customer or phone" /></label>
          <label className="st-queue-select"><span className="st-sr-only">Filter by payment</span><select value={paymentFilter} onChange={event => { setPaymentFilter(event.target.value); resetLimit(); }}><option value="all">All payments</option><option value="unpaid">Unpaid</option><option value="pending">Awaiting confirmation</option><option value="paid">Paid</option></select></label>
          <label className="st-queue-select"><span className="st-sr-only">Sort orders</span><select value={sort} onChange={event => { setSort(event.target.value); resetLimit(); }}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="total">Highest total</option><option value="name">Customer A–Z</option></select></label>
        </div>
      </div>

      <p className="st-queue-count" aria-live="polite">Showing {visible.length} of {filtered.length} orders</p>
      {visible.length ? (
        <div className="st-queue-grid">
          {visible.map(order => (
            <QueueCard
              key={order.id}
              order={order}
              onOpen={setSelected}
              onAdvance={advance}
              onScan={() => go('scan')}
            />
          ))}
        </div>
      ) : <div className="st-card st-empty-message">No orders match this search and filter.</div>}
      {visible.length < filtered.length && (
        <button type="button" className="st-button st-queue-load-more" onClick={() => setLimit(value => value + PAGE_SIZE)}>
          Show more orders
        </button>
      )}
    </section>
  );
}
