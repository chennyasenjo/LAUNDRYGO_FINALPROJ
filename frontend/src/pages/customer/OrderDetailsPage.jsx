import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import { FLOW, peso } from "../../services/adminService.js";
import { getCurrentCustomer } from "../../services/authService.js";
import {
  completeSandboxGcashPayment,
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

function formatReceiptDate(timestamp) {
  if (!timestamp) return "—";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function escapeReceiptHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character]);
}

function downloadGcashReceipt(receipt) {
  const rows = [
    ["Service Availed", receipt.service],
    ["Order ID", receipt.orderId],
    [receipt.weightLabel, receipt.weight ? `${receipt.weight} kg` : "—"],
    ["GCash Reference", receipt.reference || "—"],
    ["Date / Time", receipt.paidAt],
  ].map(([label, value]) => (
    `<tr><th>${escapeReceiptHtml(label)}</th><td>${escapeReceiptHtml(value)}</td></tr>`
  )).join("");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LaundryGo GCash Receipt</title>
<style>body{margin:0;padding:24px;background:#eef5f4;color:#17333a;font:15px Arial,sans-serif}.receipt{max-width:620px;margin:auto;padding:28px;background:#fff;border:1px solid #d8e7e5;border-radius:16px}.header{margin:-28px -28px 24px;padding:24px;background:#183d43;color:#fff}.header strong{display:block;font-size:20px}.header span{display:block;margin-top:6px;color:#b9dad5}.badge{display:inline-block;padding:8px 12px;border:1px solid #b9dfca;border-radius:999px;background:#e8f7ef;color:#13784d;font-weight:700}h1{margin:22px 0 4px;color:#183d43;font-size:30px}table{width:100%;margin-top:24px;border-collapse:collapse}th,td{padding:12px 0;border-bottom:1px solid #edf2f1;text-align:left;overflow-wrap:anywhere}td{text-align:right;font-weight:700}p{margin-top:24px;color:#60787d}</style></head>
<body><main class="receipt"><header class="header"><strong>LaundryGo</strong><span>Digital GCash Receipt</span></header>
<span class="badge">Successful Payment through GCash</span>
<h1>₱${escapeReceiptHtml(receipt.amount)}</h1><div>Amount Paid</div>
<table>${rows}</table>
<p>Hello ${escapeReceiptHtml(receipt.customerName)}, thank you for your GCash payment.</p>
<p>Counter note: Present this digital receipt or your in-app GCash receipt pass to the assigned staff for verification.</p>
</main></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeOrderId = String(receipt.orderId || "order").replace(/[^A-Za-z0-9_-]/g, "_");
  link.href = url;
  link.download = `LaundryGo-GCash-Receipt-${safeOrderId}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
          {order.paymentStatus === "paid" && order.paymentMethod === "GCash" ? (
            <GcashReceiptCard
              customerName={order.customer}
              serviceName={order.service}
              orderCode={order.id}
              finalWeight={order.finalWeight}
              estimatedWeight={order.estimatedWeight}
              paidAmount={order.payment.amount}
              total={order.total}
              paymentDate={order.paymentDate}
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
          {order.status === "weighed" && order.paymentMethod === "GCash" && order.paymentStatus !== "paid" && (
            <GcashReferenceForm
              orderCode={order.id}
<<<<<<< HEAD
              // A submitted GCash reference is still pending, so it does not reduce the amount due.
              amount={order.total}
=======
              serviceName={order.service}
              amount={Math.max(order.total - (storedOrder.payment?.amount || 0), 0)}
>>>>>>> bbd59baea339e3730614a2362e08dae60a0e5da1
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
function GcashReferenceForm({ orderCode, serviceName, amount, settings, settingsError, payment }) {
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
          <p className="gcash-sandbox-pay-amount">Pay exactly <strong>₱{amountDue}</strong></p>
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
      <details className="gcash-manual-payment" defaultOpen={!sandboxMode || payment?.state === "pending"}>
        <summary>{sandboxMode ? "Submit a real GCash reference instead" : "Submit GCash reference"}</summary>
        {settingsError ? (
          <p className="gcash-payment-error" role="alert">{settingsError}</p>
        ) : (
          <div className="gcash-shop-details">
            <span>Send exactly <strong>₱{amountDue}</strong> to:</span>
            <strong>{settings?.gcashAccountName || "Shop GCash account"}</strong>
            <span>{settings?.gcashNumber || "GCash number not configured"}</span>
          </div>
        )}
        {!settingsError && settings?.gcashNumber && (
          <div className="gcash-qr-payment">
            <div className="gcash-qr-frame">
              {hasCustomQr ? (
                <img
                  src={qrImageUrl}
                  alt={`GCash QR code for ${settings.gcashAccountName || "the shop"}`}
                  onError={() => setQrImageFailed(true)}
                />
              ) : (
                <>
                  <QRCodeSVG
                    value={demoQrValue}
                    size={176}
                    level="H"
                    includeMargin
                    title="LaundryGo demo GCash QR preview"
                  />
                  <span className="gcash-qr-demo-badge">DEMO QR</span>
                </>
              )}
            </div>
            <div className="gcash-qr-instructions">
              <span className="gcash-qr-amount-label">Exact amount due</span>
              <strong>₱{amountDue}</strong>
              <p>Scan QR or send to the shop GCash account, then enter your reference number below.</p>
              {!hasCustomQr && (
                <small>
                  This generated QR is for preview only. Configure the shop’s real GCash QR image in Admin Shop Settings for scan-to-pay.
                </small>
              )}
            </div>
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

function GcashReceiptCard({
  customerName,
  serviceName,
  orderCode,
  finalWeight,
  estimatedWeight,
  paidAmount,
  total,
  paymentDate,
  paymentReference,
}) {
  const amountPaid = Number(paidAmount || total || 0);
  const weightLabel = finalWeight > 0 ? "Final Weight" : "Estimated Weight";
  const weight = finalWeight > 0 ? finalWeight : estimatedWeight;
  const formattedDate = formatReceiptDate(paymentDate);

  return (
    <section className="payment-card gcash-receipt-state">
      <div className="gcash-paid-banner" role="status">
        <div className="gcash-paid-banner-copy">
          <span aria-hidden="true">✓</span>
          <div>
            <strong>Paid via GCash</strong>
            <small>{formattedDate}</small>
          </div>
        </div>
        <button
          type="button"
          className="download-btn gcash-receipt-download"
          onClick={() => downloadGcashReceipt({
            customerName,
            service: serviceName || "Laundry service",
            orderId: orderCode,
            weightLabel,
            weight,
            amount: amountPaid.toFixed(2),
            reference: paymentReference,
            paidAt: formattedDate,
          })}
        >
          <PictureIcon name="download" size={16} />
          Download receipt
        </button>
      </div>
      <section className="gcash-payment-receipt" aria-labelledby="gcash-receipt-title">
        <h2 id="gcash-receipt-title">GCash Payment Receipt</h2>
        <div className="gcash-receipt-badges">
          <strong>✓ Successful Payment through GCash</strong>
          <span>Counter Verified</span>
        </div>
        <p className="gcash-receipt-amount">₱{amountPaid.toFixed(2)}</p>
        <dl className="gcash-receipt-details">
          <div><dt>Service Availed</dt><dd>{serviceName || "—"}</dd></div>
          <div><dt>Order ID</dt><dd>{orderCode}</dd></div>
          <div><dt>{weightLabel}</dt><dd>{weight ? `${weight} kg` : "—"}</dd></div>
          <div><dt>GCash Reference</dt><dd>{paymentReference || "—"}</dd></div>
          <div><dt>Date / Time</dt><dd>{formattedDate}</dd></div>
        </dl>
      </section>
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
