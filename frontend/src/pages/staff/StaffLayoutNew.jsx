import { useCallback, useEffect, useState } from 'react';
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
  LogOut,
} from 'lucide-react';
import { Logo } from '../../components/shared';
import { colors, layout, typography } from '../../theme/tokens';
import {
  currentAccount,
  logout,
} from '../../services/adminService.js';
import {
  getStaffCatalog,
  getStaffNotifications,
  getStaffOrder,
  getStaffOrders,
  createStaffWalkInOrder,
  markAllStaffNotificationsRead,
  markStaffNotificationRead,
  runStaffOrderAction,
} from '../../services/staffService.js';

// Import new staff pages
import DashboardNew from './DashboardNew';
import QueueNew from './QueueNew';
import PickupNew from './PickupNew';
import CustomersNew from './CustomersNew';
import MoreNew from './MoreNew';

// Import existing components that might still be needed
import OrderManage from './OrderManage';
import NotificationsNew from './NotificationsNew';
import WalkInBooking from './WalkInBooking';
import '../../styles/staff.css';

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

export default function StaffLayoutNew() {
  const navigate = useNavigate();
  const { section: routeSection } = useParams();
  const section = pages[routeSection] ? routeSection : 'dashboard';

  // Auth check
  const me = currentAccount();

  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  // UI state
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInCustomer, setWalkInCustomer] = useState(null);

  const Page = pages[section];
  const go = useCallback(key => { setSelected(null); navigate(`/staff/${key}`); }, [navigate]);
  const flash = useCallback(message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }, []);

  const loadOrders = useCallback(async () => {
    const result = await getStaffOrders();
    setOrders(result);
    return result;
  }, []);
  const loadNotifications = useCallback(async () => {
    const result = await getStaffNotifications();
    setNotifications(result);
    return result;
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getStaffOrders(), getStaffCatalog(), getStaffNotifications()])
      .then(([orderRows, serviceRows, notificationRows]) => {
        if (!active) return;
        setOrders(orderRows);
        setServices(serviceRows.map(service => ({
          id: service.code,
          code: service.code,
          name: service.name,
          description: service.description || '',
          pricePerKg: Number(service.pricePerKg),
          est: service.turnaroundHours ? `${service.turnaroundHours} hours` : '',
          active: true,
        })));
        setNotifications(notificationRows);
      })
      .catch(error => { if (active) flash(error.message); })
      .finally(() => { if (active) setDataLoading(false); });
    return () => { active = false; };
  }, [flash]);

  const customers = [...new Map(orders.map(order => [order.phone || order.customer, order]))]
    .map(([key, order]) => {
      const customerOrders = orders.filter(item => (item.phone || item.customer) === key);
      return {
        id: order.id,
        name: order.customer,
        email: '',
        phone: order.phone || '',
        address: '',
        orderCount: customerOrders.length,
        activeOrders: customerOrders.filter(item => !['Released', 'Rejected'].includes(item.status)).length,
      };
    });

  // Order helpers
  const selectOrder = useCallback(async order => {
    setSelected(order);
    try { setSelected(await getStaffOrder(order.id)); }
    catch (error) { flash(error.message); }
  }, [flash]);

  const updateOrder = useCallback(async (id, changes) => {
    try {
      await runStaffOrderAction(id, changes);
      await loadOrders();
      flash('Order updated.');
      return { ok: true };
    } catch (error) {
      flash(error.message || 'Could not update this order.');
      return { ok: false, error: error.message };
    }
  }, [flash, loadOrders]);

  // Walk-in order creation
  const openWalkIn = useCallback((customer = null) => {
    setWalkInCustomer(customer);
    setShowWalkIn(true);
  }, []);

  const handleCreateWalkIn = useCallback(async (draft) => {
    try {
      await createStaffWalkInOrder({
        customerName: draft.name,
        customerPhone: draft.contact || null,
        serviceCode: draft.serviceId,
        estimatedWeightKg: draft.weight,
        preferredPaymentMethod: draft.paymentMethod === 'Pay at pickup' ? 'Cash' : draft.paymentMethod,
        notes: draft.notes || null,
      });
      await loadOrders();
      setShowWalkIn(false);
      setWalkInCustomer(null);
      flash('Walk-in order recorded.');
    } catch (error) {
      flash(error.message || 'Could not create the walk-in order.');
    }
  }, [flash, loadOrders]);

  const handleSignOut = useCallback(async () => {
    await logout().catch(() => {});
    navigate('/login');
  }, [navigate]);

  const handleNotificationRead = useCallback(async notif => {
    try { await markStaffNotificationRead(notif.id); await loadNotifications(); }
    catch (error) { flash(error.message); }
  }, [flash, loadNotifications]);

  const handleMarkAllRead = useCallback(async () => {
    try { await markAllStaffNotificationsRead(); await loadNotifications(); }
    catch (error) { flash(error.message); }
  }, [flash, loadNotifications]);

  const unreadCount = notifications.filter(n => n.unread).length;

  const sharedProps = {
    orders,
    services,
    customers,
    notifications,
    unreadCount,
    go,
    setSelected: selectOrder,
    updateOrder,
    openWalkIn,
    onNotificationRead: handleNotificationRead,
    onMarkAllRead: handleMarkAllRead,
    onNewOrderForCustomer: customer => openWalkIn(customer),
    onPickupRedeemed: loadOrders,
    me,
  };

  if (!me || (me.role !== 'staff' && me.role !== 'owner')) return <Navigate to="/login" replace />;
  if (!pages[routeSection]) return <Navigate to="/staff/dashboard" replace />;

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
          {dataLoading ? <div role="status" style={{ padding: '32px', color: colors.textMuted }}>Loading staff workspace…</div> : <Page {...sharedProps} />}
        </div>
      </main>

      {/* Order detail drawer */}
      {showWalkIn && (
        <WalkInBooking
          services={services}
          initialCustomer={walkInCustomer}
          onClose={() => { setShowWalkIn(false); setWalkInCustomer(null); }}
          onCreate={handleCreateWalkIn}
        />
      )}

      {/* Order detail drawer */}
      {selected && (
        <OrderManage
          order={selected}
          services={services}
          onClose={() => setSelected(null)}
          onUpdate={async (id, changes) => {
            const result = await updateOrder(id, changes);
            if (!result.ok) return result;
            try { setSelected(await getStaffOrder(id)); }
            catch (error) { flash(error.message); }
            return result;
          }}
          flash={flash}
        />
      )}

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
