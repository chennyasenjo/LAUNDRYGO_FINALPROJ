import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  PackageCheck,
  Scale,
  Wallet,
  WashingMachine,
  Wind,
  Shirt,
  Package,
  CheckCircle,
  ArrowLeft,
  Bell,
  Phone,
  Download,
  AlertCircle,
  Check,
} from "lucide-react";
import { confirmPayment, FLOW, getOrder, getOrders, validatePaymentForm } from "../../services/adminService.js";
import { getCurrentCustomer } from "../../services/authService.js";
import { useStore } from "../admin/AdminUI.jsx";
import "./OrderDetailsPage.css";

/* =====================================================================
   OrderDetailsPage.jsx  –  Redesigned LaundryGo Order Details
   Clean, two-column layout with status card, activity timeline,
   order details, and payment summary sidebar.
   Route: /orders/:id
   ===================================================================== */

// Step configuration with icons
const STEP_CONFIG = [
  { key: "received", label: "Received", icon: PackageCheck },
  { key: "weighed", label: "Weighed", icon: Scale },
  { key: "paid", label: "Paid", icon: Wallet },
  { key: "washing", label: "Washing", icon: WashingMachine },
  { key: "drying", label: "Drying", icon: Wind },
  { key: "folding", label: "Folding", icon: Shirt },
  { key: "ready", label: "Ready", icon: Package },
  { key: "released", label: "Released", icon: CheckCircle },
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

export default function OrderDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const storedOrder = useStore(() => getOrder(id), [id]);
  const [customer, setCustomer] = useState(null);
  const [showAllActivity, setShowAllActivity] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentCustomer().then(account => { if (active) setCustomer(account); });
    return () => { active = false; };
  }, []);

  const ownsOrder = Boolean(storedOrder && customer && (
    storedOrder.customerId
      ? storedOrder.customerId === customer.id
      : (customer.phone && storedOrder.phone === customer.phone) || storedOrder.customer === customer.name
  ));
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
    dropOffDate: storedOrder.scheduledAt || storedOrder.createdAt,
    dropOffTime: "",
    bags: storedOrder.bags || "Not specified",
    addOns: storedOrder.addOns || [],
    specialInstructions: storedOrder.notes || "",
  } : null;
  const statusInfo = storedOrder?.status === "Pending Approval"
    ? { title: "Booking awaiting approval", message: "The shop will review your booking shortly." }
    : order && STATUS_MESSAGES[order.status];
  const StepIcon = order ? STEP_CONFIG[order.currentStep]?.icon || PackageCheck : PackageCheck;
  if (!customer || !storedOrder) return <div className="order-page"><main className="order-container"><p role="status">Loading order details…</p></main></div>;
  if (!ownsOrder) return <div className="order-page"><main className="order-container"><section className="details-card"><h1>Order not found</h1><p>This order is not linked to your customer account.</p><button type="button" className="dialog-btn-secondary" onClick={() => navigate("/orders")}>Back to my orders</button></section></main></div>;

  return (
    <div className="order-page">
      {/* Slim header */}
      <header className="order-header">
        <button
          type="button"
          className="header-back-btn"
          onClick={() => navigate("/orders")}
          aria-label="Go back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="header-title-group">
          <h1 className="header-title">
            {order.isBooking ? `Booking #${order.id}` : `Order #${order.id}`}
          </h1>
          <p className="header-subtitle">{order.service}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => navigate("/alerts")}
            aria-label="Notifications"
          >
            <Bell size={18} />
          </button>
          <button
            type="button"
            className="header-avatar"
            onClick={() => navigate("/profile")}
            aria-label="Profile"
          >
            MS
          </button>
        </div>
      </header>

      {/* Main two-column layout */}
      <div className="order-container">
        <main className="order-main">
          {/* Status Card */}
          <StatusCard
            icon={StepIcon}
            title={statusInfo.title}
            message={statusInfo.message}
            estimatedReady={order.estimatedReady}
            currentStep={order.currentStep}
            steps={STEP_CONFIG}
            status={order.status}
            isBooking={order.isBooking}
          />

          {/* Activity Timeline */}
          <ActivityTimeline
            activity={order.activity}
            showAll={showAllActivity}
            onToggle={() => setShowAllActivity(!showAllActivity)}
          />

          {/* Order Details */}
          <OrderDetailsCard
            service={order.service}
            dropOffDate={order.dropOffDate}
            dropOffTime={order.dropOffTime}
            bags={order.bags}
            specialInstructions={order.specialInstructions}
          />
        </main>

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
          />
          {storedOrder.status === "Weighed" && storedOrder.payment?.state !== "paid" && (
            <CustomerPaymentForm
              key={`${storedOrder.id}-${storedOrder.total}-${storedOrder.payment?.method || ""}`}
              order={storedOrder}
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
  );
}

function CustomerPaymentForm({ order }) {
  const [method, setMethod] = useState(order.payment?.method || "Cash");
  const [amount, setAmount] = useState(String(order.total));
  const [reference, setReference] = useState("");
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const formErrors = validatePaymentForm({ method, amount, reference }, order, getOrders());
  const showError = field => ((touched[field] || submitted) && formErrors[field]) || errors[field] || "";

  function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(formErrors).length) return;
    const result = confirmPayment(order.id, { method, amount, reference });
    if (!result.ok) {
      setErrors(result.errors || { form: result.error || "Could not confirm payment." });
      return;
    }
    setErrors({});
    setSubmitted(false);
  }

  return (
    <section className="payment-card">
      <h2 className="card-heading">Pay this order</h2>
      <p>Amount due: ₱{Number(order.total).toFixed(2)}</p>
      <form className="customer-payment-form" onSubmit={submit} noValidate>
        <label>Payment method
          <select value={method} onChange={event => { setMethod(event.target.value); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, method: true }))}>
            <option>Cash</option><option>GCash</option><option>Maya</option>
          </select>
          {showError("method") && <small role="alert">{showError("method")}</small>}
        </label>
        <label>Amount paid
          <input inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, amount: true }))} />
          {showError("amount") && <small role="alert">{showError("amount")}</small>}
        </label>
        {method !== "Cash" && <label>Reference number
          <input value={reference} maxLength={20} onChange={event => { setReference(event.target.value); setErrors({}); }} onBlur={() => setTouched(value => ({ ...value, reference: true }))} />
          {showError("reference") && <small role="alert">{showError("reference")}</small>}
        </label>}
        {errors.form && <p role="alert">{errors.form}</p>}
        <button type="submit" className="dialog-btn-secondary">Confirm payment</button>
      </form>
    </section>
  );
}

/* =====================================================================
   STATUS CARD
   ===================================================================== */
function StatusCard({ icon: Icon, title, message, estimatedReady, currentStep, steps, status, isBooking }) {
  return (
    <section className="status-card">
      <div className="status-header">
        <div className="status-icon-tile">
          <Icon size={24} />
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

      <OrderStepper currentStep={currentStep} steps={steps} />
    </section>
  );
}

/* =====================================================================
   ORDER STEPPER
   ===================================================================== */
function OrderStepper({ currentStep, steps }) {
  return (
    <div className="stepper-wrapper">
      <p className="stepper-label">Step {currentStep + 1} of {steps.length}</p>
      <div className="stepper">
        {steps.map((step, index) => {
          const isDone = index < currentStep;
          const isCurrent = index === currentStep;

          return (
            <div key={step.key} className="stepper-item">
              <div className={`stepper-circle ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}>
                {isDone ? <Check size={14} /> : isCurrent ? <div className="stepper-pulse" /> : null}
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
function OrderDetailsCard({ service, dropOffDate, dropOffTime, bags, specialInstructions }) {
  return (
    <section className="details-card">
      <h2 className="card-heading">Order details</h2>
      <div className="details-grid">
        <div className="detail-item">
          <span className="detail-label">Service</span>
          <span className="detail-value">{service}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Drop-off date</span>
          <span className="detail-value">{dropOffDate}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Drop-off time</span>
          <span className="detail-value">{dropOffTime}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Bags / items</span>
          <span className="detail-value">{bags}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Special instructions</span>
          <span className="detail-value detail-muted">
            {specialInstructions || "None"}
          </span>
        </div>
      </div>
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
}) {
  const basePrice = finalWeight * pricePerKg;

  return (
    <section className="payment-card">
      <h2 className="card-heading">Payment summary</h2>

      <div className="payment-rows">
        <div className="payment-row">
          <span className="payment-label">Base ({finalWeight} kg × ₱{pricePerKg}/kg)</span>
          <span className="payment-value">₱{basePrice}</span>
        </div>

        {estimatedWeight && finalWeight !== estimatedWeight && (
          <div className="weight-comparison">
            <Scale size={14} />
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
        <span className="payment-total-label">Total</span>
        <span className="payment-total-value">₱{total}</span>
      </div>

      {paymentStatus === "paid" ? (
        <div className="payment-status paid">
          <Check size={14} />
          <span>Paid</span>
          <span className="payment-status-method">via {paymentMethod}</span>
          <span className="payment-status-date">{formatDateTime(paymentDate)}</span>
        </div>
      ) : (
        <div className="payment-status unpaid">
          <AlertCircle size={14} />
          <span>Unpaid</span>
          <span className="payment-status-amount">₱{total} due</span>
        </div>
      )}

      {paymentStatus === "paid" && (
        <button type="button" className="download-btn">
          <Download size={16} />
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
          <Phone size={16} />
          Contact shop
        </button>

        <button type="button" className="report-link">
          Report a problem
        </button>
      </div>
    </section>
  );
}
