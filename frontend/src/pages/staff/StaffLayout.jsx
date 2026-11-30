/**
 * StaffLayout.jsx
 *
 * Shell for every staff page.  All order operations now read/write
 * adminService so the data is shared with the Admin / Owner panel.
 *
 * Status vocabulary (matches adminService FLOW):
 *   "Pending Approval" → new booking, needs accept/reject
 *   "Received"         → accepted, waiting to be weighed
 *   "Weighed"          → weight recorded, payment pending
 *   "Paid"             → payment confirmed
 *   "Washing" / "Drying" / "Folding"
 *   "Ready for Pickup" → ready for customer
 *   "Released"         → handed over (completed)
 *   "Rejected"         → declined
 *
 * The old local useState for orders is REMOVED.  Every order mutation
 * now goes through adminService, which fires the "lg-admin-change" event
 * so both the Admin panel and the Staff panel stay in sync via
 * localStorage.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  acceptOrder,
  advanceOrder,
  confirmPayment,
  currentAccount,
  getNotifications,
  getOrders,
  getServices,
  loginAdmin,
  logout,
  markAllRead,
  markRead,
  notify,
  rejectOrder,
  recordWeight,
} from '../../services/adminService.js';
import { readCustomersForStaff } from '../../services/authService.js';
import Dashboard     from './Dashboard';
import Queue         from './Queue';
import Customers     from './Customers';
import StaffProfile  from './Profile';
import OrderManage   from './OrderManage';
import WalkInBooking from './WalkInBooking';
import Pickup        from './Pickup';
import Notifications from './Notifications';
import Icon          from './Icon';
import '../../styles/staff.css';
import '../../styles/staff-improved.css';
import '../../styles/portal.css';

/* ─── Routing map ───────────────────────────────────── */
const pages = {
  dashboard:     Dashboard,
  orders:        Queue,
  pickup:        Pickup,
  customers:     Customers,
  more:          StaffProfile,
  notifications: Notifications,
};

const pageTitles = {
  dashboard:     'Staff Dashboard',
  orders:        'Laundry Orders',
  pickup:        'Pickup',
  customers:     'Customers',
  more:          'My Profile',
  notifications: 'Notifications',
};

const staffNav = [
  { key: 'dashboard',     label: 'Dashboard',     icon: 'dashboard' },
  { key: 'orders',        label: 'Orders',         icon: 'orders'    },
  { key: 'pickup',        label: 'Pickup',         icon: 'pickup'    },
  { key: 'customers',     label: 'Customers',      icon: 'customers' },
  { key: 'more',          label: 'More',           icon: 'more'      },
];

/* ─── Hook: reactive adminService data ─────────────── */
function useAdminStore(getter) {
  const [value, setValue] = useState(getter);
  const ref = useRef(getter);
  ref.current = getter;
  useEffect(() => {
    const refresh = () => setValue(ref.current());
    window.addEventListener('lg-admin-change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('lg-admin-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return value;
}

/* ─── Main layout ───────────────────────────────────── */
export default function StaffLayout() {
  const navigate     = useNavigate();
  const { section: routeSection } = useParams();
  const section      = pages[routeSection] ? routeSection : 'dashboard';

  /* ── Auth check ── */
  const me = currentAccount();
  if (!me || (me.role !== 'staff' && me.role !== 'owner')) {
    return <Navigate to="/login" replace />;
  }

  /* ── Shared data from adminService ── */
  const orders        = useAdminStore(getOrders);
  const services      = useAdminStore(getServices);
  const notifications = useAdminStore(getNotifications);

  /* ── Customers from authService ── */
  const rawCustomers  = useAdminStore(readCustomersForStaff);

  /* ── Build customer list enriched with order counts ── */
  const customers = React.useMemo(() => {
    return rawCustomers.map(c => {
      const custOrders = orders.filter(o => o.phone === c.phone || o.customer === c.name);
      return {
        ...c,
        orderCount:   custOrders.length,
        activeOrders: custOrders.filter(o => !['Released', 'Rejected'].includes(o.status)).length,
      };
    });
  }, [rawCustomers, orders]);

  /* ── UI state ── */
  const [selected,       setSelected]       = useState(null);
  const [query,          setQuery]          = useState('');
  const [notice,         setNotice]         = useState(null);
  const noticeTimer = useRef(null);
  const [showWalkIn,     setShowWalkIn]     = useState(false);
  const [walkInCustomer, setWalkInCustomer] = useState(null);
  const [scanHistory,    setScanHistory]    = useState([]);
  const [rewards,        setRewards]        = useState({});

  if (!pages[routeSection]) return <Navigate to="/staff/dashboard" replace />;

  const Page = pages[section];
  const go   = useCallback(key => { setSelected(null); navigate(`/staff/${key}`); }, [navigate]);
  const flash = useCallback((message, type = 'success') => {
    window.clearTimeout(noticeTimer.current);
    setNotice({ message, type });
    noticeTimer.current = window.setTimeout(() => setNotice(null), type === 'error' ? 5000 : 3000);
  }, []);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  /* ── Order helpers (write to adminService) ── */

  /**
   * updateOrder — thin wrapper that maps staff UI actions to the right
   * adminService call, so Queue/OrderManage don't need direct imports.
   *
   * Supported change keys (mimics the old in-memory API):
   *   { acceptIt: true }             → acceptOrder
   *   { rejectIt: true, rejectReason, rejectNote } → rejectOrder
   *   { weightKg: number }           → recordWeight
   *   { confirmPayIt: true, paymentMethod, paymentRef } → confirmPayment
   *   { advanceIt: true }            → advanceOrder
   */
  const updateOrder = useCallback((id, changes) => {
    if (changes.acceptIt) {
      const r = acceptOrder(id);
      if (!r.ok) flash(r.error || 'Could not accept this order.', 'error');
      return r;
    }
    if (changes.rejectIt) {
      const form = {
        reason: changes.rejectReason || 'Other',
        note:   changes.rejectNote   || (changes.rejectReason === 'Other' ? changes.rejectReasonText || '' : ''),
      };
      const r = rejectOrder(id, form);
      if (!r.ok) flash(r.error || (r.errors ? Object.values(r.errors).join(' ') : 'Could not reject this order.'), 'error');
      return r;
    }
    if (changes.weightKg !== undefined) {
      const r = recordWeight(id, changes.weightKg);
      if (!r.ok) flash(r.error || 'Invalid weight.', 'error');
      return r;
    }
    if (changes.confirmPayIt) {
      const r = confirmPayment(id, {
        method:    changes.paymentMethod || 'Cash',
        amount:    String(changes.paymentAmount || 0),
        reference: changes.paymentRef    || '',
      });
      if (!r.ok) flash(r.error || (r.errors ? Object.values(r.errors).join(' ') : 'Could not confirm payment.'), 'error');
      return r;
    }
    if (changes.advanceIt) {
      const r = advanceOrder(id);
      if (!r.ok) flash(r.error || 'Cannot advance this order.', 'error');
      return r;
    }
    // Generic advance (legacy path, still used by some components)
    return advanceOrder(id);
  }, [flash]);

  /* ── Walk-in order creation ── */
  const handleCreateWalkIn = useCallback(order => {
    // Build a full admin-service-compatible order and write it directly.
    const svc = services.find(s => s.name === order.service) || services[0] || { pricePerKg: 0 };
    const pricePerKg = svc.pricePerKg || 0;
    const estWeight  = Number(order.weight) || 0;
    const total      = Math.round(estWeight * pricePerKg * 100) / 100;
    const id         = 'LG-' + Date.now().toString(36).toUpperCase();
    const now        = new Date().toISOString();

    const newOrder = {
      id,
      customer:    order.name,
      phone:       order.contact || '',
      service:     order.service,
      pricePerKg,
      estWeight,
      weight:      null,
      total,
      status:      'Received',           // staff accepts immediately at counter
      rejectReason: '',
      payment: {
        method:    order.paymentMethod || 'Cash',
        state:     'unpaid',
        amount:    0,
        reference: '',
        paidAt:    null,
      },
      createdAt:   now,
      updatedAt:   now,
      receivedAt:  now,
      releasedAt:  null,
      notes:       order.notes || '',
      history: [
        { at: now, by: me.name + ' (staff)', text: 'Walk-in order created' },
      ],
    };

    // Write straight to localStorage via the same key adminService uses
    const KEY_ORDERS = 'laundrygo_admin_orders';
    const existing = (() => { try { return JSON.parse(localStorage.getItem(KEY_ORDERS) || 'null'); } catch { return null; } })();
    const list = Array.isArray(existing) ? existing : getOrders();
    localStorage.setItem(KEY_ORDERS, JSON.stringify([newOrder, ...list]));
    window.dispatchEvent(new Event('lg-admin-change'));

    notify('New Walk-in Order', `Walk-in #${id} for ${order.name} was created by ${me.name}.`, '/admin/orders/' + id);
    setShowWalkIn(false);
    setWalkInCustomer(null);
    flash('Walk-in order created.');
    go('orders');
  }, [services, me, flash, go]);

  /* ── QR / pickup scan ── */
  const handleScan = useCallback((code, paymentMethod, confirmPaymentFlag = false) => {
    const normalized = code.trim().replace(/^#/, '').replace(/\/$/, '').split('/').pop().toLowerCase();
    const all        = getOrders();
    const match      = all.find(o => o.id.toLowerCase() === normalized);
    let outcome;

    if (!match) {
      outcome = { result: 'invalid', message: 'This QR code is not linked to a LaundryGo order.' };
    } else if (match.status === 'Released') {
      outcome = { result: 'used', order: match, message: 'This pickup QR has already been used to release the order.' };
    } else if (match.status !== 'Ready for Pickup') {
      outcome = { result: 'not_ready', order: match, message: `Order ${match.id} is currently at stage: ${match.status}.` };
    } else if (match.payment.state !== 'paid' && !confirmPaymentFlag) {
      outcome = { result: 'payment_required', order: match, message: `Collect ₱${match.total} before releasing this order.` };
    } else {
      if (match.payment.state !== 'paid' && confirmPaymentFlag) {
        confirmPayment(match.id, {
          method:    paymentMethod || 'Cash',
          amount:    String(match.total),
          reference: '',
        });
      }
      advanceOrder(match.id); // "Ready for Pickup" → "Released"
      const updated = getOrders().find(o => o.id === match.id);
      outcome = { result: 'valid', order: updated || match, message: `${match.id} released to ${match.customer}.` };
    }

    const entry = {
      id:      String(Date.now()),
      orderId: match?.id,
      name:    match?.customer || 'Unknown QR',
      time:    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      result:  outcome.result,
    };
    setScanHistory(h => [entry, ...h]);
    return outcome;
  }, []);

  /* ── Notifications ── */
  const handleMarkRead    = useCallback(id => markRead(id), []);
  const handleMarkAllRead = useCallback(() => markAllRead(), []);

  /* ── Sign-out ── */
  const handleSignOut = useCallback(() => { logout(); navigate('/login'); }, [navigate]);

  /* ── Reward redemption (local — cosmetic feature) ── */
  const handleClaimReward = useCallback(id => setRewards(r => ({ ...r, [id]: true })), []);

  /* ── Open walk-in modal (optionally pre-filled) ── */
  const openWalkIn = useCallback(customer => {
    setWalkInCustomer(customer || null);
    setShowWalkIn(true);
  }, []);

  const unreadCount  = notifications.filter(n => !n.read).length;
  const pendingCount = orders.filter(o => o.status === 'Pending Approval').length;

  const appClass =
    section === 'notifications' ? 'staff-area-active staff-notifications-active'
    : ['customers', 'orders', 'pickup'].includes(section) ? 'staff-area-active'
    : section === 'more'      ? 'staff-profile-active'
    : section === 'dashboard' ? 'staff-dashboard-active'
    : '';

  /* ── Build staff-notification objects from admin notifications ── */
  const staffNotifications = notifications.map(n => ({
    id:    n.id,
    title: n.title,
    body:  n.text,
    time:  new Date(n.at).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }),
    unread: !n.read,
    icon:  n.link?.includes('payment') ? 'cash' : n.link?.includes('orders') ? 'orders' : 'bell',
    tone:  n.link?.includes('payment') ? 'green' : 'blue',
  }));

  /* ── Shared props ── */
  const sharedProps = {
    orders,
    customers,
    services,
    query,
    setQuery,
    setSelected,
    go,
    openWalkIn,
    updateOrder,
    flash,
    scanHistory,
    onScan:                    handleScan,
    rewards,
    unreadCount,
    onClaimReward:             handleClaimReward,
    onSignOut:                 handleSignOut,
    onNotifications:           () => go('notifications'),
    onProfile:                 () => go('more'),
    unreadCount,
    notifications:             staffNotifications,
    onMarkNotificationRead:    handleMarkRead,
    onMarkAllNotificationsRead: handleMarkAllRead,
    onNewOrderForCustomer:     customer => openWalkIn(customer),
    me,
  };

  return (
    <div className={`staff-app ${appClass}`}>
      {/* ── Sidebar ── */}
      <aside className="staff-sidebar portal-sidebar">
        <div className="staff-brand">
          <span className="brand-mark"><Icon name="brand" size={19} /></span>
          <span><b>LaundryGo</b><small>Shop Management</small></span>
        </div>
        <div className="shop-switch">
          <span className="shop-avatar">LG</span>
          <span><b>Laundry Shop</b><small>Staff workspace</small></span>
          <span className="switch-caret"><Icon name="chevron" size={14} /></span>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {staffNav.map(item => (
            <button
              type="button"
              key={item.key}
              className={section === item.key ? 'active' : ''}
              aria-current={section === item.key ? 'page' : undefined}
              onClick={() => go(item.key)}
            >
              <span className="nav-icon"><Icon name={item.icon} /></span>
              {item.label}
              {item.key === 'orders' && pendingCount > 0 && (
                <i className="nav-count">{pendingCount}</i>
              )}
              {item.key === 'notifications' && unreadCount > 0 && (
                <i className="nav-count">{unreadCount}</i>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="profile-row" onClick={() => go('more')}>
            <span className="profile-avatar"><Icon name="user" size={17} /></span>
            <span>
              <b>{me.name}</b>
              <small>{me.role}</small>
            </span>
            <span className="switch-caret"><Icon name="more" size={16} /></span>
          </button>
          <button
            className="profile-row"
            style={{ color: '#d93a4a', marginTop: 4 }}
            onClick={handleSignOut}
          >
            <span className="profile-avatar"><Icon name="logout" size={17} /></span>
            <span><b>Sign out</b></span>
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="staff-main">
        <header className="staff-topbar">
          <div className="mobile-brand">
            <span className="brand-mark"><Icon name="brand" size={19} /></span>
            <b>LaundryGo</b>
          </div>
          <div className="breadcrumb">
            Shop Management <span>/</span> <b>{pageTitles[section]}</b>
          </div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Help" onClick={() => go('more')}>
              <Icon name="help" size={21} strokeWidth={2} />
            </button>
            <button
              className="icon-button notification-button"
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
              onClick={() => go('notifications')}
            >
              <Icon name="bell" size={21} strokeWidth={2} />
              {unreadCount > 0 && <i className="topbar-badge">{unreadCount}</i>}
            </button>
            <button className="top-profile" onClick={() => go('more')}>
              <span className="profile-avatar"><Icon name="user" size={20} strokeWidth={2} /></span>
              <span>
                <b>{me.name}</b>
                <small>{me.role === 'owner' ? 'Owner' : 'Counter Staff'}</small>
              </span>
              <span><Icon name="chevron" size={15} /></span>
            </button>
          </div>
        </header>

        <div className="staff-content">
          <div className="staff-page-enter" key={section}>
            <Page {...sharedProps} />
          </div>
        </div>

        <nav className="mobile-nav">
          {staffNav.map(item => (
            <button
              type="button"
              key={item.key}
              className={section === item.key ? 'active' : ''}
              aria-current={section === item.key ? 'page' : undefined}
              onClick={() => go(item.key)}
            >
              <span><Icon name={item.icon} size={17} /></span>
              {item.label}
            </button>
          ))}
        </nav>
      </main>

      {/* ── Order detail drawer ── */}
      {selected && (
        <OrderManage
          order={selected}
          services={services}
          onClose={() => setSelected(null)}
          onUpdate={(id, changes) => {
            updateOrder(id, changes);
            const updated = getOrders().find(o => o.id === id);
            if (updated) setSelected(updated);
          }}
          flash={flash}
        />
      )}

      {/* ── Walk-in booking modal ── */}
      {showWalkIn && (
        <WalkInBooking
          initialCustomer={walkInCustomer}
          services={services}
          onClose={() => { setShowWalkIn(false); setWalkInCustomer(null); }}
          onCreate={handleCreateWalkIn}
        />
      )}

      {/* ── Toast notification ── */}
      {notice && (
        <div
          className={`staff-toast ${notice.type}`}
          role={notice.type === 'error' ? 'alert' : 'status'}
          aria-live={notice.type === 'error' ? 'assertive' : 'polite'}
        >
          <span aria-hidden="true">{notice.type === 'error' ? '!' : '✓'}</span>
          <span>{notice.message}</span>
        </div>
      )}
    </div>
  );
}
