import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AnimatedIcon from '../../components/AnimatedIcon.jsx';
import { FLOW, peso } from '../../services/adminService.js';
import '../../styles/notifications.css';

const ORDER_ID_PATTERN = /\b(?:LG|WI)-[A-Z0-9-]+\b/i;

function getOrderId(notification) {
  return `${notification.link || ''} ${notification.title || ''} ${notification.text || ''}`
    .match(ORDER_ID_PATTERN)?.[0]?.toUpperCase() || '';
}

function getType(title = '') {
  const value = title.toLowerCase();
  if (value.includes('payment')) return 'payment';
  if (value.includes('ready') || value.includes('released')) return 'completed';
  if (value.includes('delay') || value.includes('correction')) return 'warning';
  return 'order';
}

function getIcon(type) {
  return {
    order: 'package',
    payment: 'wallet',
    completed: 'package-check',
    warning: 'triangle-alert',
  }[type] || 'bell';
}

function getIconColors(type) {
  return {
    order: { bg: '#CFF0F7', color: '#0E7490' },
    payment: { bg: '#FED7AA', color: '#EA580C' },
    completed: { bg: '#D1FAE5', color: '#059669' },
    warning: { bg: '#FEF0D0', color: '#D97706' },
  }[type] || { bg: '#E0F2FE', color: '#0284C7' };
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase() || 'LG';
}

function relativeTime(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function dayGroup(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Earlier';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const elapsedDays = Math.floor((today - day) / 86400000);
  if (elapsedDays <= 0) return 'Today';
  if (elapsedDays === 1) return 'Yesterday';
  return 'Earlier';
}

export default function Notifications({
  notifications = [],
  orders = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  setSelected,
  go,
}) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const items = useMemo(() => notifications.map(notification => {
    const orderId = getOrderId(notification);
    const order = orders.find(item => item.id.toUpperCase() === orderId) || null;
    const needsAction = Boolean(order && (
      order.status === 'Pending Approval'
      || (order.status === 'Weighed' && order.payment?.state !== 'paid')
    ));
    return { ...notification, orderId, order, needsAction, type: getType(notification.title) };
  }), [notifications, orders]);

  const filtered = useMemo(() => items
    .filter(item => filter === 'all'
      || (filter === 'unread' && !item.read)
      || (filter === 'action' && item.needsAction))
    .sort((a, b) => Number(b.needsAction) - Number(a.needsAction)
      || new Date(b.at).getTime() - new Date(a.at).getTime()),
  [items, filter]);

  const grouped = useMemo(() => {
    const groups = { Today: [], Yesterday: [], Earlier: [] };
    filtered.forEach(item => groups[dayGroup(item.at)].push(item));
    return groups;
  }, [filtered]);

  const unreadCount = items.filter(item => !item.read).length;
  const actionCount = items.filter(item => item.needsAction).length;
  const selected = filtered.find(item => item.id === selectedId) || filtered[0] || null;

  function selectNotification(item) {
    setSelectedId(item.id);
    if (!item.read) onMarkNotificationRead?.(item.id);
    if (window.matchMedia('(max-width: 900px)').matches) setMobileDetailOpen(true);
  }

  function openOrder(item) {
    setMobileDetailOpen(false);
    if (item.order) {
      setSelected(item.order);
      return;
    }
    if (item.orderId) {
      navigate(`/staff/orders/${encodeURIComponent(item.orderId)}`);
      return;
    }
    go('orders');
  }

  function markAllRead() {
    onMarkAllNotificationsRead?.();
  }

  return (
    <section className="st-page notif-role-page">
      <header className="st-page-heading notif-role-heading">
        <div>
          <p className="st-eyebrow">STAFF UPDATES</p>
          <h1>Notifications</h1>
          <p className="st-muted">{unreadCount} unread, {actionCount} need action</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="notif-mark-all" onClick={markAllRead}>
            Mark all as read
          </button>
        )}
      </header>

      <div className="notif-tabs" role="tablist" aria-label="Filter notifications">
        {[
          { key: 'all', label: 'All', count: items.length },
          { key: 'unread', label: 'Unread', count: unreadCount },
          { key: 'action', label: 'Needs action', count: actionCount },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={filter === tab.key}
            className={`notif-tab${filter === tab.key ? ' active' : ''}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}<span className="notif-tab-badge">{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="notif-layout">
        <div className="notif-list-panel">
          {filtered.length === 0 ? (
            <div className="notif-empty">
              <AnimatedIcon name="bell" size={32} className="notif-empty-icon" />
              <p className="notif-empty-text">No notifications</p>
            </div>
          ) : (
            Object.entries(grouped).map(([group, groupItems]) => groupItems.length > 0 && (
              <div key={group} className="notif-group">
                <div className="notif-group-label">{group}</div>
                {groupItems.map(item => {
                  const colors = getIconColors(item.type);
                  const isSelected = selected?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`notif-card${isSelected ? ' selected' : ''}${item.needsAction ? ' urgent' : ''}`}
                      onClick={() => selectNotification(item)}
                      aria-pressed={isSelected}
                    >
                      {item.needsAction && <span className="notif-card-accent" />}
                      <span className="notif-card-icon" style={{ background: colors.bg, color: colors.color }}>
                        <AnimatedIcon name={getIcon(item.type)} size={19} />
                      </span>
                      <span className="notif-card-body">
                        <span className="notif-card-title">
                          {!item.read && <span className="notif-unread-dot" />}
                          <span className={item.read ? '' : 'is-unread'}>{item.title}</span>
                        </span>
                        <span className="notif-card-subtitle">
                          {item.order?.customer || item.text}
                          {item.orderId ? ` · #${item.orderId}` : ''}
                        </span>
                      </span>
                      <time className="notif-card-time" dateTime={item.at}>{relativeTime(item.at)}</time>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className={`notif-detail-panel${mobileDetailOpen ? ' mobile-open' : ''}`}>
          {mobileDetailOpen && (
            <button type="button" className="notif-mobile-back" onClick={() => setMobileDetailOpen(false)}>
              <AnimatedIcon name="back" size={18} /> Back to notifications
            </button>
          )}
          {selected ? (
            <StaffNotificationDetail
              notification={selected}
              onOpenOrder={() => openOrder(selected)}
              onMarkRead={() => onMarkNotificationRead?.(selected.id)}
              onClose={() => { setSelectedId(null); setMobileDetailOpen(false); }}
            />
          ) : (
            <div className="notif-detail-empty">
              <AnimatedIcon name="bell" size={42} className="notif-detail-empty-icon" />
              <p>Select a notification to see its details</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StaffNotificationDetail({ notification, onOpenOrder, onMarkRead, onClose }) {
  const order = notification.order;
  const customerName = order?.customer || 'LaundryGo staff update';
  const currentStep = order ? FLOW.indexOf(order.status) : -1;
  const colors = getIconColors(notification.type);

  return (
    <article className="notif-detail">
      <header className="notif-detail-header">
        <div>
          <div className="notif-detail-label">{order ? 'Order' : 'Notification'}</div>
          <div className="notif-detail-order-id">{order ? `#${order.id}` : notification.title}</div>
        </div>
        <div className="notif-detail-header-right">
          <span className={`notif-detail-status tone-${notification.type}`}>
            {order?.status || (notification.read ? 'Read' : 'Unread')}
          </span>
          <button type="button" className="notif-detail-close" aria-label="Close details" onClick={onClose}>
            <AnimatedIcon name="x" size={18} />
          </button>
        </div>
      </header>

      <div className="notif-detail-customer">
        <div className="notif-detail-avatar" style={{ background: colors.bg, color: colors.color }}>
          {initials(customerName)}
        </div>
        <div className="notif-detail-customer-info">
          <div className="notif-detail-customer-name">{customerName}</div>
          <div className="notif-detail-customer-meta">
            {order?.phone || (order ? `LaundryGo order · ${order.status}` : 'Staff notification')}
          </div>
        </div>
        {order?.phone && (
          <a href={`tel:${order.phone}`} className="notif-detail-phone-btn" aria-label={`Call ${customerName}`}>
            <AnimatedIcon name="phone" size={17} />
          </a>
        )}
      </div>

      <div className="notif-detail-tiles">
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Weight</div>
          <div className="notif-detail-tile-value">
            {order?.weight ? `${order.weight} kg` : order?.estWeight ? `~${order.estWeight} kg` : '—'}
          </div>
        </div>
        <div className="notif-detail-tile">
          <div className="notif-detail-tile-label">Service</div>
          <div className="notif-detail-tile-value">{order?.service || notification.type}</div>
        </div>
        <div className="notif-detail-tile total">
          <div className="notif-detail-tile-label">Total</div>
          <div className="notif-detail-tile-value">{order ? peso(order.total || 0) : '—'}</div>
        </div>
      </div>

      {order && currentStep >= 0 && (
        <section className="notif-detail-section">
          <h2 className="notif-detail-section-title">Order progress</h2>
          <div className="notif-detail-tracker">
            {FLOW.map((step, index) => {
              const complete = index < currentStep;
              const current = index === currentStep;
              return (
                <div key={step} className="notif-tracker-step">
                  <div className={`notif-tracker-dot${complete ? ' complete' : current ? ' current' : ''}`}>
                    {complete && <AnimatedIcon name="circle-check" size={15} />}
                  </div>
                  <div className="notif-tracker-label">{step === 'Ready for Pickup' ? 'Ready' : step}</div>
                  {index < FLOW.length - 1 && <div className={`notif-tracker-line${complete ? ' complete' : ''}`} />}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="notif-detail-section">
        <h2 className="notif-detail-section-title">Activity</h2>
        <div className="notif-detail-activity">
          <div className="notif-activity-row">
            <span className="notif-activity-dot" />
            <span className="notif-activity-text">{notification.title} · {relativeTime(notification.at)} ago</span>
          </div>
          <div className="notif-activity-row">
            <span className="notif-activity-dot" />
            <span className="notif-activity-text">{notification.text}</span>
          </div>
        </div>
      </section>

      {notification.needsAction && <div className="notif-detail-chip">Needs action</div>}
      <div className="notif-detail-actions">
        {order && (
          <button type="button" className="notif-action-btn secondary" onClick={onOpenOrder}>
            Open full order
          </button>
        )}
        {!notification.read && (
          <button type="button" className="notif-action-btn primary" onClick={onMarkRead}>
            Mark as read
          </button>
        )}
      </div>
    </article>
  );
}
