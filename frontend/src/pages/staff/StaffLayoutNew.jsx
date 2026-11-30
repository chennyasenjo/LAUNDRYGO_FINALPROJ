/**
 * StaffLayoutNew.jsx  –  Staff portal shell
 *
 * - Reads/writes through adminService (shared localStorage keys).
 * - useAdminStore subscribes to "lg-admin-change" AND "storage" so
 *   changes from the admin tab or customer tab are picked up instantly.
 * - Every order mutation calls the matching adminService function so the
 *   audit log and customer tracking stay in sync.
 * - Walk-in booking is re-enabled.
 * - Mobile sidebar drawer is wired.
 * - Notification unread count uses `n.read === false` (service field).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import '../../styles/portal.css';
import '../../styles/staff.css';
import {
  acceptOrder, advanceOrder, confirmPayment, currentAccount,
  getNotifications, getOrders, getServices, logout,
  markAllRead, markRead, notify, rejectOrder, recordWeight,
} from '../../services/adminService.js';
import { readCustomersForStaff } from '../../services/authService.js';

import DashboardNew      from './DashboardNew';
import QueueNew          from './QueueNew';
import PickupNew         from './PickupNew';
import CustomersNew      from './CustomersNew';
import MoreNew           from './MoreNew';
import OrderManage       from './OrderManage';
import WalkInBooking     from './WalkInBooking';
import NotificationsNew  from './NotificationsNew';

/* ─── page map ──────────────────────────────────────── */
const PAGES = {
  dashboard:     DashboardNew,
  orders:        QueueNew,
  pickup:        PickupNew,
  customers:     CustomersNew,
  more:          MoreNew,
  notifications: NotificationsNew,
};

const PAGE_TITLES = {
  dashboard:     'Dashboard',
  orders:        'Orders',
  pickup:        'Pickup',
  customers:     'Customers',
  more:          'More',
  notifications: 'Notifications',
};

/* ─── NAV items ─────────────────────────────────────── */
const NAV = [
  { key: 'dashboard',     label: 'Dashboard',  icon: DashIcon },
  { key: 'orders',        label: 'Orders',      icon: OrdersIcon },
  { key: 'pickup',        label: 'Pickup',      icon: PickupIcon },
  { key: 'customers',     label: 'Customers',   icon: UsersIcon },
  { key: 'more',          label: 'More',        icon: MoreIcon },
];

/* ─── Reactive store hook ───────────────────────────── */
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

/* ─── Component ─────────────────────────────────────── */
export default function StaffLayoutNew() {
  const navigate = useNavigate();
  const { section: routeSection } = useParams();
  const section = PAGES[routeSection] ? routeSection : 'dashboard';

  /* Auth guard */
  const me = currentAccount();
  if (!me || (me.role !== 'staff' && me.role !== 'owner')) {
    return <Navigate to="/login" replace />;
  }
  if (!PAGES[routeSection]) return <Navigate to="/staff/dashboard" replace />;

  /* Live data */
  const orders        = useAdminStore(getOrders);
  const services      = useAdminStore(getServices);
  const notifications = useAdminStore(getNotifications);
  const rawCustomers  = useAdminStore(readCustomersForStaff);

  /* Enrich customers with live order counts */
  const customers = rawCustomers.map(c => {
    const co = orders.filter(o => o.phone === c.phone || o.customer === c.name);
    return {
      ...c,
      orderCount:   co.length,
      activeOrders: co.filter(o => !['Released', 'Rejected'].includes(o.status)).length,
    };
  });

  /* UI state */
  const [selected,       setSelected]       = useState(null);
  const [notice,         setNotice]         = useState('');
  const [showWalkIn,     setShowWalkIn]     = useState(false);
  const [walkInCustomer, setWalkInCustomer] = useState(null);
  const [sidebarOpen,    setSidebarOpen]    = useState(false);

  /* Helpers */
  const go = useCallback(key => {
    setSelected(null);
    setSidebarOpen(false);
    navigate(`/staff/${key}`);
  }, [navigate]);

  const flash = useCallback(msg => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  }, []);

  /* ─── Order mutations (all call adminService) ─── */
  const updateOrder = useCallback((id, changes) => {
    let result;
    if (changes.acceptIt) {
      result = acceptOrder(id);
      if (!result.ok) { flash(result.error || 'Could not accept order.'); return result; }
    } else if (changes.rejectIt) {
      result = rejectOrder(id, {
        reason: changes.rejectReason || 'Other',
        note:   changes.rejectNote   || '',
      });
      if (!result.ok) {
        flash(result.error || (result.errors ? Object.values(result.errors).join(' ') : 'Could not reject order.'));
        return result;
      }
    } else if (changes.weightKg !== undefined) {
      result = recordWeight(id, changes.weightKg);
      if (!result.ok) { flash(result.error || 'Invalid weight.'); return result; }
    } else if (changes.confirmPayIt) {
      result = confirmPayment(id, {
        method:    changes.paymentMethod  || 'Cash',
        amount:    String(changes.paymentAmount || 0),
        reference: changes.paymentRef    || '',
      });
      if (!result.ok) {
        flash(result.error || (result.errors ? Object.values(result.errors).join(' ') : 'Could not confirm payment.'));
        return result;
      }
    } else if (changes.advanceIt) {
      result = advanceOrder(id);
      if (!result.ok) { flash(result.error || 'Cannot advance order.'); return result; }
    } else {
      result = advanceOrder(id);
    }
    /* Refresh the open drawer with the latest order state */
    if (selected?.id === id) {
      const updated = getOrders().find(o => o.id === id);
      if (updated) setSelected(updated);
    }
    return result;
  }, [selected, flash]);

  /* ─── Walk-in creation ─── */
  const handleCreateWalkIn = useCallback(formOrder => {
    const svc = services.find(s => s.name === formOrder.service) || services[0] || { pricePerKg: 0 };
    const pricePerKg = svc.pricePerKg || 0;
    const estWeight  = Number(formOrder.weight) || 0;
    const total      = Math.round(estWeight * pricePerKg * 100) / 100;
    const id  = 'WI-' + Date.now().toString(36).toUpperCase();
    const now = new Date().toISOString();

    const newOrder = {
      id,
      customer:    formOrder.name,
      phone:       formOrder.contact || '',
      service:     formOrder.service,
      pricePerKg,
      estWeight,
      weight:      null,
      total,
      status:      'Received',
      rejectReason: '',
      payment: { method: formOrder.paymentMethod || 'Cash', state: 'unpaid', amount: 0, reference: '', paidAt: null },
      createdAt:   now,
      updatedAt:   now,
      receivedAt:  now,
      releasedAt:  null,
      notes:       formOrder.notes || '',
      history: [{ at: now, by: me.name + ' (staff)', text: 'Walk-in order created at counter' }],
    };

    const KEY = 'laundrygo_admin_orders';
    const existing = (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } })();
    const list = Array.isArray(existing) ? existing : getOrders();
    localStorage.setItem(KEY, JSON.stringify([newOrder, ...list]));
    window.dispatchEvent(new Event('lg-admin-change'));

    notify('Walk-in Order', `#${id} for ${formOrder.name} created by ${me.name}.`, '/admin/orders/' + id);
    setShowWalkIn(false);
    setWalkInCustomer(null);
    flash('Walk-in order created.');
    go('orders');
  }, [services, me, flash, go]);

  const openWalkIn = useCallback(customer => {
    setWalkInCustomer(customer || null);
    setShowWalkIn(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      flash(error.message || 'Unable to sign out from the server.');
    }
  }, [flash, navigate]);

  /* Notification field fix: service stores `read` not `unread` */
  const unreadCount = notifications.filter(n => !n.read).length;

  /* Props forwarded to every page */
  const sharedProps = {
    orders, services, customers, notifications,
    unreadCount, go, setSelected, updateOrder, openWalkIn,
    onNotificationRead:  n => markRead(n.id),
    onMarkAllRead:       () => markAllRead(),
    onNewOrderForCustomer: customer => openWalkIn(customer),
    me, flash,
  };

  const Page = PAGES[section];

  /* ─── Render ─────────────────────────────────────── */
  return (
    <div className="st-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="st-overlay" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}

      {/* ── Sidebar ── */}
      <aside className={`st-sidebar${sidebarOpen ? ' st-sidebar--open' : ''}`} aria-label="Staff navigation">
        {/* Brand */}
        <div className="st-brand">
          <div className="st-brand-logo" aria-hidden="true">
            <LogoMark />
          </div>
          <div>
            <div className="st-brand-name">LaundryGo</div>
            <div className="st-brand-sub">Staff Portal</div>
          </div>
        </div>

        {/* Section label */}
        <div className="st-nav-section-label">WORKSPACE</div>

        {/* Nav */}
        <nav className="st-nav" aria-label="Main navigation">
          {NAV.map(item => {
            const active = section === item.key;
            const IconCmp = item.icon;
            const isBell  = item.key === 'notifications';
            return (
              <button
                key={item.key}
                type="button"
                className={`st-nav-item${active ? ' st-nav-item--active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => go(item.key)}
              >
                <span className="st-nav-icon"><IconCmp /></span>
                <span className="st-nav-label">{item.label}</span>
                {isBell && unreadCount > 0 && (
                  <span className="st-nav-badge" aria-label={`${unreadCount} unread`}>{unreadCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="st-sidebar-footer">
          <div className="st-sidebar-me">
            <div className="st-me-avatar" aria-hidden="true">{initials(me.name)}</div>
            <div className="st-me-info">
              <strong>{me.name}</strong>
              <small>{me.role}</small>
            </div>
          </div>
          <button type="button" className="st-logout-btn" onClick={handleSignOut}>
            <LogoutIcon />
            Log out
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="st-main">
        {/* Top bar */}
        <header className="st-topbar">
          {/* Mobile hamburger */}
          <button
            type="button"
            className="st-hamburger"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(o => !o)}
          >
            <HamburgerIcon />
          </button>

          {/* Breadcrumb */}
          <div className="st-breadcrumb" aria-label="Current page">
            <span>Shop Management</span>
            <span className="st-breadcrumb-sep" aria-hidden="true">/</span>
            <span className="st-breadcrumb-current">{PAGE_TITLES[section]}</span>
          </div>

          {/* Right actions */}
          <div className="st-topbar-actions">
            <button
              type="button"
              className="st-topbar-icon-btn"
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
              onClick={() => go('notifications')}
            >
              <BellIcon />
              {unreadCount > 0 && <span className="st-topbar-dot" aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="st-topbar-avatar"
              aria-label="Your profile"
              onClick={() => go('more')}
            >
              {initials(me.name)}
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="st-page-content">
          <Page {...sharedProps} />
        </div>
      </div>

      {/* ── Order drawer ── */}
      {selected && (
        <OrderManage
          order={selected}
          services={services}
          onClose={() => setSelected(null)}
          onUpdate={updateOrder}
          flash={flash}
        />
      )}

      {/* ── Walk-in modal ── */}
      {showWalkIn && (
        <WalkInBooking
          initialCustomer={walkInCustomer}
          services={services}
          onClose={() => { setShowWalkIn(false); setWalkInCustomer(null); }}
          onCreate={handleCreateWalkIn}
        />
      )}

      {/* ── Toast ── */}
      {notice && (
        <div className="st-toast" role="status" aria-live="polite">{notice}</div>
      )}
    </div>
  );
}

/* ─── small helpers ─────────────────────────────────── */
function initials(name = '') {
  const w = name.trim().split(/\s+/);
  if (w.length >= 2) return (w[0][0] + w[1][0]).toUpperCase();
  return (w[0]?.[0] ?? '?').toUpperCase();
}

/* ─── Inline SVG icons (no external dep, no naming conflict) ─── */
function LogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="16" stroke="#CFF0F7" strokeWidth="2.4"/>
      <circle cx="20" cy="20" r="8"  stroke="#CFF0F7" strokeWidth="2.4"/>
      <path d="M13.5 21c2-2.4 4 2.4 6.5 0s4.5-2.4 6.5 0" stroke="#CFF0F7" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="12" cy="10" r="1.2" fill="#CFF0F7"/>
      <circle cx="16" cy="10" r="1.2" fill="#CFF0F7"/>
    </svg>
  );
}
const DashIcon    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>;
const OrdersIcon  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h9l5 5v14a1 1 0 01-1 1H6a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M14 2v5h5M9 12h7M9 16h5"/></svg>;
const PickupIcon  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>;
const UsersIcon   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20v-1a6 6 0 0112 0v1"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4 1.5 4 4"/></svg>;
const MoreIcon    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>;
const BellIcon    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>;
const LogoutIcon  = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const HamburgerIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="3" y1="6"  x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>;
