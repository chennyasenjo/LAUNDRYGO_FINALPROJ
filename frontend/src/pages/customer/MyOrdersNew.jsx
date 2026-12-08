import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { QrCode, X } from 'lucide-react';
import CustomerLayout from '../../components/CustomerLayout.jsx';
import { getServicePicture, Icon as PictureIcon } from '../../components/shared/PortalIcon.jsx';
import { getCurrentCustomer } from '../../services/authService.js';
import { getMyPickupQr } from '../../services/customerApiService.js';
import useCustomerOrders from '../../hooks/useCustomerOrders.js';
import CustomerPageHeader from '../../components/CustomerPageHeader.jsx';
import './MyOrdersNew.css';

const isComplete = order => ['Released', 'Completed', 'Rejected'].includes(order.status);
const orderCreatedAt = order => {
  const timestamp = Date.parse(String(order.createdAt || ''));
  return Number.isFinite(timestamp) ? timestamp : 0;
};
const compareOrders = (left, right) => {
  const completionOrder = Number(isComplete(left)) - Number(isComplete(right));
  return completionOrder || orderCreatedAt(right) - orderCreatedAt(left);
};
const statusClass = status => ({
  Pending: 'pending',
  'Pending Approval': 'pending',
  Received: 'in-progress',
  Weighed: 'in-progress',
  Paid: 'in-progress',
  Washing: 'in-progress',
  Drying: 'in-progress',
  Folding: 'in-progress',
  Ready: 'ready',
  'Ready for Pickup': 'ready',
  Released: 'complete',
  Completed: 'complete',
  Rejected: 'rejected',
}[status] || 'in-progress');

function OrderServiceImage({ service }) {
  const { icon, photo } = getServicePicture(service);
  return (
    <div className="customer-order-card__image" role="img" aria-label={`${service} service`}>
      <PictureIcon name={icon || 'shirt'} size={28} />
      {photo && <img src={photo} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
    </div>
  );
}

export default function MyOrdersNew() {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [customerError, setCustomerError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [qrOrder, setQrOrder] = useState(null);
  const [detailOrderId, setDetailOrderId] = useState(null);
  const [qrResult, setQrResult] = useState({ key: '', image: '', error: '' });

  useEffect(() => {
    let active = true;
    getCurrentCustomer().then(account => { if (active) setCustomer(account); })
      .catch(error => { if (active) setCustomerError(error.message || 'Unable to verify your customer session.'); });
    return () => { active = false; };
  }, []);

  const { orders, loading: ordersLoading, error: ordersError } = useCustomerOrders(customer);
  const sortedOrders = [...orders].sort(compareOrders);
  const activeOrders = sortedOrders.filter(order => !isComplete(order));
  const completedOrders = sortedOrders.filter(isComplete);
  const shown = activeTab === 'active' ? activeOrders : activeTab === 'completed' ? completedOrders : sortedOrders;
  const selectedQrOrder = qrOrder && orders.find(order => order.id === qrOrder.id);
  const selectedQrOrderId = selectedQrOrder?.id;
  const selectedQrStatus = selectedQrOrder?.status;
  const selectedQrIsComplete = selectedQrOrder ? isComplete(selectedQrOrder) : true;
  const selectedQrKey = selectedQrOrderId
    ? `${selectedQrOrderId}:${selectedQrStatus}:${selectedQrOrder.payment?.state || ''}:${selectedQrOrder.updatedAt || selectedQrOrder.createdAt}`
    : '';
  const selectedDetailOrder = detailOrderId && orders.find(order => order.id === detailOrderId);

  useEffect(() => {
    if (!selectedQrOrderId || selectedQrIsComplete) return undefined;

    let active = true;
    const orderId = selectedQrOrderId;
    const key = selectedQrKey;
    const makeQr = async () => {
      const qrValue = selectedQrStatus === 'Ready for Pickup'
        ? (await getMyPickupQr(orderId))?.token
        : `${window.location.origin}/orders/${encodeURIComponent(orderId)}`;
      if (typeof qrValue !== 'string' || !qrValue.trim()) {
        throw new Error('The server did not return a pickup QR token.');
      }
      const image = await QRCode.toDataURL(qrValue, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 240,
        color: { dark: '#092A30', light: '#FFFFFF' },
      });
      if (active) setQrResult({ key, image, error: '' });
    };
    makeQr().catch(error => {
      if (active) {
        setQrResult({
          key,
          image: '',
          error: error instanceof Error ? error.message : 'QR code could not be generated.',
        });
      }
    });

    return () => {
      active = false;
    };
  }, [selectedQrIsComplete, selectedQrKey, selectedQrOrderId, selectedQrStatus]);

  const qrImage = selectedQrOrder && qrResult.key === selectedQrKey ? qrResult.image : '';
  const qrError = selectedQrOrder && qrResult.key === selectedQrKey ? qrResult.error : '';
  const isActivePickupQr = selectedQrOrder?.status === 'Ready for Pickup'
    && selectedQrOrder.payment?.state === 'paid';

  useEffect(() => {
    if (!selectedQrOrder) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setQrOrder(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedQrOrder]);

  useEffect(() => {
    if (!selectedDetailOrder) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setDetailOrderId(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedDetailOrder]);

  return (
    <CustomerLayout>
      <CustomerPageHeader
        title="My orders"
        subtitle={`${activeOrders.length} active, ${completedOrders.length} completed`}
        userName={customer?.name || "Customer"}
        showBookNow={false}
      />
      <main className="customer-orders-content mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="customer-orders-filter-row" role="group" aria-label="Filter orders">
          {[
            { key: 'all', label: 'All', count: orders.length },
            { key: 'active', label: 'Active', count: activeOrders.length },
            { key: 'completed', label: 'Completed', count: completedOrders.length },
          ].map(({ key, label, count }) => (
            <button
              type="button"
              aria-pressed={activeTab === key}
              key={key}
              onClick={() => setActiveTab(key)}
              className={`customer-orders-filter${activeTab === key ? ' is-active' : ''}`}
            >
              {label}<span className="customer-orders-filter__count">{count}</span>
            </button>
          ))}
        </div>
        {customerError || ordersError
          ? <div className="customer-orders-empty" role="alert">{customerError || ordersError}</div>
          : !customer || ordersLoading ? <div className="customer-orders-empty" role="status">Loading your orders…</div>
          : shown.length ? <div className="customer-orders-list">
            {shown.map(order => {
              const isReady = order.status === 'Ready for Pickup';
              const orderIsActive = !isComplete(order);
              const weight = order.weight ? `${order.weight} kg` : `~${order.estWeight || '—'} kg`;

              return (
                <article
                  className="customer-order-card"
                  key={order.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open order details for ${order.id}`}
                  onClick={() => setDetailOrderId(order.id)}
                  onKeyDown={event => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setDetailOrderId(order.id);
                    }
                  }}
                >
                  <OrderServiceImage key={order.service} service={order.service} />
                  <div className="customer-order-card__body">
                    <div className="customer-order-card__top">
                      <div className="customer-order-card__identity">
                        <h2>#{order.id}</h2>
                        {order.status === 'Pending Approval' && <span className="customer-order-card__tag">BOOKING</span>}
                      </div>
                      <strong className="customer-order-card__total">₱{Number(order.total || 0).toFixed(2)}</strong>
                    </div>
                    <p className="customer-order-card__details">{weight} · {order.service}</p>
                    <div className="customer-order-card__status-row">
                      <span className={`customer-order-card__status ${statusClass(order.status)}`}>{order.status}</span>
                      <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString()}</time>
                    </div>
                    <div className="customer-order-card__actions">
                      <button
                        type="button"
                        className={`customer-order-card__track${isReady ? ' ready' : ''}`}
                        onClick={event => {
                          event.stopPropagation();
                          navigate(`/orders/${encodeURIComponent(order.id)}`);
                        }}
                      >
                        {isReady
                          ? <><PictureIcon name="package-check" size={14} /> READY FOR PICKUP</>
                          : order.status === 'Pending Approval'
                            ? 'TRACK BOOKING'
                            : isComplete(order) ? 'VIEW ORDER DETAILS' : 'TRACK ORDER'}
                      </button>
                      {orderIsActive && (
                        <button
                          type="button"
                          className="customer-order-card__qr"
                          onClick={event => {
                            event.stopPropagation();
                            setDetailOrderId(null);
                            setQrResult({ key: '', image: '', error: '' });
                            setQrOrder(order);
                          }}
                          aria-label={`Show ${isReady && order.payment?.state === 'paid' ? 'pickup' : 'tracking'} QR code for order ${order.id}`}
                        >
                          <QrCode size={22} aria-hidden="true" />
                          <span>QR</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div> : <div className="customer-orders-empty"><h2>{activeTab === 'completed' ? 'No completed orders' : activeTab === 'active' ? 'No active orders' : 'No orders yet'}</h2><p>Your bookings will appear here and update automatically.</p><button type="button" onClick={() => navigate('/book')}>Book a service</button></div>}
      </main>
      {selectedDetailOrder && !selectedQrOrder && (
        <CustomerOrderDetailsModal
          order={selectedDetailOrder}
          customer={customer}
          onClose={() => setDetailOrderId(null)}
        />
      )}
      {selectedQrOrder && (
        createPortal(<div className="customer-qr-backdrop" role="presentation" onClick={() => setQrOrder(null)}>
          <section
            className="customer-qr-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-qr-title"
            onClick={event => event.stopPropagation()}
          >
            <div className="customer-qr-dialog__header">
              <div>
                <h2 id="customer-qr-title">{isActivePickupQr ? 'Active pickup QR' : 'Order tracking QR'}</h2>
                <p>#{selectedQrOrder.id}</p>
              </div>
              <button type="button" onClick={() => setQrOrder(null)} aria-label="Close QR code">
                <X size={24} aria-hidden="true" />
              </button>
            </div>
            <div className="customer-qr-image">
              {selectedQrIsComplete
                ? <p role="status">This completed order no longer has an active QR code.</p>
                : qrImage ? <img src={qrImage} alt={`${isActivePickupQr ? 'Active pickup' : 'Order tracking'} QR code for ${selectedQrOrder.id}`} />
                : qrError ? <p role="alert">QR code could not be generated. {qrError}</p>
                  : <p role="status">Generating QR code…</p>}
            </div>
            <dl className="customer-qr-details" aria-live="polite">
              <div><dt>Order</dt><dd>#{selectedQrOrder.id}</dd></div>
              <div><dt>Customer</dt><dd>{customer?.name || 'Customer'}</dd></div>
              <div><dt>Service</dt><dd>{selectedQrOrder.weight ? `${selectedQrOrder.weight} kg · ` : ''}{selectedQrOrder.service}</dd></div>
              <div><dt>Status</dt><dd className={statusClass(selectedQrOrder.status)}>{selectedQrOrder.status}</dd></div>
              <div><dt>Payment</dt><dd>{selectedQrOrder.payment?.state === 'paid' ? 'Paid' : 'Not paid'}</dd></div>
              <div><dt>Last updated</dt><dd>{new Date(selectedQrOrder.updatedAt || selectedQrOrder.createdAt).toLocaleString()}</dd></div>
            </dl>
            <p className="customer-qr-note">
              {selectedQrOrder.status === 'Released'
                ? 'This order has been released. Its QR code can no longer be used for pickup.'
                : selectedQrOrder.status === 'Rejected'
                  ? 'This booking was rejected. Its QR code can no longer be used for pickup.'
                : isActivePickupQr
                ? 'This is your active pickup QR. Show it to staff; scanning it reads the secure token automatically.'
                : selectedQrOrder.status === 'Ready for Pickup'
                  ? 'A staff member can scan this secure pickup QR after payment is confirmed.'
                  : 'Use this code to identify your order. Pickup is available once the order is ready and paid.'}
            </p>
            <button type="button" className="customer-qr-done" onClick={() => setQrOrder(null)}>DONE</button>
          </section>
        </div>, document.querySelector('.customer-portal--mobile-frame') || document.body)
      )}
    </CustomerLayout>
  );
}

function CustomerOrderDetailsModal({ order, customer, onClose }) {
  const paidAmount = Number(order.payment?.amount || 0);
  const total = Number(order.total || 0);
  const balance = Math.max(0, total - paidAmount);
  const initials = String(customer?.name || 'Customer')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0] || '')
    .join('')
    .toUpperCase();

  return (
    <div className="customer-details-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="customer-details-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-details-title">
        <header className="customer-details-heading">
          <div>
            <p>ORDER DETAILS</p>
            <h2 id="customer-details-title">#{order.id}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close order details"><X size={22} aria-hidden="true" /></button>
        </header>

        <div className="customer-details-status">
          <span className={`customer-order-card__status ${statusClass(order.status)}`}>{order.status}</span>
          <time dateTime={order.createdAt}>Created {new Date(order.createdAt).toLocaleString()}</time>
        </div>

        <div className="customer-details-grid">
          <section>
            <h3>Customer</h3>
            <div className="customer-details-identity">
              <span>{initials || 'C'}</span>
              <div><b>{customer?.name || order.customer || 'Customer'}</b><small>{customer?.phone || order.phone || 'No contact number'}</small></div>
            </div>
            <dl>
              <div><dt>Order type</dt><dd>{order.source === 'walk_in' ? 'Walk-in' : 'Booking'}</dd></div>
              <div><dt>Service</dt><dd>{order.service}</dd></div>
              <div><dt>Weight</dt><dd>{order.weight ? `${order.weight} kg final` : `~${order.estWeight || '—'} kg estimated`}</dd></div>
              <div><dt>Bag count</dt><dd>{order.bags ?? '—'}</dd></div>
            </dl>
          </section>

          <section>
            <h3>Pricing & payment</h3>
            <dl>
              <div><dt>Rate</dt><dd>₱{Number(order.pricePerKg || 0).toFixed(2)}/kg</dd></div>
              <div><dt>Add-ons</dt><dd>{order.addOns?.length ? order.addOns.map(addOn => `${addOn.name} (₱${Number(addOn.price || 0).toFixed(2)})`).join(', ') : 'None'}</dd></div>
              <div><dt>Total</dt><dd>₱{total.toFixed(2)}</dd></div>
              <div><dt>Payment</dt><dd>{order.payment?.state === 'paid' ? `Paid · ${order.payment.method}` : `Unpaid · ${order.payment?.method || 'Not selected'}`}</dd></div>
              <div><dt>Balance</dt><dd>₱{balance.toFixed(2)}</dd></div>
              {order.payment?.paidAt && <div><dt>Paid on</dt><dd>{new Date(order.payment.paidAt).toLocaleString()}</dd></div>}
            </dl>
          </section>
        </div>

        {order.notes && <section className="customer-details-notes"><h3>Special instructions</h3><p>{order.notes}</p></section>}

        <section className="customer-details-history">
          <h3>Order progress</h3>
          {order.history?.length ? (
            <ol>
              {order.history.map((entry, index) => (
                <li className={entry.status === order.status ? 'is-current' : ''} key={`${entry.at}-${index}`}>
                  <span aria-hidden="true" />
                  <div><b>{entry.status || entry.text}</b><p>{entry.text}</p><small>{entry.by || 'LaundryGo'} · {new Date(entry.at).toLocaleString()}</small></div>
                </li>
              ))}
            </ol>
          ) : <p className="customer-details-empty">Status history will appear here as your order progresses.</p>}
        </section>
      </section>
    </div>
  );
}
