import { useCallback, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon as PortalIcon, useStore } from '../admin/AdminUI.jsx';
import {
  acceptOrder,
  advanceOrder,
  claimReward,
  confirmPayment,
  createWalkInOrder,
  currentAccount,
  getNotifications,
  getOrders,
  getRewardClaims,
  getServices,
  logout,
  markAllRead,
  markRead,
  rejectOrder,
  recordWeight,
  releasePickupOrder,
} from '../../services/adminService.js';
import { readCustomersForStaff as getCustomerAccounts } from '../../services/authService.js';
import Dashboard from './Dashboard.jsx';
import Queue from './Queue.jsx';
import OrderManage from './OrderManage.jsx';
import WalkInBooking from './WalkInBooking.jsx';
import Pickup from './Pickup.jsx';
import Customers from './Customers.jsx';
import Notifications from './Notifications.jsx';
import StaffProfile from './Profile.jsx';
import Icon from './Icon.jsx';
import '../../styles/staff.css';

const PAGES = {
  dashboard: Dashboard,
  orders: Queue,
  scan: Pickup,
  customers: Customers,
  notifications: Notifications,
  profile: StaffProfile,
  more: StaffProfile,
};
const TITLES = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  scan: 'Scan',
  customers: 'Customers',
  notifications: 'Notifications',
  profile: 'Profile',
  more: 'Profile',
};
const NAV = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['orders', 'Orders', 'orders'],
  ['scan', 'Scan', 'pickup'],
  ['customers', 'Customers', 'customers'],
  ['notifications', 'Notifications', 'bell'],
  ['profile', 'Profile', 'profile'],
];

export default function StaffLayout() {
  const navigate = useNavigate();
  const { section: routeSection, id: orderId } = useParams();
  const me = currentAccount();
  const orders = useStore(getOrders);
  const services = useStore(getServices);
  const notifications = useStore(getNotifications);
  const customerAccounts = useStore(getCustomerAccounts);
  const rewardClaims = useStore(getRewardClaims);
  const [notice, setNotice] = useState('');
  const [selectedWalkInCustomer, setSelectedWalkInCustomer] = useState(null);

  const section = orderId ? 'orders' : routeSection === 'walk-in' ? 'dashboard' : routeSection;
  const showWalkIn = routeSection === 'walk-in';
  const walkInCustomer = showWalkIn ? selectedWalkInCustomer : null;
  const Page = PAGES[section];
  const customers = useMemo(() => customerAccounts.map(customer => {
    const customerOrders = orders.filter(order =>
      order.customerId
        ? order.customerId === customer.id
        : (customer.phone && order.phone === customer.phone) || order.customer === customer.name,
    );
    return {
      ...customer,
      orderCount: customerOrders.length,
      activeOrders: customerOrders.filter(order => !['Released', 'Rejected'].includes(order.status)).length,
    };
  }), [customerAccounts, orders]);
  const selectedOrder = orderId ? orders.find(order => order.id === orderId) : null;
  const unreadCount = notifications.filter(item => !item.read).length;
  const pendingCount = orders.filter(order => order.status === 'Pending Approval').length;

  const flash = useCallback(message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2800);
  }, []);
  const go = useCallback(key => {
    const sectionKey = key === 'pickup' ? 'scan' : key;
    navigate(`/staff/${sectionKey}`);
  }, [navigate]);
  const openWalkIn = useCallback(customer => {
    setSelectedWalkInCustomer(customer?.id ? customer : null);
    navigate('/staff/walk-in');
  }, [navigate]);
  const openOrder = useCallback(order => {
    navigate(`/staff/orders/${encodeURIComponent(order.id)}`);
  }, [navigate]);
  const closeWalkIn = useCallback(() => {
    setSelectedWalkInCustomer(null);
    navigate('/staff/orders');
  }, [navigate]);

  const updateOrder = useCallback((id, changes) => {
    if (changes.acceptIt) return acceptOrder(id);
    if (changes.rejectIt) return rejectOrder(id, {
      reason: changes.rejectReason || '',
      note: changes.rejectNote || '',
    });
    if (changes.weightKg !== undefined) return recordWeight(id, changes.weightKg);
    if (changes.confirmPayIt) return confirmPayment(id, {
      method: changes.paymentMethod || 'Cash',
      amount: String(changes.paymentAmount ?? ''),
      reference: changes.paymentRef || '',
    });
    if (changes.advanceIt) return advanceOrder(id);
    return { ok: false, error: 'Choose a supported order action.' };
  }, []);

  function createWalkIn(form) {
    const result = createWalkInOrder(form);
    if (!result.ok) {
      const errorText = result.error || (result.errors ? Object.values(result.errors).filter(Boolean).join(' ') : 'Could not create walk-in order.');
      flash(errorText);
      return result;
    }
    flash(`Walk-in order #${result.order.id} created.`);
    return result;
  }

  function handleClaimReward(customerId) {
    const result = claimReward(customerId);
    if (result.ok) flash('Reward marked as claimed.');
    else flash(result.error || 'Could not claim this reward.');
    return result;
  }

  function handleSignOut() {
    logout();
    navigate('/login?role=staff');
  }

  if (!me || !['staff', 'owner'].includes(me.role)) return <Navigate to="/login?role=staff" replace />;
  if (!PAGES[section] && routeSection !== 'walk-in') return <Navigate to="/staff/dashboard" replace />;

  const sharedProps = {
    orders,
    services,
    customers,
    rewardClaims,
    notifications,
    unreadCount,
    go,
    setSelected: openOrder,
    openWalkIn,
    updateOrder,
    flash,
    onScan: releasePickupOrder,
    onClaimReward: handleClaimReward,
    onMarkNotificationRead: markRead,
    onMarkAllNotificationsRead: markAllRead,
    onSignOut: handleSignOut,
    me,
  };

  return (
    <div className="st">
      <aside className="st-sidebar" aria-label="Staff navigation">
        <div className="st-brand"><span className="st-brand-mark"><Icon name="brand" size={21} /></span><span><b>LaundryGo</b><small>Staff Portal</small></span></div>
        <p className="st-nav-label">WORKSPACE</p>
        <nav className="st-sidebar-nav">{NAV.map(([key, label, icon]) => {
          const isActive = section === key || (key === 'profile' && section === 'more');
          return (
          <button type="button" className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} key={key} onClick={() => go(key)}>
            <PortalIcon name={icon} size={20} scale={1} /><span>{label}</span>
            {key === 'orders' && pendingCount > 0 && <i>{pendingCount}</i>}
            {key === 'notifications' && unreadCount > 0 && <i>{unreadCount}</i>}
          </button>
          );
        })}</nav>
        <div className="st-sidebar-account"><b>{me.name}</b><small>{me.role === 'owner' ? 'Owner' : 'Counter staff'}</small><button type="button" onClick={handleSignOut}><Icon name="logout" size={18} /><span>Log Out</span></button></div>
      </aside>

      <main className="st-main">
        <header className="st-topbar">
          <div><small>Shop Management</small><b>{TITLES[section] || 'Dashboard'}</b></div>
          <div className="st-topbar-actions">
            <button type="button" aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`} onClick={() => go('notifications')}><PortalIcon name="bell" size={20} scale={1} />{unreadCount > 0 && <i>{unreadCount}</i>}</button>
            <button type="button" onClick={() => go('profile')} aria-label="Open profile"><PortalIcon name="user" size={20} scale={1} /></button>
          </div>
        </header>

        <div className="st-content">
          {routeSection === 'walk-in' ? <Dashboard {...sharedProps} /> : Page && <Page {...sharedProps} />}
          {orderId && selectedOrder && <OrderManage key={`${selectedOrder.id}-${selectedOrder.total}-${selectedOrder.status}`} order={selectedOrder} onClose={() => navigate('/staff/orders')} onUpdate={updateOrder} flash={flash} />}
          {orderId && !selectedOrder && <div className="st-card st-empty-message">Order #{orderId} was not found. <button type="button" className="st-link-button" onClick={() => navigate('/staff/orders')}>Back to orders</button></div>}
          {showWalkIn && <WalkInBooking initialCustomer={walkInCustomer} services={services} onClose={closeWalkIn} onCreate={createWalkIn} />}
        </div>

        <nav className="st-bottom-nav" aria-label="Staff menu">{NAV.map(([key, label, icon]) => {
          const isActive = section === key || (key === 'profile' && section === 'more');
          return (
          <button type="button" className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} aria-label={label} key={key} onClick={() => go(key)}>
            <PortalIcon name={icon} size={20} scale={1} /><span>{label}</span>
            {key === 'notifications' && unreadCount > 0 && <i>{unreadCount}</i>}
          </button>
          );
        })}</nav>
      </main>
      {notice && <div className="st-toast" role="status" aria-live="polite">{notice}</div>}
    </div>
  );
}
