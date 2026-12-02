import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import { FLOW, peso } from "../../services/adminService.js";
import { getCurrentCustomer } from "../../services/authService.js";
import { submitCustomerGcashReference } from "../../services/customerApiService.js";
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
    message: "Show your pickup code at the store.",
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
  const { orders, loading: ordersLoading, error: ordersError } = useCustomerOrders(customer);
  const { settings: shopSettings, error: shopSettingsError } = usePublicShopSettings();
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
  const statusInfo = storedOrder?.status === "Pending Approval"
    ? { title: "Booking awaiting approval", message: "The shop will review your booking shortly." }
    : order && STATUS_MESSAGES[order.status];
  const stepIcon = order ? STEP_CONFIG[order.currentStep]?.icon || "package" : "package";
  if (customerError || ordersError) return <CustomerLayout><div className="order-page"><div className="order-container"><p role="alert">{customerError || ordersError}</p></div></div></CustomerLayout>;
  if (!customer || ordersLoading) return <CustomerLayout><div className="order-page"><div className="order-container"><p role="status">Loading order details…</p></div></div></CustomerLayout>;
  if (!storedOrder) return <CustomerLayout><div className="order-page"><div className="order-container"><section className="details-card"><h1>Order not found</h1><p>This order is not linked to your customer account.</p><button type="button" className="dialog-btn-secondary" onClick={() => navigate("/orders")}>Back to my orders</button></section></div></div></CustomerLayout>;
  if (!ownsOrder) return <CustomerLayout><div className="order-page"><div className="order-container"><section className="details-card"><h1>Order not found</h1><p>This order is not linked to your customer account.</p><button type="button" className="dialog-btn-secondary" onClick={() => navigate("/orders")}>Back to my orders</button></section></div></div></CustomerLayout>;

  return (
    <CustomerLayout>
    <div className="order-page">
      {/* Slim header */}
      <header className="order-header">
        <button
          type="button"
          className="header-back-btn"
          onClick={() => navigate("/orders")}
          aria-label="Go back"
        >
          <PictureIcon name="arrow-left" size={18} />
        </button>
        <div className="header-title-group">
          <h1 className="header-title">
            {order.isBooking ? "Booking Details" : "Order Details"}
          </h1>
          <p className="header-subtitle">#{order.id} · {order.service}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => navigate("/alerts")}
            aria-label="Notifications"
          >
            <PictureIcon name="bell" size={18} />
          </button>
          <button
            type="button"
            className="header-avatar"
            onClick={() => navigate("/profile")}
            aria-label="Profile"
          >
            {customer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "JA"}
          </button>
        </div>
      </header>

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
            paidAmount={order.payment.amount}
            specialInstructions={order.specialInstructions}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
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
          {order.status === "weighed" && order.paymentMethod === "GCash" && order.paymentStatus !== "paid" && (
            <GcashReferenceForm
              orderCode={order.id}
              amount={Math.max(order.total - (storedOrder.payment?.amount || 0), 0)}
              settings={shopSettings}
              settingsError={shopSettingsError}
              payment={storedOrder.payment}
            />
          )}
          <HelpCard
            shopName={order.shopName}
            shopAddress={order.shopAddress}
            shopHours={order.shopHours}
          />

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
  paidAmount,
  specialInstructions,
  paymentMethod,
  paymentStatus,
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
            <tr><th scope="row">{isBooking ? "Actual weight" : "Actual weight"}</th><td>{finalWeight > 0 ? `${finalWeight} kg` : "Pending"}</td></tr>
            <tr><th scope="row">Bags / items</th><td>{bags || "Not specified"}</td></tr>
            <tr className="order-detail-total"><th scope="row">{isBooking ? "Estimated total" : "Total amount"}</th><td>{peso(numericTotal)}</td></tr>
            {!isBooking && <tr className="order-detail-balance"><th scope="row">Remaining balance</th><td>{peso(remainingBalance)}</td></tr>}
            <tr><th scope="row">Preferred payment</th><td>{paymentMethod || "Not specified"}</td></tr>
            <tr><th scope="row">Payment status</th><td>{paymentStatus === "paid" ? `✓ PAID via ${paymentMethod || "payment method"}` : "Unpaid"}</td></tr>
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
function GcashReferenceForm({ orderCode, amount, settings, settingsError, payment }) {
  const [form, setForm] = useState({ referenceNumber: "", senderPhone: "", note: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (payment?.state === "pending") {
      setForm({
        referenceNumber: payment.reference || "",
        senderPhone: payment.senderPhone || "",
        note: payment.note || "",
      });
    }
  }, [payment?.state, payment?.reference, payment?.senderPhone, payment?.note]);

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
      {settingsError ? (
        <p className="gcash-payment-error" role="alert">{settingsError}</p>
      ) : (
        <div className="gcash-shop-details">
          <span>Send exactly <strong>₱{Number(amount).toFixed(2)}</strong> to:</span>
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
        {error && <p className="gcash-payment-error" role="alert">{error}</p>}
        {success && <p className="gcash-payment-success" role="status">{success}</p>}
        {payment?.state === "pending" && (
          <p className="gcash-payment-pending" role="status">Your reference is awaiting Staff or Admin verification.</p>
        )}
        <button type="submit" disabled={submitting || !settings?.gcashNumber}>
          {submitting ? "Submitting…" : payment?.state === "pending" ? "Update reference" : "Submit reference"}
        </button>
      </form>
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

      {paymentStatus === "paid" && (
        <button type="button" className="download-btn">
          <PictureIcon name="download" size={16} />
          Download receipt
        </button>
      )}
    </section>
  );
}

/* =====================================================================
   HELP CARD (Sidebar)
   ===================================================================== */
function HelpCard({ shopName, shopAddress, shopHours }) {
  return (
    <section className="help-card">
      <h2 className="card-heading">Need help?</h2>
      <div className="help-content">
        <p className="help-shop-name">{shopName}</p>
        <p className="help-shop-address">{shopAddress}</p>
        <p className="help-shop-hours">{shopHours}</p>

        <button type="button" className="contact-btn">
          <PictureIcon name="phone" size={16} />
          Contact shop
        </button>

        <button type="button" className="report-link">
          Report a problem
        </button>
      </div>
    </section>
  );
}
