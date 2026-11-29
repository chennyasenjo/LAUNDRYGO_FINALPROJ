import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import '../../styles/portal.css';
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Users,
  MoreHorizontal,
  Bell,
  Search,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { Logo, LogoutButton } from '../../components/shared';
import { colors, layout, typography } from '../../theme/tokens';
import {
  acceptOrder,
  advanceOrder,
  confirmPayment,
  currentAccount,
  getNotifications,
  getOrders,
  getServices,
  logout,
  markAllRead,
  markRead,
  notify,
  rejectOrder,
  recordWeight,
} from '../../services/adminService.js';
import { readCustomersForStaff } from '../../services/authService.js';

// Import new staff pages
import DashboardNew from './DashboardNew';
import QueueNew from './QueueNew';
import PickupNew from './PickupNew';
import CustomersNew from './CustomersNew';
import MoreNew from './MoreNew';

// Import existing components that might still be needed
import OrderManage from './OrderManage';
import WalkInBooking from './WalkInBooking';
import NotificationsNew from './NotificationsNew';

/**
 * StaffLayoutNew
 * 
 * Restyled staff portal using shared design system components.
 * Uses shared Sidebar, Logo, LogoutButton with professional enterprise design.
 */

const pages = {
  dashboard: DashboardNew,
  orders: QueueNew,
  pickup: PickupNew,
  customers: CustomersNew,
  more: MoreNew,
  notifications: NotificationsNew,
};

const pageTitles = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  pickup: 'Pickup',
  customers: 'Customers',
  more: 'More',
  notifications: 'Notifications',
};

// Hook: reactive adminService data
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

export default function StaffLayoutNew() {
  const navigate = useNavigate();
  const { section: routeSection } = useParams();
  const section = pages[routeSection] ? routeSection : 'dashboard';

  // Auth check
  const me = currentAccount();
  if (!me || (me.role !== 'staff' && me.role !== 'owner')) {
    return <Navigate to="/login" replace />;
  }

  // Shared data from adminService
  const orders = useAdminStore(getOrders);
  const services = useAdminStore(getServices);
  const notifications = useAdminStore(getNotifications);
  const rawCustomers = useAdminStore(readCustomersForStaff);

  // Build customer list enriched with order counts
  const customers = rawCustomers.map(c => {
    const custOrders = orders.filter(o => o.phone === c.phone || o.customer === c.name);
    return {
      ...c,
      orderCount: custOrders.length,
      activeOrders: custOrders.filter(o => !['Released', 'Rejected'].includes(o.status)).length,
    };
  });

  // UI state
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInCustomer, setWalkInCustomer] = useState(null);

  if (!pages[routeSection]) return <Navigate to="/staff/dashboard" replace />;

  const Page = pages[section];
  const go = useCallback(key => { setSelected(null); navigate(`/staff/${key}`); }, [navigate]);
  const flash = useCallback(message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }, []);

  // Order helpers
  const updateOrder = useCallback((id, changes) => {
    if (changes.acceptIt) {
      const r = acceptOrder(id);
      if (!r.ok) flash(r.error || 'Could not accept this order.');
      return r;
    }
    if (changes.rejectIt) {
      const form = {
        reason: changes.rejectReason || 'Other',
        note: changes.rejectNote || (changes.rejectReason === 'Other' ? changes.rejectReasonText || '' : ''),
      };
      const r = rejectOrder(id, form);
      if (!r.ok) flash(r.error || (r.errors ? Object.values(r.errors).join(' ') : 'Could not reject this order.'));
      return r;
    }
    if (changes.weightKg !== undefined) {
      const r = recordWeight(id, changes.weightKg);
      if (!r.ok) flash(r.error || 'Invalid weight.');
      return r;
    }
    if (changes.confirmPayIt) {
      const r = confirmPayment(id, {
        method: changes.paymentMethod || 'Cash',
        amount: String(changes.paymentAmount || 0),
        reference: changes.paymentRef || '',
      });
      if (!r.ok) flash(r.error || (r.errors ? Object.values(r.errors).join(' ') : 'Could not confirm payment.'));
      return r;
    }
    if (changes.advanceIt) {
      const r = advanceOrder(id);
      if (!r.ok) flash(r.error || 'Cannot advance this order.');
      return r;
    }
    return advanceOrder(id);
  }, [flash]);

  // Walk-in order creation
  const handleCreateWalkIn = useCallback(order => {
    const svc = services.find(s => s.name === order.service) || services[0] || { pricePerKg: 0 };
    const pricePerKg = svc.pricePerKg || 0;
    const estWeight = Number(order.weight) || 0;
    const total = Math.round(estWeight * pricePerKg * 100) / 100;
    const id = 'LG-' + Date.now().toString(36).toUpperCase();
    const now = new Date().toISOString();

    const newOrder = {
      id,
      customer: order.name,
      phone: order.contact || '',
      service: order.service,
      pricePerKg,
      estWeight,
      weight: null,
      total,
      status: 'Received',
      rejectReason: '',
      payment: {
        method: order.paymentMethod || 'Cash',
        state: 'unpaid',
        amount: 0,
        reference: '',
        paidAt: null,
      },
      createdAt: now,
      updatedAt: now,
      receivedAt: now,
      releasedAt: null,
      notes: order.notes || '',
      history: [
        { at: now, by: me.name + ' (staff)', text: 'Walk-in order created' },
      ],
    };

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

  const openWalkIn = useCallback(customer => {
    setWalkInCustomer(customer || null);
    setShowWalkIn(true);
  }, []);

  const handleSignOut = useCallback(() => {
    logout();
    navigate('/login');
  }, [navigate]);

  const handleNotificationRead = useCallback(notif => {
    markRead(notif.id);
  }, []);

  const handleMarkAllRead = useCallback(() => {
    markAllRead();
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  const sharedProps = {
    orders,
    services,
    customers,
    notifications,
    unreadCount,
    go,
    setSelected,
    updateOrder,
    openWalkIn,
    onNotificationRead: handleNotificationRead,
    onMarkAllRead: handleMarkAllRead,
    onNewOrderForCustomer: customer => openWalkIn(customer),
    me,
  };

  // Get initials for avatar
  const getInitials = (name) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0]?.[0]?.toUpperCase() || '?';
  };

  return (
    <div className="staff-portal-layout">
      <style>{`
        /* Global fluid layout */
        .staff-portal-layout {
          display: flex;
          width: 100%;
          max-width: 100vw;
          overflow-x: hidden;
          background-color: #EEF3F4;
        }
        
        /* Sidebar responsive behavior */
        .staff-sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          z-index: 30;
          display: flex;
          flex-direction: column;
          background: #092A30 !important;
          padding: ${layout.sidebarPadding}px;
          transition: transform 0.3s ease, width 0.3s ease;
        }
        
        /* Desktop: Full sidebar */
        @media (min-width: 1024px) {
          .staff-sidebar {
            width: 240px;
            transform: translateX(0);
          }
          .staff-main-content {
            margin-left: 240px;
            width: calc(100% - 240px);
          }
        }
        
        /* Tablet: Icon-only rail (hidden for now, can implement later) */
        @media (min-width: 768px) and (max-width: 1023px) {
          .staff-sidebar {
            width: 240px;
            transform: translateX(0);
          }
          .staff-main-content {
            margin-left: 240px;
            width: calc(100% - 240px);
          }
        }
        
        /* Mobile: Off-canvas drawer */
        @media (max-width: 767px) {
          .staff-sidebar {
            width: 280px;
            transform: translateX(-100%);
          }
          .staff-sidebar.mobile-open {
            transform: translateX(0);
          }
          .staff-main-content {
            margin-left: 0;
            width: 100%;
          }
          .mobile-overlay {
            display: none;
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            z-index: 29;
          }
          .mobile-overlay.active {
            display: block;
          }
        }
        
        /* Main content area */
        .staff-main-content {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }
        
        /* Top bar */
        .staff-top-bar {
          height: 48px;
          background-color: #FFFFFF;
          border-bottom: 1px solid #E3EFF0;
          border-top: 2px solid #0F5C66;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 clamp(12px, 2vw, 16px);
          gap: 1rem;
          flex-shrink: 0;
        }
        
        /* Hamburger button (mobile only) */
        .mobile-menu-btn {
          display: none;
          width: 32px;
          height: 32px;
          align-items: center;
          justify-content: center;
          border: none;
          background: none;
          color: #132326;
          cursor: pointer;
        }
        
        @media (max-width: 767px) {
          .mobile-menu-btn {
            display: flex;
          }
        }
        
        /* Hide search on mobile/tablet */
        @media (min-width: 1024px) {
          .search-desktop-only {
            display: block !important;
          }
        }
      `}</style>
      {/* Mobile overlay */}
      <div className="mobile-overlay" onClick={() => {/* close sidebar */}} />
      
      {/* Sidebar - Dark Teal */}
      <aside className="staff-sidebar">
        {/* Logo + Subtitle */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ padding: `${layout.logoPadding}px 0 0 ${layout.logoPadding}px` }}>
            <Logo variant="light" to="/staff/dashboard" />
          </div>
          <div 
            style={{
              fontSize: typography.size.section,
              color: '#8FA9AE',
              paddingLeft: `${layout.logoPadding + layout.logoHeight + 8}px`,
              marginTop: '0px',
            }}
          >
            Staff Portal
          </div>
        </div>

        {/* Workspace Switcher - Removed per request */}

        {/* Section Label */}
        <div
          style={{
            fontSize: typography.size.section,
            fontWeight: typography.weight.medium,
            color: '#6F8A90',
            letterSpacing: typography.letterSpacing.section,
            textTransform: 'uppercase',
            marginBottom: '4px',
            paddingLeft: `${layout.sidebarItemPadding}px`,
          }}
        >
          WORKSPACE
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sidebarItemGap}px` }}>
            {[
              { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { key: 'orders', label: 'Orders', icon: ClipboardList },
              { key: 'pickup', label: 'Pickup', icon: Package },
              { key: 'customers', label: 'Customers', icon: Users },
              { key: 'more', label: 'More', icon: MoreHorizontal },
            ].map((item) => {
              const isActive = section === item.key;
              const Icon = item.icon;
              
              return (
                <button
                  key={item.key}
                  onClick={() => go(item.key)}
                  className="relative flex items-center transition-all duration-150"
                  style={{
                    height: `${layout.sidebarItemHeight}px`,
                    padding: `0 ${layout.sidebarItemPadding}px`,
                    fontSize: typography.size.base,
                    fontWeight: typography.weight.medium,
                    color: isActive ? '#FFFFFF' : '#C9D8DB',
                    backgroundColor: isActive ? '#0F5C66' : 'transparent',
                    border: 'none',
                    borderRadius: 0,
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderLeft: isActive ? '2px solid #7FD1D9' : '2px solid transparent',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)';
                      e.currentTarget.style.color = '#FFFFFF';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = '#C9D8DB';
                    }
                  }}
                >
                  <Icon size={16} strokeWidth={1.5} style={{ marginRight: '10px', color: isActive ? '#FFFFFF' : '#8FA9AE' }} aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* User + Logout */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.10)',
            paddingTop: `${layout.sidebarPadding}px`,
          }}
        >
          {/* User info removed per request */}
          
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 transition-all duration-150"
            style={{
              height: `${layout.navItemHeight}px`,
              padding: `0 ${layout.sidebarItemPadding}px`,
              fontSize: typography.size.base,
              fontWeight: typography.weight.medium,
              color: '#C9D8DB',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: 0,
              textAlign: 'left',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
              e.currentTarget.style.color = '#FFFFFF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = '#C9D8DB';
            }}
          >
            <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="staff-main-content">
        {/* Top Bar with brand accent */}
        <div className="staff-top-bar">
          {/* Mobile menu button */}
          <button className="mobile-menu-btn" onClick={() => {/* toggle sidebar */}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          
          {/* Breadcrumb */}
          <div style={{ 
            fontSize: typography.size.base, 
            fontWeight: typography.weight.medium,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            <span style={{ color: '#5A6F73' }}>Shop Management</span>
            <span style={{ color: '#C9D8DB', margin: '0 8px' }}>/</span>
            <span style={{ color: '#0F5C66', fontWeight: typography.weight.medium }}>{pageTitles[section]}</span>
          </div>

          {/* Right Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {/* Search */}
            <div style={{ position: 'relative', display: 'none' }} className="search-desktop-only">
              <Search 
                size={16} 
                strokeWidth={1.5}
                style={{
                  position: 'absolute',
                  left: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: colors.textMuted,
                }}
              />
              <input
                type="text"
                placeholder="Search..."
                style={{
                  width: '240px',
                  height: '32px',
                  paddingLeft: '32px',
                  paddingRight: '12px',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 0,
                  fontSize: typography.size.base,
                  color: colors.text,
                  backgroundColor: '#F3F8F8',
                }}
              />
            </div>

            {/* Notifications */}
            <button
              onClick={() => go('notifications')}
              style={{
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                position: 'relative',
                color: colors.textMuted,
              }}
            >
              <Bell size={16} strokeWidth={1.5} />
              {unreadCount > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    width: '6px',
                    height: '6px',
                    backgroundColor: colors.primary,
                    borderRadius: 0,
                  }}
                />
              )}
            </button>

            {/* User Menu - Removed per request */}
          </div>
        </div>

        {/* Page Content */}
        <div>
          <Page {...sharedProps} />
        </div>
      </main>

      {/* Order detail drawer */}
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

      {/* Walk-in booking modal - REMOVED */}
      {/* {showWalkIn && (
        <WalkInBooking
          initialCustomer={walkInCustomer}
          services={services}
          onClose={() => { setShowWalkIn(false); setWalkInCustomer(null); }}
          onCreate={handleCreateWalkIn}
        />
      )} */}

      {/* Toast notification */}
      {notice && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            padding: '12px 16px',
            backgroundColor: colors.status.completed.bg,
            color: colors.status.completed.text,
            fontSize: typography.size.base,
            fontWeight: typography.weight.medium,
            border: `1px solid ${colors.status.completed.text}`,
            borderRadius: 0,
            zIndex: 9999,
          }}
        >
          ✓ {notice}
        </div>
      )}
    </div>
  );
}
