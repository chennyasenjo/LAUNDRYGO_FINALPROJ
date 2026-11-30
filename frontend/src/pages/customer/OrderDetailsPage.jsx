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
import { getMyOrders, getAddOnCatalog } from "../../services/orderService.js";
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
  pending: {
    title: "Your booking is awaiting approval",
    message: "We will update you when the shop confirms your booking.",
  },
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
    title: "This booking was declined",
    message: "Please contact the shop if you need help with this booking.",
  },
};

const STATUS_KEYS = ["received", "weighed", "paid", "washing", "drying", "folding", "ready", "released"];
const statusKey = (status) => status === "Pending Approval" ? "pending"
  : status === "Ready for Pickup" ? "ready"
    : String(status || "").toLowerCase().replaceAll(" ", "_") === "rejected" ? "rejected"
      : String(status || "").toLowerCase().replaceAll(" ", "_");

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
  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([getMyOrders(), getAddOnCatalog()])
      .then(([items, addonCatalog]) => {
        const item = items.find((candidate) => candidate.id === id);
        if (!item) throw new Error("We couldn't find that order in your account.");
        const key = statusKey(item.status);
        const addOns = (item.addOns || []).map((name) => {
          const catalogItem = addonCatalog.find((addon) => addon.name === name);
          return { name, price: catalogItem?.pricePerLoad ?? 0 };
        });
        const payment = key === "paid" || STATUS_KEYS.indexOf(key) > 2;
        const orderStatusIndex = STATUS_KEYS.indexOf(key);
        const requested = item.requestedAt ? new Date(item.requestedAt) : null;
        setOrder({
          id: item.id,
          service: item.service,
          status: key,
          currentStep: Math.max(0, orderStatusIndex),
          isBooking: key === "pending",
          estimatedReady: null,
          activity: [...(item.statusHistory || [])].reverse().map((event) => ({
            event: event.reason || `Status updated to ${event.status}`,
            timestamp: event.changedAt,
          })),
          dropOffDate: requested ? requested.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "—",
          dropOffTime: requested ? requested.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) : "—",
          bags: item.bagsCount ?? "—",
          specialInstructions: item.notes || "",
          estimatedWeight: item.estimatedWeightKg,
          finalWeight: 0,
          pricePerKg: item.estimatedWeightKg ? Number(item.estimatedTotal) / Number(item.estimatedWeightKg) : 0,
          addOns,
          total: Number(item.estimatedTotal || 0),
          paymentStatus: payment ? "paid" : "unpaid",
          paymentMethod: item.preferredPaymentMethod,
          paymentDate: item.statusHistory?.findLast((event) => event.status === "Paid")?.changedAt || null,
          shopName: "LaundryGo",
          shopAddress: "Contact the shop for location details.",
          shopHours: "Contact the shop for operating hours.",
          shopPhone: "",
        });
      })
      .catch((error) => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const [showAllActivity, setShowAllActivity] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  if (loading) return <div className="order-page"><p role="status">Loading order…</p></div>;
  if (loadError || !order) return <div className="order-page"><button type="button" className="header-back-btn" onClick={() => navigate("/orders")}>Back to orders</button><p role="alert">{loadError || "Order not found."}</p></div>;

  const statusInfo = STATUS_MESSAGES[order.status] || STATUS_MESSAGES.pending;
  const StepIcon = STEP_CONFIG[order.currentStep]?.icon || PackageCheck;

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

          <HelpCard
            shopName={order.shopName}
            shopAddress={order.shopAddress}
            shopHours={order.shopHours}
            shopPhone={order.shopPhone}
          />

          {order.isBooking && (
            <button
              type="button"
              className="cancel-booking-btn"
              onClick={() => setShowCancelDialog(true)}
            >
              Cancel booking
            </button>
          )}
        </aside>
      </div>

      {/* Cancel Dialog */}
      {showCancelDialog && (
        <div className="dialog-overlay" onClick={() => setShowCancelDialog(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h2 className="dialog-title">Cancel booking?</h2>
            <p className="dialog-text">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>
            <div className="dialog-actions">
              <button
                type="button"
                className="dialog-btn-secondary"
                onClick={() => setShowCancelDialog(false)}
              >
                Keep booking
              </button>
              <button type="button" className="dialog-btn-danger" onClick={() => {}}>
                Cancel booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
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
  const visibleWeight = finalWeight || estimatedWeight || 0;
  const basePrice = visibleWeight * pricePerKg;

  return (
    <section className="payment-card">
      <h2 className="card-heading">Payment summary</h2>

      <div className="payment-rows">
        <div className="payment-row">
          <span className="payment-label">{finalWeight ? "Base" : "Estimated base"} ({visibleWeight} kg × ₱{pricePerKg}/kg)</span>
          <span className="payment-value">₱{basePrice}</span>
        </div>

        {finalWeight && estimatedWeight && finalWeight !== estimatedWeight && (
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
        <span className="payment-total-label">Estimated total</span>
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
function HelpCard({ shopName, shopAddress, shopHours, shopPhone }) {
  return (
    <section className="help-card">
      <h2 className="card-heading">Need help?</h2>
      <div className="help-content">
        <p className="help-shop-name">{shopName}</p>
        <p className="help-shop-address">{shopAddress}</p>
        <p className="help-shop-hours">{shopHours}</p>

        <a className="contact-btn" href={shopPhone ? `tel:${shopPhone}` : undefined} aria-disabled={!shopPhone}>
          <Phone size={16} />
          Contact shop
        </a>

        <button type="button" className="report-link">
          Report a problem
        </button>
      </div>
    </section>
  );
}
