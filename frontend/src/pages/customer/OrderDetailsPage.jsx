import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { FLOW, peso } from "../../services/adminService.js";
import { getCurrentCustomer } from "../../services/authService.js";
import {
  completeSandboxGcashPayment,
  getMyPickupQr,
  submitCustomerGcashReference,
} from "../../services/customerApiService.js";
import useCustomerOrders from "../../hooks/useCustomerOrders.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import "./OrderDetailsPage.css";

/* =====================================================================
   OrderDetailsPage.jsx  –  Redesigned LaundryGo Order Details
   Clean, two-column layout with status card, activity timeline,
   order details, and payment summary sidebar.
   Route: /orders/:id
   ===================================================================== */

// Step configuration with icons
const STEP_CONFIG = [
  { key: "received", label: "Received", icon: "package" },
  { key: "weighed", label: "Weighed", icon: "scale" },
  { key: "paid", label: "Paid", icon: "wallet" },
  { key: "washing", label: "Washing", icon: "wash-machine" },
  { key: "drying", label: "Drying", icon: "heavy" },
  { key: "folding", label: "Folding", icon: "shirt" },
  { key: "ready", label: "Ready", icon: "package" },
  { key: "released", label: "Released", icon: "shield-check" },
];

// Status messages for each step
const STATUS_MESSAGES = {
  received: {
    title: "Your laundry has been received",
    message: "We will weigh it and confirm the final price soon.",
  },
  weighed: {
    title: "Your laundry has been weighed",
    message: "Please complete the payment to proceed.",
  },
  paid: {
    title: "Payment received",
    message: "Your laundry will be washed shortly.",
  },
  washing: {
    title: "Your laundry is being washed",
    message: "We will update you when it is done.",
  },
  drying: {
    title: "Your laundry is being dried",
    message: "Almost there! We will update you soon.",
  },
  folding: {
    title: "Your laundry is being folded",
    message: "Nearly done. We will notify you when ready.",
  },
  ready: {
    title: "Your laundry is ready for pickup",
    message: "Open My Orders and show the active pickup QR to staff. You do not need a separate text pickup code.",
  },
  released: {
    title: "Order completed",
    message: "Thank you for choosing LaundryGo!",
  },
  rejected: {
    title: "Booking rejected",
    message: "Please contact the shop if you need more information.",
  },
};

function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isYesterday = new Date(now.setDate(now.getDate() - 1)).toDateString() === date.toDateString();

  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

  if (isToday) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + `, ${time}`;
}

function formatEstimatedReady(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  const dayLabel = isToday ? "Today" : date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return `${dayLabel}, ${time}`;
}

function formatDropOffDate(timestamp) {
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDropOffTime(timestamp) {
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function OrderDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [customerError, setCustomerError] = useState("");
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [pickupQr, setPickupQr] = useState({ orderId: "", token: "", error: "", loading: false });
  const [pickupQrRetry, setPickupQrRetry] = useState(0);
  const { orders, loading: ordersLoading, error: ordersError } = useCustomerOrders(customer);
  const {
    settings: shopSettings,
    loading: shopSettingsLoading,
    error: shopSettingsError,
  } = usePublicShopSettings();
  const storedOrder = orders.find((item) => item.id === id);
  const requestedAt = storedOrder?.scheduledAt;

  useEffect(() => {
    let active = true;
    getCurrentCustomer().then(account => { if (active) setCustomer(account); })
      .catch(error => { if (active) setCustomerError(error.message || "Unable to verify your customer session."); });
    return () => { active = false; };
  }, []);

  const ownsOrder = Boolean(storedOrder && customer);
  const statusKey = storedOrder?.status === "Ready for Pickup"
    ? "ready"
    : storedOrder?.status === "Pending Approval"
      ? "received"
      : storedOrder?.status === "Rejected"
        ? "rejected"
        : String(storedOrder?.status || "received").toLowerCase();
  const flowIndex = FLOW.indexOf(storedOrder?.status);
  const order = storedOrder && ownsOrder ? {
    ...storedOrder,
    status: statusKey,
    currentStep: Math.max(0, flowIndex),
    isBooking: storedOrder.status === "Pending Approval",
    estimatedWeight: storedOrder.estWeight,
    finalWeight: storedOrder.weight || 0,
    paymentStatus: storedOrder.payment?.state || "unpaid",
    paymentMethod: storedOrder.payment?.method || "",
    paymentDate: storedOrder.payment?.paidAt || "",
    activity: (storedOrder.history || []).map(item => ({ event: item.text, timestamp: item.at })),
    dropOffDate: requestedAt ? formatDropOffDate(requestedAt) : "",
    dropOffTime: requestedAt ? formatDropOffTime(requestedAt) : "",
    bags: storedOrder.bags ?? "Not specified",
    addOns: storedOrder.addOns || [],
    specialInstructions: storedOrder.notes || "",
  } : null;
  const pickupQrOrderCode = order?.status === "ready" ? order.id : "";
  useEffect(() => {
    if (!pickupQrOrderCode) return undefined;

    let active = true;
    const orderCode = pickupQrOrderCode;
    getMyPickupQr(orderCode)
      .then(({ token }) => {
        if (active) setPickupQr({ orderId: orderCode, token, error: "", loading: false });
      })
      .catch(error => {
        if (active) {
          setPickupQr({
            orderId: orderCode,
            token: "",
            error: error.message || "The pickup QR could not be loaded.",
            loading: false,
          });
        }
      });

    return () => { active = false; };
  }, [pickupQrOrderCode, pickupQrRetry]);

  const statusInfo = storedOrder?.status === "Pending Approval"
    ? { title: "Booking awaiting approval", message: "The shop will review your booking shortly." }
    : order && STATUS_MESSAGES[order.status];
  const stepIcon = order ? STEP_CONFIG[order.currentStep]?.icon || "package" : "package";
  if (customerError || ordersError) return <CustomerLayout><div className="order-page"><CustomerPageHeader title="Order Details" subtitle="We couldn't load this order" userName={customer?.name || ""} showBookNow={false} /><div className="order-container"><p role="alert">{customerError || ordersError}</p></div></div></CustomerLayout>;
  if (!customer || ordersLoading) return <CustomerLayout><div className="order-page"><CustomerPageHeader title="Order Details" subtitle="Loading your order" userName={customer?.name || ""} showBookNow={false} /><div className="order-container"><p role="status">Loading order details…</p></div></div></CustomerLayout>;
  if (!storedOrder) return <CustomerLayout><div className="order-page"><CustomerPageHeader title="Order not found" subtitle="This order isn't linked to your account" userName={customer.name} showBookNow={false} /><div className="order-container"><section className="details-card"><h1>Order not found</h1><p>This order is not linked to your customer account.</p><button type="button" className="dialog-btn-secondary" onClick={() => navigate("/orders")}>Back to my orders</button></section></div></div></CustomerLayout>;
  if (!ownsOrder) return <CustomerLayout><div className="order-page"><CustomerPageHeader title="Order not found" subtitle="This order isn't linked to your account" userName={customer.name} showBookNow={false} /><div className="order-container"><section className="details-card"><h1>Order not found</h1><p>This order is not linked to your customer account.</p><button type="button" className="dialog-btn-secondary" onClick={() => navigate("/orders")}>Back to my orders</button></section></div></div></CustomerLayout>;

  return (
    <CustomerLayout>
    <div className="order-page">
      <CustomerPageHeader
        title={order.isBooking ? "Booking Details" : "Order Details"}
        subtitle={`#${order.id} · ${order.service}`}
        userName={customer.name}
        showBookNow={false}
      />

      {/* Main two-column layout */}
      <div className="order-container">
        <div className="order-main">
          {/* Status Card */}
          <StatusCard
            icon={stepIcon}
            title={statusInfo.title}
            message={statusInfo.message}
            estimatedReady={order.estimatedReady}
            currentStep={order.currentStep}
            steps={STEP_CONFIG}
            status={order.status}
            isBooking={order.isBooking}
          />

          {/* Order Details */}
          <OrderDetailsCard
            orderId={order.id}
            customerName={order.customer}
            isBooking={order.isBooking}
            service={order.service}
            dropOffDate={order.dropOffDate}
            dropOffTime={order.dropOffTime}
            estimatedWeight={order.estimatedWeight}
            finalWeight={order.finalWeight}
            bags={order.bags}
            pricePerKg={order.pricePerKg}
            total={order.total}
            promotionTitle={order.promotionTitle}
            promotionDiscountPercent={order.promotionDiscountPercent}
            promotionDiscountAmount={order.promotionDiscountAmount}
            addOns={order.addOns}
            paidAmount={order.payment.amount}
            specialInstructions={order.specialInstructions}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
            isGcashPaid={order.paymentStatus === "paid" && order.paymentMethod === "GCash"}
          />

          {/* Activity Timeline */}
          <ActivityTimeline
            activity={order.activity}
            showAll={showAllActivity}
            onToggle={() => setShowAllActivity(!showAllActivity)}
          />
        </div>

        {/* Sidebar */}
        <aside className="order-sidebar">
          {order.paymentStatus === "paid" && order.paymentMethod === "GCash" ? (
            <GcashPaymentConfirmationCard
              paidAmount={order.payment.amount}
              paymentReference={order.payment?.reference}
            />
          ) : (
            <PaymentSummary
              finalWeight={order.finalWeight}
              estimatedWeight={order.estimatedWeight}
              pricePerKg={order.pricePerKg}
              addOns={order.addOns}
              total={order.total}
              paymentStatus={order.paymentStatus}
              paymentMethod={order.paymentMethod}
              paymentDate={order.paymentDate}
              paymentReference={order.payment?.reference}
            />
          )}

          {order.status === "ready" && (
            <PickupQrCard
              orderCode={order.id}
              pickupQr={pickupQr.orderId === order.id ? pickupQr : { loading: true }}
              onRetry={() => {
                setPickupQr({ orderId: order.id, token: "", error: "", loading: true });
                setPickupQrRetry(retry => retry + 1);
              }}
            />
          )}

          {order.status === "released" && (
            <section className="payment-card order-book-again-card">
              <h2 className="card-heading">Need laundry care again?</h2>
              <p>Start another laundry booking whenever you’re ready.</p>
              <button
                type="button"
                className="order-book-again"
                onClick={() => navigate("/book")}
              >
                Book Again
              </button>
            </section>
          )}
       
          {order.status === "weighed" && order.paymentMethod === "GCash" && order.paymentStatus !== "paid" && (
            <GcashReferenceForm
              orderCode={order.id}
              serviceName={order.service}
              // A submitted GCash reference is still pending, so it does not reduce the amount due.
              amount={Math.max(order.total - (storedOrder.payment?.amount || 0), 0)}
              settings={shopSettings}
              settingsLoading={shopSettingsLoading}
              settingsError={shopSettingsError}
              payment={storedOrder.payment}
            />
          )}


        </aside>
      </div>
    </div>
    </CustomerLayout>
  );
}
/* =====================================================================
   STATUS CARD
   ===================================================================== */
function StatusCard({ icon, title, message, estimatedReady, currentStep, steps, status, isBooking }) {
  return (
    <section className={`status-card status-card--${isBooking ? "booking" : status}`}>
      <div className="status-header">
        <div className="status-icon-tile">
          <PictureIcon name={icon} size={24} />
        </div>
        <div className="status-content">
          <h2 className="status-title">{title}</h2>
          <p className="status-message">{message}</p>
        </div>
        {estimatedReady && !isBooking && status !== "released" && (
          <div className="status-ready">
            <span className="status-ready-label">Estimated ready</span>
            <span className="status-ready-time">{formatEstimatedReady(estimatedReady)}</span>
          </div>
        )}
      </div>

      <OrderStepper
        currentStep={currentStep}
        steps={steps}
        isComplete={status === "released"}
      />
      <div className="status-current-milestone">
        <span>CURRENT</span>
        <strong>
          {status === "rejected"
            ? "Booking rejected"
            : isBooking
              ? "Awaiting shop approval"
              : steps[Math.min(currentStep, steps.length - 1)]?.label || "In progress"}
        </strong>
      </div>
    </section>
  );
}

/* =====================================================================
   ORDER STEPPER
   ===================================================================== */
function OrderStepper({ currentStep, steps, isComplete }) {
  return (
    <div className="stepper-wrapper">
      <p className="stepper-label">Step {currentStep + 1} of {steps.length}</p>
      <div className="stepper">
        {steps.map((step, index) => {
          const isDone = index < currentStep || (isComplete && index === currentStep);
          const isCurrent = !isComplete && index === currentStep;

          return (
            <div key={step.key} className="stepper-item">
              <div className={`stepper-circle ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}>
                {isDone ? <PictureIcon name="check" size={14} /> : isCurrent ? <div className="stepper-pulse" /> : null}
              </div>
              {index < steps.length - 1 && (
                <div className={`stepper-line ${isDone ? "done" : ""}`} />
              )}
              <span className="stepper-step-label">{step.label === "Ready for Pickup" ? "Ready" : step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================================
   ACTIVITY TIMELINE
   ===================================================================== */
function ActivityTimeline({ activity, showAll, onToggle }) {
  const displayedActivity = showAll ? activity : activity.slice(0, 3);

  return (
    <section className="activity-card">
      <h2 className="card-heading">Activity</h2>
      <div className="activity-timeline">
        {displayedActivity.map((item, index) => (
          <div key={index} className="activity-item">
            <div className="activity-dot" />
            <div className="activity-content">
              <p className="activity-event">{item.event}</p>
              <p className="activity-time">{formatDateTime(item.timestamp)}</p>
            </div>
          </div>
        ))}
      </div>
      {activity.length > 3 && (
        <button type="button" className="activity-toggle" onClick={onToggle}>
          {showAll ? "Show less" : "Show all activity"}
        </button>
      )}
    </section>
  );
}

/* =====================================================================
   ORDER DETAILS CARD
   ===================================================================== */
function OrderDetailsCard({
  orderId,
  customerName,
  isBooking,
  service,
  dropOffDate,
  dropOffTime,
  estimatedWeight,
  finalWeight,
  bags,
  pricePerKg,
  total,
  promotionTitle,
  promotionDiscountPercent,
  promotionDiscountAmount,
  addOns = [],
  paidAmount,
  specialInstructions,
  paymentMethod,
  paymentStatus,
  isGcashPaid,
}) {
  const numericTotal = Number(total || 0);
  const numericPaid = Number(paidAmount || 0);
  const remainingBalance = Math.max(0, numericTotal - numericPaid);

  return (
    <section className="details-card">
      <h2 className="card-heading">{isBooking ? "Booking information" : "Order information"}</h2>
      <div className="ptbl-wrap order-detail-table-wrap">
        <table className="ptbl-table order-detail-table" aria-label={isBooking ? "Booking details" : "Order details"}>
          <thead>
            <tr>
              <th scope="col">Booking detail</th>
              <th scope="col">Information</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">{isBooking ? "Booking ID" : "Order ID"}</th><td>#{orderId}</td></tr>
            {!isBooking && <tr><th scope="row">Customer</th><td>{customerName || "—"}</td></tr>}
            <tr><th scope="row">Service</th><td>{service || "—"}</td></tr>
            <tr><th scope="row">Drop-off date</th><td>{dropOffDate || "Not scheduled"}</td></tr>
            <tr><th scope="row">Drop-off time</th><td>{dropOffTime || "Not specified"}</td></tr>
            {isBooking && <tr><th scope="row">Estimated weight</th><td>{estimatedWeight ? `${estimatedWeight} kg` : "Not available"}</td></tr>}
            {!isBooking && <tr><th scope="row">Rate</th><td>{peso(pricePerKg)}/kg</td></tr>}
            {!isBooking && estimatedWeight > 0 && (finalWeight === 0 || estimatedWeight !== finalWeight) && (
              <tr><th scope="row">Estimated weight</th><td>{estimatedWeight} kg</td></tr>
            )}
            <tr><th scope="row">{isBooking ? "Actual weight" : "Actual weight"}</th><td>{finalWeight > 0 ? `${finalWeight} kg` : "Pending"}</td></tr>
            <tr><th scope="row">Bags / items</th><td>{bags || "Not specified"}</td></tr>
            {!isBooking && (
              <tr>
                <th scope="row">Add-ons</th>
                <td>{addOns.length > 0
                  ? addOns.map(addOn => `${addOn.name} (${peso(addOn.price)})`).join(", ")
                  : "None"}
                </td>
              </tr>
            )}
            {promotionTitle && <tr><th scope="row">Promotion applied</th><td>{promotionTitle} ({promotionDiscountPercent}% off, estimated save {peso(promotionDiscountAmount)})</td></tr>}
            {!isGcashPaid && (
              <tr className="order-detail-total"><th scope="row">{isBooking ? "Estimated total" : "Total amount"}</th><td>{peso(numericTotal)}</td></tr>
            )}
            {!isBooking && !isGcashPaid && <tr className="order-detail-balance"><th scope="row">Remaining balance</th><td>{peso(remainingBalance)}</td></tr>}
            {!isGcashPaid && <tr><th scope="row">Preferred payment</th><td>{paymentMethod || "Not specified"}</td></tr>}
            {!isGcashPaid && <tr><th scope="row">Payment status</th><td>{paymentStatus === "paid" ? `✓ PAID via ${paymentMethod || "payment method"}` : "Unpaid"}</td></tr>}
            {specialInstructions && <tr><th scope="row">Special instructions</th><td>{specialInstructions}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* =====================================================================
   GCASH REFERENCE SUBMISSION
   ===================================================================== */
function GcashReferenceForm({ orderCode, serviceName, amount, settings, settingsLoading, settingsError, payment }) {
  const [form, setForm] = useState({ referenceNumber: "", senderPhone: "", note: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sandboxSubmitting, setSandboxSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [qrImageFailed, setQrImageFailed] = useState(false);
  const sandboxMode = import.meta.env.DEV;
  const qrImageUrl = settings?.gcashQrImageUrl?.trim() || "";
  const amountDue = Number(amount || 0).toFixed(2);
  const hasCustomQr = Boolean(qrImageUrl) && !qrImageFailed;
  const isSandboxPending = payment?.state === "pending"
    && payment.note?.trim().toUpperCase().startsWith("SANDBOX DEMO");
  const hasUnverifiedReference = payment?.state === "pending" && !isSandboxPending;
  const demoQrValue = [
    "LAUNDRYGO_GCASH_SANDBOX",
    orderCode,
    serviceName || "Laundry service",
    `PHP ${amountDue}`,
  ].join("|");

  useEffect(() => {
    setQrImageFailed(false);
  }, [qrImageUrl]);

  useEffect(() => {
    if (payment?.state === "pending") {
      setForm({
        referenceNumber: payment.reference || "",
        senderPhone: payment.senderPhone || "",
        note: payment.note || "",
      });
    }
  }, [payment?.state, payment?.reference, payment?.senderPhone, payment?.note]);

  async function completeSandboxPayment() {
    if (!sandboxMode || hasUnverifiedReference || sandboxSubmitting) return;
    setSandboxSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const result = await completeSandboxGcashPayment(orderCode);
      setSuccess(result.message || "Sandbox payment completed; order advanced to Washing.");
    } catch (requestError) {
      setError(requestError.message || "Unable to complete the sandbox GCash payment.");
    } finally {
      setSandboxSubmitting(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await submitCustomerGcashReference(orderCode, {
        referenceNumber: form.referenceNumber.trim(),
        senderPhone: form.senderPhone.trim() || null,
        note: form.note.trim() || null,
      });
      setSuccess("GCash reference submitted and awaiting verification.");
    } catch (requestError) {
      setError(requestError.message || "Unable to submit the GCash reference.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="gcash-payment-card" aria-labelledby="gcash-payment-title">
      <h2 id="gcash-payment-title">Pay with GCash</h2>
      {sandboxMode && (
        <div className="gcash-sandbox-flow">
          <span className="gcash-sandbox-badge">GCash Sandbox / Demo Mode</span>
          <p className="gcash-sandbox-pay-amount">
            <span>Pay exactly</span>
            <strong>₱{amountDue}</strong>
          </p>
          <p className="gcash-sandbox-no-funds">No real funds will be charged</p>
          <div className="gcash-sandbox-qr-box">
            <QRCodeSVG
              value={demoQrValue}
              size={184}
              level="H"
              includeMargin
              title={`Sandbox GCash payment QR for order ${orderCode}`}
            />
            <strong>Locked amount: ₱{amountDue}</strong>
            <span>{serviceName || "Laundry service"} - {orderCode}</span>
            <small>Demo QR only. It does not initiate a real GCash transfer.</small>
          </div>
          <button
            className="gcash-demo-action"
            type="button"
            onClick={completeSandboxPayment}
            disabled={sandboxSubmitting || hasUnverifiedReference}
          >
            {sandboxSubmitting ? "Completing sandbox payment…" : "Simulate / Complete GCash Scan"}
          </button>
          {hasUnverifiedReference && (
            <p className="gcash-payment-pending" role="status">
              A submitted reference is awaiting shop verification. Sandbox completion is unavailable for that payment.
            </p>
          )}
        </div>
      )}
      {error && <p className="gcash-payment-error" role="alert">{error}</p>}
      {success && <p className="gcash-payment-success" role="status">{success}</p>}
      {(!sandboxMode || hasCustomQr) && (
        settingsLoading ? (
          <p className="gcash-payment-pending" role="status">Loading shop payment details…</p>
        ) : settingsError ? (
          <p className="gcash-payment-error" role="alert">{settingsError}</p>
        ) : (
          <div className="gcash-qr-payment">
            <div className="gcash-qr-frame">
              {hasCustomQr ? (
                <img
                  src={qrImageUrl}
                  alt={`GCash QR code for ${settings?.gcashAccountName || "the shop"}`}
                  onError={() => setQrImageFailed(true)}
                />
              ) : (
                <p className="gcash-qr-unconfigured">The shop has not configured a GCash QR image.</p>
              )}
            </div>
            <div className="gcash-qr-instructions">
              <span className="gcash-qr-amount-label">Exact amount due</span>
              <strong>₱{amountDue}</strong>
              <p>Scan QR or send to the shop GCash account, then enter your reference number below.</p>
              {!hasCustomQr && <small>Pay using the shop details below, then submit your reference number.</small>}
            </div>
          </div>
        )
      )}
      <details className="gcash-manual-payment" defaultOpen={!sandboxMode || payment?.state === "pending"}>
        <summary>{sandboxMode ? "Submit a real GCash reference instead" : "Submit GCash reference"}</summary>
        {settingsLoading ? (
          <p className="gcash-payment-pending" role="status">Loading shop payment details…</p>
        ) : settingsError ? (
          <p className="gcash-payment-error" role="alert">{settingsError}</p>
        ) : (
          <div className="gcash-shop-details">
            <span>Send exactly <strong>₱{amountDue}</strong> to:</span>
            <strong>{settings?.gcashAccountName || "Shop GCash account"}</strong>
            <span>{settings?.gcashNumber || "GCash number not configured"}</span>
          </div>
        )}
        <form onSubmit={submit} className="gcash-reference-form">
          <label>
            GCash reference number
            <input
              type="text"
              autoComplete="off"
              maxLength={32}
              pattern="[A-Za-z0-9-]{6,32}"
              required
              value={form.referenceNumber}
              onChange={(event) => setForm((current) => ({ ...current, referenceNumber: event.target.value }))}
              placeholder="Enter your GCash reference"
            />
          </label>
          <label>
            Sender mobile (optional)
            <input
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={form.senderPhone}
              onChange={(event) => setForm((current) => ({ ...current, senderPhone: event.target.value }))}
              placeholder="09XX XXX XXXX"
            />
          </label>
          <label>
            Note (optional)
            <textarea
              rows={2}
              maxLength={500}
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              placeholder="Add any payment details for the shop"
            />
          </label>
          {payment?.state === "pending" && (
            <p className="gcash-payment-pending" role="status">Your reference is awaiting Staff or Admin verification.</p>
          )}
          <button type="submit" disabled={submitting || !settings?.gcashNumber}>
            {submitting ? "Submitting…" : payment?.state === "pending" ? "Update reference" : "Submit reference"}
          </button>
        </form>
      </details>
    </section>
  );
}

function GcashPaymentConfirmationCard({ paidAmount, paymentReference }) {
  return (
    <section className="payment-card gcash-payment-confirmation" aria-labelledby="gcash-payment-confirmation-title">
      <h2 id="gcash-payment-confirmation-title" className="card-heading">Payment confirmation</h2>
      <dl className="gcash-payment-confirmation-details">
        <div><dt>Payment</dt><dd>Paid via GCash</dd></div>
        <div><dt>Amount</dt><dd>{peso(Number(paidAmount || 0))}</dd></div>
        <div><dt>GCash Reference</dt><dd>{paymentReference || "—"}</dd></div>
      </dl>
      <p className="gcash-email-receipt-notice" role="status">
        <PictureIcon name="mail" size={16} />
        Receipt sent to your Gmail.
      </p>
    </section>
  );
}

function PickupQrCard({ orderCode, pickupQr, onRetry }) {
  return (
    <section className="payment-card pickup-qr-card" aria-labelledby="pickup-qr-title">
      <h2 id="pickup-qr-title" className="card-heading">Active Pickup QR</h2>
      {pickupQr.loading ? (
        <p role="status">Loading your pickup QR…</p>
      ) : pickupQr.error ? (
        <>
          <p role="alert">{pickupQr.error}</p>
          <button type="button" className="order-book-again" onClick={onRetry}>Try again</button>
        </>
      ) : (
        <>
          <QRCodeSVG
            value={pickupQr.token}
            size={176}
            level="M"
            includeMargin
            title={`Active pickup QR code for order ${orderCode}`}
          />
          <p>Show this active QR to staff when you pick up your laundry.</p>
        </>
      )}
    </section>
  );
}

/* =====================================================================
   PAYMENT SUMMARY (Sidebar)
   ===================================================================== */
function PaymentSummary({
  finalWeight,
  estimatedWeight,
  pricePerKg,
  addOns,
  total,
  paymentStatus,
  paymentMethod,
  paymentDate,
  paymentReference,
}) {
  const hasFinalWeight = finalWeight > 0;
  const billingWeight = hasFinalWeight ? finalWeight : estimatedWeight;
  const basePrice = billingWeight * pricePerKg;

  return (
    <section className="payment-card">
      <h2 className="card-heading">Payment summary</h2>

      <div className="payment-rows">
        <div className="payment-row">
          <span className="payment-label">{hasFinalWeight ? "Base" : "Estimated base"} ({billingWeight} kg × ₱{pricePerKg}/kg)</span>
          <span className="payment-value">₱{basePrice}</span>
        </div>

        {estimatedWeight && hasFinalWeight && finalWeight !== estimatedWeight && (
          <div className="weight-comparison">
            <PictureIcon name="scale" size={14} />
            <span className="weight-est">Estimated {estimatedWeight} kg</span>
            <span className="weight-arrow">→</span>
            <span className="weight-final">Final {finalWeight} kg</span>
          </div>
        )}

        {addOns.length > 0 ? (
          addOns.map((addon, i) => (
            <div key={i} className="payment-row">
              <span className="payment-label">{addon.name}</span>
              <span className="payment-value">₱{addon.price}</span>
            </div>
          ))
        ) : (
          <div className="payment-row">
            <span className="payment-label">Add-ons</span>
            <span className="payment-value payment-muted">None</span>
          </div>
        )}
      </div>

      <div className="payment-divider" />

      <div className="payment-total-row">
        <span className="payment-total-label">{hasFinalWeight ? "Final total" : "Estimated total"}</span>
        <span className="payment-total-value">₱{total}</span>
      </div>

      {paymentStatus === "paid" ? (
        <div className="payment-status paid">
          <PictureIcon name="check" size={14} />
          <span>Paid</span>
          <span className="payment-status-method">via {paymentMethod === "Maya" ? "PayMaya" : paymentMethod}</span>
          <span className="payment-status-date">{formatDateTime(paymentDate)}</span>
        </div>
      ) : paymentStatus === "pending" ? (
        <div className="payment-status pending">
          <PictureIcon name="clock" size={14} />
          <span>Pending Verification</span>
          <span className="payment-status-method">via {paymentMethod}</span>
          {paymentReference && <span className="payment-status-reference">Ref: {paymentReference}</span>}
        </div>
      ) : (
        <div className="payment-status unpaid">
          <PictureIcon name="alert-circle" size={14} />
          <span>Unpaid</span>
          <span className="payment-status-amount">₱{total} due</span>
        </div>
      )}

    </section>
  );
}
