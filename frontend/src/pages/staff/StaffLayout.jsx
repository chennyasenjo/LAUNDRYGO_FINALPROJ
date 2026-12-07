import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon as PortalIcon, useStore } from '../admin/AdminUI.jsx';
import LaundryMark from '../../components/shared/LaundryMark.jsx';
import LogoutConfirmModal from '../../components/shared/LogoutConfirmModal.jsx';
import { AUTH_STATE_CHANGED_EVENT } from '../../services/authState.js';
import {
  claimReward,
  currentAccount,
  getRewardClaims,
  logout,
} from '../../services/adminService.js';
import { apiRequest } from '../../services/api.js';
import useNotificationFeed from '../../hooks/useNotificationFeed.js';
import useLiveRefresh from '../../hooks/useLiveRefresh.js';
import {
  getStaffOrder,
  getStaffCustomers,
  getStaffOrders,
  createStaffWalkInOrder,
  redeemStaffPickupToken,
  updateStaffOrder,
  verifyStaffPickupToken,
} from '../../services/staffOrderService.js';
import Dashboard from './Dashboard.jsx';
import Queue from './Queue.jsx';
import OrderManage from './OrderManage.jsx';
import WalkInBooking from './WalkInBooking.jsx';
import Pickup from './Pickup.jsx';
import Customers from './Customers.jsx';
import Notifications from './Notifications.jsx';
import StaffProfile from './Profile.jsx';
import StaffServices from './ServicesCatalog.jsx';
import Icon from './Icon.jsx';
import StaffAreaHeader from './StaffAreaHeader.jsx';
import LiveUpdateToast from '../../components/LiveUpdateToast.jsx';
import '../../styles/staff.css';
import '../../styles/staff-design-system.css';
import '../../styles/staff-responsive.css';

const PAGES = {
  dashboard: Dashboard,
  orders: Queue,
  scan: Pickup,
  customers: Customers,
  notifications: Notifications,
  services: StaffServices,
  profile: StaffProfile,
  more: StaffProfile,
};
const TITLES = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  scan: 'Scan',
  customers: 'Customers',
  notifications: 'Notifications',
  services: 'Services',
  profile: 'Profile',
  more: 'Profile',
};
const SUBTITLES = {
  dashboard: 'Overview of today’s shop operations.',
  scan: 'Scan active customer pickup QRs and complete customer handoffs.',
  customers: 'View contact details and order history. Customer information is view only.',
  notifications: 'Review order updates and items that need attention.',
  services: 'View active services and pricing. Service changes are managed by an admin.',
  profile: 'Manage your profile, account security and support.',
  more: 'Manage your profile, account security and support.',
};
const NAV = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['orders', 'Orders', 'orders'],
  ['services', 'Services', 'services'],
  ['scan', 'Scan', 'pickup'],
  ['customers', 'Customers', 'customers'],
  ['notifications', 'Notifications', 'bell'],
  ['profile', 'Profile', 'profile'],
];

export default function StaffLayout() {
  const navigate = useNavigate();
  const { section: routeSection, id: orderId } = useParams();
  const [me, setMe] = useState(() => currentAccount());
  const [orders, setOrders] = useState([]);
  const [serverCustomers, setServerCustomers] = useState([]);
  const [serverCustomersLoading, setServerCustomersLoading] = useState(false);
  const [serverCustomersError, setServerCustomersError] = useState('');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [walkInServices, setWalkInServices] = useState([]);
  const [walkInServicesLoading, setWalkInServicesLoading] = useState(false);
  const [walkInServicesError, setWalkInServicesError] = useState('');
  const {
    notifications: serverNotifications,
    unreadCount: serverUnreadCount,
    error: notificationError,
    markRead: markRemoteNotificationRead,
    markAllRead: markAllRemoteNotificationsRead,
  } = useNotificationFeed();
  const rewardClaims = useStore(getRewardClaims);
  const [notice, setNotice] = useState('');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [selectedWalkInCustomer, setSelectedWalkInCustomer] = useState(null);
  const [staffPermissions, setStaffPermissions] = useState(null);
  const [staffPermissionError, setStaffPermissionError] = useState('');

  useEffect(() => {
    const refreshAccount = () => setMe(currentAccount());
    const refreshAuthState = event => setMe(event.detail ? currentAccount() : null);
    window.addEventListener('lg-admin-change', refreshAccount);
    window.addEventListener(AUTH_STATE_CHANGED_EVENT, refreshAuthState);
    window.addEventListener('storage', refreshAccount);
    return () => {
      window.removeEventListener('lg-admin-change', refreshAccount);
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, refreshAuthState);
      window.removeEventListener('storage', refreshAccount);
    };
  }, []);

  const section = orderId ? 'orders' : routeSection === 'walk-in' ? 'dashboard' : routeSection;
  const showWalkIn = routeSection === 'walk-in';
  const walkInCustomer = showWalkIn ? selectedWalkInCustomer : null;
  const Page = PAGES[section];
  useEffect(() => {
    if (section !== 'customers') return undefined;
    let active = true;
    setServerCustomersLoading(true);
    setServerCustomersError('');
    getStaffCustomers()
      .then(nextCustomers => {
        if (active) setServerCustomers(nextCustomers);
      })
      .catch(error => {
        if (active) setServerCustomersError(error.message || 'Customer accounts could not be loaded.');
      })
      .finally(() => {
        if (active) setServerCustomersLoading(false);
      });
    return () => { active = false; };
  }, [section]);
  const customerRecords = serverCustomers;
  const customers = useMemo(() => customerRecords.map(customer => {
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
  }), [customerRecords, orders]);
  const selectedOrder = orderId
    ? (selectedOrderDetails?.id === orderId
      ? selectedOrderDetails
      : orders.find(order => order.id === orderId))
    : null;
  const notifications = serverNotifications.map(item => ({
      id: item.id,
      at: item.createdAt,
      title: item.title,
      text: item.message,
      link: item.orderCode ? `/staff/orders/${encodeURIComponent(item.orderCode)}` : '',
      orderId: item.orderCode || '',
      customer: item.customerName || '',
      previousStatus: item.previousStatus || '',
      newStatus: item.newStatus || '',
      actor: item.actorName || '',
      read: Boolean(item.readAt),
    }));
    const unreadCount = serverUnreadCount;
  const pendingCount = orders.filter(order => order.status === 'Pending Approval').length;
  const readyCount = orders.filter(order =>
    order.status === 'Ready for Pickup' && order.payment?.state === 'paid'
  ).length;

  const refreshOrders = useCallback(async () => {
    const nextOrders = await getStaffOrders();
    setOrders(nextOrders);
  }, []);

  const flash = useCallback(message => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2800);
  }, []);
  useLiveRefresh(refreshOrders, {
    onError: error => flash(error.message || 'Orders could not be refreshed.'),
  });
  useEffect(() => {
    if (!showWalkIn) return undefined;
    let active = true;
    const loadServices = async () => {
      await Promise.resolve();
      if (!active) return;
      setWalkInServicesLoading(true);
      setWalkInServicesError('');
      try {
        const catalog = await apiRequest('/api/services', { cache: 'no-store' });
        if (!Array.isArray(catalog)) throw new Error('The service catalog response was invalid.');
        if (active) setWalkInServices(catalog.map(item => ({
          ...item,
          id: item.code,
          active: true,
        })));
      } catch (error) {
        if (!active) return;
        const message = error.message || 'Services could not be loaded.';
        setWalkInServicesError(message);
        flash(message);
      } finally {
        if (active) setWalkInServicesLoading(false);
      }
    };
    void loadServices();
    return () => { active = false; };
  }, [showWalkIn, flash]);
  useEffect(() => {
    let active = true;
    apiRequest('/api/staff/permissions')
      .then(permissions => {
        if (active) setStaffPermissions(permissions);
      })
      .catch(error => {
        if (active) {
          setStaffPermissionError(error.message || 'Staff permissions could not be loaded.');
          flash(error.message || 'Staff permissions could not be loaded.');
        }
      });
    return () => {
      active = false;
    };
  }, [flash]);

  const refreshSelectedOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      setSelectedOrderDetails(await getStaffOrder(orderId));
    } catch (error) {
      flash(error.message || 'Order details could not be loaded.');
    }
  }, [orderId, flash]);
  useLiveRefresh(refreshSelectedOrder, { enabled: Boolean(orderId) });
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

  const updateOrder = useCallback(async (id, changes) => {
    if (changes.acceptIt || changes.rejectIt) {
      if (!staffPermissions?.approveOrders) {
        const error = staffPermissionError || 'Your account does not have permission to approve or reject bookings.';
        flash(error);
        return { ok: false, error };
      }
    }
    if (changes.confirmPayIt && !staffPermissions?.confirmPayments) {
      const error = staffPermissionError || 'Your account does not have permission to confirm payments.';
      flash(error);
      return { ok: false, error };
    }
    try {
      const actionResult = await updateStaffOrder(id, changes);
      await refreshOrders();
      const updated = await getStaffOrder(id);
      setSelectedOrderDetails(updated);
      return { ok: true, order: updated, message: actionResult?.message };
    } catch (error) {
      return { ok: false, error: error.message || 'The order could not be updated.', errors: error.fieldErrors };
    }
  }, [staffPermissions, staffPermissionError, flash, refreshOrders]);

  const verifyPickup = useCallback(token => verifyStaffPickupToken(token), []);
  const redeemPickup = useCallback(async token => {
    const result = await redeemStaffPickupToken(token);
    await refreshOrders();
    return result;
  }, [refreshOrders]);
  async function handleMarkNotificationRead(id) {
    try {
      await markRemoteNotificationRead(id);
    } catch (error) {
      flash(error.message || 'Notification could not be marked as read.');
    }
  }
  async function handleMarkAllNotificationsRead() {
    try {
      await markAllRemoteNotificationsRead();
    } catch (error) {
      flash(error.message || 'Notifications could not be marked as read.');
    }
  }

  async function createWalkIn(form) {
    if (!me?.serverAuth) {
      const error = 'Sign in with a server-backed staff account to create a walk-in order.';
      flash(error);
      return { ok: false, error };
    }
    try {
      const created = await createStaffWalkInOrder({
        customerName: form.name,
        customerPhone: form.phone,
        serviceCode: form.serviceCode,
        estimatedWeightKg: form.weight,
        preferredPaymentMethod: form.paymentMethod,
        notes: form.notes,
      });
      try {
        await refreshOrders();
      } catch (error) {
        flash(`Walk-in order #${created.orderCode} was saved, but the orders list could not refresh: ${error.message}`);
        return { ok: true, order: { id: created.orderCode } };
      }
      flash(`Walk-in order #${created.orderCode} created.`);
      return { ok: true, order: { id: created.orderCode } };
    } catch (error) {
      const message = error.message || 'Could not create walk-in order.';
      flash(message);
      return { ok: false, error: message };
    }
  }

  function handleClaimReward(customerId) {
    const result = claimReward(customerId);
    if (result.ok) flash('Reward marked as claimed.');
    else flash(result.error || 'Could not claim this reward.');
    return result;
  }

  function handleSignOut() {
    setLogoutError('');
    setLogoutConfirmOpen(true);
  }

  async function confirmSignOut() {
    setLogoutPending(true);
    let logoutWarning = '';
    try {
      await logout();
    } catch (error) {
      logoutWarning = error.message || 'You were signed out on this device, but the server could not confirm logout.';
    } finally {
      setMe(null);
      navigate('/login?role=staff', {
        replace: true,
        state: logoutWarning ? { logoutWarning } : undefined,
      });
      setLogoutPending(false);
    }
  }

  if (!me || !['staff', 'owner'].includes(me.role)) return <Navigate to="/login?role=staff" replace />;
  if (!PAGES[section] && routeSection !== 'walk-in') return <Navigate to="/staff/dashboard" replace />;

  const sharedProps = {
    orders,
    customers,
    customersLoading: Boolean(me?.serverAuth && serverCustomersLoading),
    customersError: me?.serverAuth ? serverCustomersError : '',
    rewardClaims,
    notifications,
    unreadCount,
    go,
    setSelected: openOrder,
    openWalkIn,
    updateOrder,
    flash,
    onScan: redeemPickup,
    onVerify: verifyPickup,
    onClaimReward: handleClaimReward,
    onMarkNotificationRead: handleMarkNotificationRead,
    onMarkAllNotificationsRead: handleMarkAllNotificationsRead,
    onSignOut: handleSignOut,
    me,
  };
  const showHeaderNotifications = section === 'dashboard' || section === 'notifications';

  return (
    <div className={`st${section === 'dashboard' ? ' st--dashboard' : ''}`}>
      <aside className="st-sidebar" aria-label="Staff navigation">
        <div className="st-brand"><LaundryMark size={32} className="st-brand-mark" /><span><b>LaundryGo</b><small>Staff Portal</small></span></div>
        <p className="st-nav-label">WORKSPACE</p>
        <nav className="st-sidebar-nav">{NAV.map(([key, label, icon]) => {
          const isActive = section === key || (key === 'profile' && section === 'more');
          return (
          <button type="button" className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} key={key} onClick={() => go(key)}>
            <PortalIcon name={icon} size={18} scale={1} strokeWidth={1.8} className="w-[18px] h-[18px] shrink-0 text-current" /><span>{label}</span>
            {key === 'orders' && pendingCount > 0 && <i>{pendingCount}</i>}
            {key === 'notifications' && unreadCount > 0 && <i>{unreadCount}</i>}
          </button>
          );
        })}</nav>
        <div className="st-sidebar-account"><button type="button" onClick={handleSignOut}><Icon name="logout" size={16} strokeWidth={1.8} className="w-4 h-4 shrink-0 text-current" /><span>Log Out</span></button></div>
      </aside>

      <main className="st-main">
        <div className="st-content">
          <StaffAreaHeader
            title={TITLES[section] || 'Dashboard'}
            dashboard={section === 'dashboard'}
            subtitle={section === 'orders'
              ? `${orders.length} orders in total. Select an order to manage it.`
              : section === 'scan'
                ? `${readyCount} paid ${readyCount === 1 ? 'order is' : 'orders are'} ready for pickup.`
                : SUBTITLES[section] || SUBTITLES.dashboard}
            unreadCount={unreadCount}
            notificationsPage={section === 'notifications'}
            onNotifications={showHeaderNotifications ? () => go('notifications') : undefined}
            profileName={me.name}
            profilePhoto={me.profilePhoto}
            onProfile={section === 'dashboard' ? () => go('profile') : undefined}
            quickScan={section === 'dashboard' ? () => go('scan') : undefined}
            shopStatus={section === 'dashboard' ? 'Live updates' : undefined}
            action={section === 'dashboard' ? 'New Order' : section === 'orders' ? 'New walk-in' : undefined}
            onAction={openWalkIn}
          />

          <div className="st-page-content">
            {notificationError && (
              <p className="st-inline-error" role="alert">{notificationError}</p>
            )}
            {routeSection === 'walk-in' ? <Dashboard {...sharedProps} /> : Page && <Page {...sharedProps} />}
            {orderId && selectedOrder && <OrderManage key={`${selectedOrder.id}-${selectedOrder.total}-${selectedOrder.status}`} order={selectedOrder} onClose={() => navigate('/staff/orders')} onUpdate={updateOrder} flash={flash} canApproveBookings={staffPermissions?.approveOrders ?? null} />}
            {orderId && !selectedOrder && <div className="st-card st-empty-message">Order #{orderId} was not found. <button type="button" className="st-link-button" onClick={() => navigate('/staff/orders')}>Back to orders</button></div>}
            {showWalkIn && <WalkInBooking initialCustomer={walkInCustomer} services={walkInServices} servicesLoading={walkInServicesLoading} servicesError={walkInServicesError} onClose={closeWalkIn} onCreate={createWalkIn} />}
          </div>
        </div>

        <nav className="st-bottom-nav" aria-label="Staff mobile menu">
        {NAV.slice(0, 5).map(([key, label, icon]) => {
          const isActive = section === key || (key === 'profile' && section === 'more');
          return (
            <button type="button" className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} aria-label={label} key={key} onClick={() => go(key)}>
              <PortalIcon name={icon} size={20} scale={1} />
              <span className="st-nav-label-text">{label}</span>
              {key === 'notifications' && unreadCount > 0 && <span className="st-nav-badge">{unreadCount}</span>}
              {key === 'orders' && pendingCount > 0 && <span className="st-nav-badge">{pendingCount}</span>}
            </button>
          );
        })}
        {/* More menu for mobile */}
        <div className="st-nav-more-container">
          <button 
            type="button" 
            className={`st-nav-more ${section === 'notifications' || section === 'profile' || section === 'more' ? 'is-active' : ''}`} 
            aria-label="More menu"
            onClick={() => {
              if (section === 'notifications' || section === 'profile') {
                return;
              }
              go('profile');
            }}
          >
            <PortalIcon name="more-horizontal" size={20} scale={1} />
            <span className="st-nav-label-text">More</span>
          </button>
          {unreadCount > 0 && (section !== 'notifications') && (
            <span className="st-nav-badge st-nav-badge-more">{unreadCount}</span>
          )}
        </div>
      </nav>
      </main>
      {notice && <div className="st-toast" role="status" aria-live="polite">{notice}</div>}
      <LiveUpdateToast suppress={Boolean(notice)} />
      <LogoutConfirmModal
        open={logoutConfirmOpen}
        pending={logoutPending}
        error={logoutError}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={confirmSignOut}
      />
    </div>
  );
}
