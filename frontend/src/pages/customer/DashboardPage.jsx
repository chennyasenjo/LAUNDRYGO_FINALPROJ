import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout, { CustomerUnreadCountContext } from "../../components/CustomerLayout.jsx";

import { FLOW, peso } from "../../services/adminService.js";
import { getCustomerOrders } from "../../services/customerPortalData.js";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import useCustomerOrders from "../../hooks/useCustomerOrders.js";
import useCustomerCatalog from "../../hooks/useCustomerCatalog.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import { getServicePicture } from "../admin/AdminUI.jsx";
import "./DashboardPage.css";

/* =====================================================================
   DashboardPage.jsx  –  Redesigned LaundryGo Customer Dashboard
   Clean, organized layout with a bold hero order card
   Route: /dashboard
   ===================================================================== */

// Step configuration with icons
const STEP_CONFIG = [
  { key: "received", label: "Received", icon: "package" },
  { key: "weighed", label: "Weighed", icon: "scale" },
  { key: "paid", label: "Paid", icon: "wallet" },
  { key: "washing", label: "Washing", icon: "wash-machine" },
  { key: "drying", label: "Drying", icon: "heavy" },
  { key: "folding", label: "Folding", icon: "shirt" },
  { key: "ready", label: "Ready for Pickup", icon: "package" },
  { key: "released", label: "Released", icon: "shield-check" },
];

// Service icons mapping
const PROMO_IMAGES = [
  "/images/hero-laundromat.png",
  "/images/service-wash-fold.jpg",
  "/images/service-wash-press.jpg",
  "/images/service-heavy-laundry.jpg",
];

const CUSTOMER_FEEDBACK_KEY = "laundrygo_customer_feedback_v1";

export function FeedbackDialog({ customerId = "", customerName, customerPhoto = "", onClose }) {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [publicConsent, setPublicConsent] = useState(false);

  const submitFeedback = (event) => {
    event.preventDefault();
    const text = message.trim();
    if (!text) {
      setNotice("Please write a short comment before submitting.");
      return;
    }
    if (!publicConsent) {
      setNotice("Please confirm if you want your name and profile photo shown with your feedback.");
      return;
    }
    try {
      const existing = JSON.parse(window.localStorage.getItem(CUSTOMER_FEEDBACK_KEY) || "[]");
      const entries = Array.isArray(existing) ? existing : [];
      entries.push({
        id: window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        customerId: customerId != null ? String(customerId) : "",
        name: customerName || "LaundryGO customer",
        photo: customerPhoto || "",
        rating,
        text,
        createdAt: new Date().toISOString(),
      });
      window.localStorage.setItem(CUSTOMER_FEEDBACK_KEY, JSON.stringify(entries));
      window.dispatchEvent(new Event("laundrygo-feedback-updated"));
      setNotice("Thanks! Your feedback is now visible on this browser’s landing page.");
      setMessage("");
    } catch {
      setNotice("Feedback could not be saved in this browser. Please check its storage settings.");
    }
  };

  return (
    <div className="customer-feedback-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="customer-feedback-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-feedback-title">
        <button type="button" className="customer-feedback-close" onClick={onClose} aria-label="Close feedback form" title="Close">
          <PictureIcon name="x" size={19} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <span className="customer-feedback-kicker">YOUR EXPERIENCE</span>
        <h2 id="customer-feedback-title">Share your feedback</h2>
        <p>Tell us how your LaundryGO experience went.</p>
        <form onSubmit={submitFeedback}>
          <fieldset className="customer-feedback-rating">
            <legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} star${value > 1 ? "s" : ""}`} aria-pressed={rating === value}>
                <PictureIcon name="star" size={27} className={value <= rating ? "is-selected" : ""} />
              </button>
            ))}
          </fieldset>
          <label className="customer-feedback-label" htmlFor="customer-feedback-message">Your comments</label>
          <textarea id="customer-feedback-message" value={message} onChange={(event) => setMessage(event.target.value.slice(0, 500))} maxLength={500} rows={4} placeholder="What went well? What could be better?" required />
          <label className="customer-feedback-public-consent">
            <input type="checkbox" checked={publicConsent} onChange={(event) => setPublicConsent(event.target.checked)} />
            <span>Show my name, profile photo, and feedback on this browser’s LaundryGO landing page.</span>
          </label>
          <div className="customer-feedback-form-footer">
            <span>{message.length}/500</span>
            <button type="submit" className="customer-feedback-submit">Submit feedback</button>
          </div>
          {notice && <p className="customer-feedback-notice" role="status">{notice}</p>}
        </form>
      </section>
    </div>
  );
}

function toPromo(promotion, coverUrl) {
  const discount = Number(promotion.discountPercent);
  const discountLabel = Number.isFinite(discount) ? `${discount}% OFF` : "CURRENT OFFER";
  return {
    id: "shop-promotion",
    headline: promotion.title.toUpperCase(),
    description: promotion.description || (Number.isFinite(discount) ? `${discount}% off` : "See our current laundry offer."),
    validFrom: promotion.startsOn,
    validUntil: promotion.endsOn,
    coverImage: coverUrl || "/images/hero-commercial-laundry.jpg",
    accent: "#25A9BA",
    badge: promotion.title.toUpperCase(),
    sticker: { text: discountLabel },
  };
}

function toShopInfo(settings) {
  if (!settings) return { name: "", address: "", todayHours: "Hours unavailable", isOpen: false, notice: "" };
  const shopNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][shopNow.getDay()];
  const today = settings.schedule?.find((day) => day.day === dayName);
  const formatTime = (value) => {
    if (!value) return "";
    const [hour, minute] = value.split(":").map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
  };
  const todayHours = !today
    ? "Hours unavailable"
    : today.isClosed ? "Closed today" : `${formatTime(today.opensAt)} - ${formatTime(today.closesAt)}`;
  const now = shopNow;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const opensAt = today?.opensAt?.split(":").map(Number) || [];
  const closesAt = today?.closesAt?.split(":").map(Number) || [];
  const isOpen = Boolean(settings.acceptingBookings && today && !today.isClosed
    && nowMinutes >= opensAt[0] * 60 + opensAt[1]
    && nowMinutes < closesAt[0] * 60 + closesAt[1]);
  return {
    name: settings.businessName || "",
    address: settings.address || settings.location || "",
    todayHours,
    isOpen,
    notice: settings.shopNotice || "",
  };
}

// Select the order to highlight (priority: ready, in-progress, pending)
function selectFocusOrder(orders) {
  const orderList = Object.values(orders);
  
  // Priority 1: Ready for pickup
  const ready = orderList.find(o => o.status === "ready");
  if (ready) return ready;
  
  // Priority 2: In progress (not received, not released)
  const inProgress = orderList.find(o => 
    o.status !== "received" && o.status !== "released" && !o.isBooking
  );
  if (inProgress) return inProgress;
  
  // Priority 3: Pending approval
  const pending = orderList.find(o => o.isBooking);
  if (pending) return pending;
  
  return null;
}

function toCustomerOrder(order) {
  const statusMap = {
    "Pending Approval": "received",
    Received: "received",
    Weighed: "weighed",
    Paid: "paid",
    Washing: "washing",
    Drying: "drying",
    Folding: "folding",
    "Ready for Pickup": "ready",
    Released: "released",
    Rejected: "rejected",
  };
  const status = statusMap[order.status] || "received";
  const stageIndex = FLOW.indexOf(order.status);
  return {
    ...order,
    status,
    currentStep: Math.max(0, stageIndex),
    isBooking: order.status === "Pending Approval",
    estimatedWeight: order.estWeight,
    finalWeight: order.weight || 0,
    paymentStatus: order.payment?.state || "unpaid",
    paymentMethod: order.payment?.method || "",
    paymentDate: order.payment?.paidAt || "",
    activity: (order.history || []).map(item => ({ event: item.text, timestamp: item.at })),
    addOns: order.addOns || [],
    specialInstructions: order.notes || "",
    dropOffDate: order.scheduledAt || order.createdAt,
    dropOffTime: "",
  };
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const unreadCount = useContext(CustomerUnreadCountContext);
  const {
    services: serviceRecords,
    loading: serviceCatalogLoading,
    error: serviceCatalogError,
  } = useCustomerCatalog();
  const services = useMemo(() => serviceRecords.map((service) => ({
    id: service.code,
    code: service.code,
    name: service.name,
    description: service.description || "",
    pricePerKg: Number(service.pricePerKg),
    est: service.turnaroundHours ? `${service.turnaroundHours} hours` : "Turnaround varies",
    photo: getServicePicture(service.name).photo,
    active: true,
  })), [serviceRecords]);
  const { customer } = useCustomerSession();
  const { orders: storedOrders } = useCustomerOrders(customer);
  const { settings: shopSettings } = usePublicShopSettings();
  const user = {
    name: customer?.name || "",
    address: customer?.address || "",
  };
  const ownedOrders = getCustomerOrders(storedOrders, customer);
  const customerOrders = ownedOrders
    .filter(order => order.status !== "Rejected")
    .map(toCustomerOrder);
  const focusOrder = selectFocusOrder(customerOrders);
  const activePromos = shopSettings?.activePromotion
    ? [toPromo(shopSettings.activePromotion, shopSettings.coverUrl)]
    : [];
  const shopInfo = toShopInfo(shopSettings);

  return (
    <CustomerLayout>
      <div className="dashboard-page dashboard-page--topnav">
        <div className="dashboard-top-region">
          <div className="dashboard-top-inner">
            {/* Header */}
        <DashboardHeader
          user={user}
          unreadCount={unreadCount}
          onNotificationClick={() => navigate("/alerts")}
          onProfileClick={() => navigate("/profile")}
        />

        <QuickActions
          onBook={() => navigate("/book")}
          onOrders={() => navigate("/orders")}
          onPayment={() => navigate(focusOrder ? `/orders/${focusOrder.id}` : "/orders")}
          onNotifications={() => navigate("/alerts")}
        />
          </div>
        </div>

<div className="dashboard-container">
          {/* Featured offer */}
          <PromoCarousel 
            promos={activePromos}
            onBook={(promoId) => navigate(`/book?promo=${promoId}`)}
          />

          <div className="dashboard-content-grid">
            {focusOrder ? (
              <OrderInFocus
                order={focusOrder}
                onTrack={() => navigate(`/orders/${focusOrder.id}`)}
              />
            ) : (
              <section className="customer-empty-focus">
                <span className="customer-section-kicker">LAUNDRY IN PROGRESS</span>
                <h2>No active orders yet</h2>
                <p>Your current laundry status will show here after you book.</p>
                <button type="button" onClick={() => navigate("/book")}>Book laundry</button>
              </section>
            )}
            <ServicePhotoStrip
              services={services}
              onViewAll={() => navigate("/services")}
            />            <PreparationTips />
            <PickupSteps shop={shopInfo} />
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}

/* =====================================================================
   DASHBOARD HEADER
   ===================================================================== */
function DashboardHeader({ user, unreadCount, onNotificationClick, onProfileClick }) {
  const nameParts = user.name.trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] ? nameParts[0].charAt(0).toUpperCase() + nameParts[0].slice(1) : "There";
  const initials = nameParts.slice(0, 2).map(part => part[0].toUpperCase()).join("") || "MS";

  return (
    <header className="dashboard-home-header">
      <div className="dashboard-home-header__top">
        <div className="dashboard-home-brand">
          <img className="dashboard-home-brand__mark laundrygo-logo-image" src="/images/laundrygo-logo-reference.jpg" alt="" aria-hidden="true" />
          <div className="dashboard-home-brand__copy">
            <strong>LaundryGo</strong>
            <span>Fresh Clothes. Easy Tracking.</span>
          </div>
        </div>
        <div className="dashboard-home-header__actions">
          <button type="button" className="customer-header-icon" onClick={onNotificationClick} aria-label="Notifications">
            <PictureIcon name="bell" size={20} />
            {unreadCount > 0 && <span className="customer-header-unread" />}
          </button>
          <button type="button" className="customer-header-avatar" onClick={onProfileClick} aria-label="Open profile">
            {initials}
          </button>
        </div>
      </div>
      <div className="dashboard-home-greeting">
        <p>Good morning,</p>
        <h1>{firstName}! <span aria-hidden="true">👋</span></h1>
        <div className="dashboard-home-location">
          <PictureIcon name="map-pin" size={13} />
          <span>{user.address || "Cebu City, Cebu"}</span>
        </div>
      </div>
    </header>
  );
}
function QuickActions({ onBook, onOrders, onPayment, onNotifications }) {
  const actions = [
    { label: "Book Now", icon: "plus", tone: "teal", onClick: onBook },
    { label: "My Orders", icon: "orders", tone: "blue", onClick: onOrders },
    { label: "Payment", icon: "peso", tone: "purple", onClick: onPayment },
    { label: "Notifications", icon: "bell", tone: "orange", onClick: onNotifications },
  ];

  return (
    <nav className="customer-quick-actions" aria-label="Quick actions">
      {actions.map(action => (
        <button key={action.label} type="button" className="quick-action" onClick={action.onClick}>
          <span className={`customer-quick-icon ${action.tone}`}>
            <PictureIcon name={action.icon} size={36} />
          </span>
          <span>{action.label}</span>
        </button>
      ))}
    </nav>
  );
}

/* =====================================================================
   PROMO CAROUSEL - FULL VISUAL BANNER
   ===================================================================== */
function PromoCarousel({ promos, onBook }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [imageErrors, setImageErrors] = useState({});
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const prefersReducedMotion = typeof window !== "undefined"
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  
  const displayPromos = promos.flatMap((promo) => {
    const coverImages = [...new Set([promo.coverImage, ...PROMO_IMAGES].filter(Boolean))].slice(0, 4);
    return coverImages.map((coverImage, index) => ({
      ...promo,
      coverImage,
      slideId: promo.id + "-" + (index + 1),
    }));
  });
  const hasMultiple = displayPromos.length > 1;
  const activeIndex = displayPromos.length ? currentIndex % displayPromos.length : 0;
  
  // Auto-play with progress
  useEffect(() => {
    if (!hasMultiple || isPaused || prefersReducedMotion) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % displayPromos.length);
    }, 6000);
    
    return () => clearInterval(interval);
  }, [hasMultiple, isPaused, displayPromos.length, prefersReducedMotion, currentIndex]);

  if (displayPromos.length === 0) return null;
  
  const goToSlide = (index) => {
    setCurrentIndex(index);
  };
  
  const goToPrevious = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + displayPromos.length) % displayPromos.length);
  };
  
  const goToNext = (e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % displayPromos.length);
  };
  
  const handleImageError = (promoId) => {
    setImageErrors(prev => ({ ...prev, [promoId]: true }));
  };
  
  // Touch swipe support
  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };
  
  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };
  
  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;
    
    if (isLeftSwipe && hasMultiple) {
      goToNext();
    }
    if (isRightSwipe && hasMultiple) {
      goToPrevious();
    }
    
    setTouchStart(0);
    setTouchEnd(0);
  };
  
  return (
    <div className="promo-carousel-wrap">
      <div
        className="promo-banner"
        role="region"
        aria-roledescription="carousel"
        aria-label="Promotions"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {displayPromos.map((promo, index) => (
          <div
            key={promo.slideId}
            className={`promo-banner-slide ${index === activeIndex ? "active" : ""}`}
            aria-label={`${index + 1} of ${displayPromos.length}`}
          >
            {imageErrors[promo.slideId] || !promo.coverImage ? (
              <div className="promo-banner-fallback" style={{ background: promo.accent }}>
                <PictureIcon name="crown" size={64} />
              </div>
            ) : (
              <img
                src={promo.coverImage}
                alt=""
                className="promo-banner-image"
                onError={() => handleImageError(promo.slideId)}
                loading="lazy"
              />
            )}

            <div className="promo-banner-overlay" aria-hidden="true"></div>

            <div className="promo-banner-content">
              <h2 className="promo-banner-headline">
                {promo.headline} <PictureIcon name="wash-machine" size={16} aria-hidden="true" />
              </h2>
              <p className="promo-banner-description">{promo.description}</p>
              <strong className="promo-banner-value">{promo.sticker?.text}</strong>
              {promo.validFrom && promo.validUntil && (
                <p className="promo-banner-validity">
                  {new Date(promo.validFrom).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} – {new Date(promo.validUntil).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
              )}
              <div className="promo-banner-actions">
                <button
                  type="button"
                  className="promo-banner-cta"
                  onClick={() => onBook(promo.id)}
                >
                  BOOK NOW
                </button>
              </div>
            </div>
          </div>
        ))}

        <span className="promo-banner-count" aria-live="polite">
          {activeIndex + 1}/{displayPromos.length}
        </span>

        {hasMultiple && (
          <>
            <button
              type="button"
              className="promo-banner-arrow promo-banner-arrow-prev"
              onClick={goToPrevious}
              aria-label="Previous promo"
            >
              <PictureIcon name="chevron" size={28} />
            </button>

            <button
              type="button"
              className="promo-banner-arrow promo-banner-arrow-next"
              onClick={goToNext}
              aria-label="Next promo"
            >
              <PictureIcon name="chevron" size={28} />
            </button>
          </>
        )}
      </div>

      <div className="promo-banner-dots" aria-label="Promotion slides">
        {displayPromos.map((_, index) => (
          <button
            key={index}
            type="button"
            className={`promo-banner-dot ${index === activeIndex ? "active" : ""}`}
            onClick={() => goToSlide(index)}
            aria-label={`Go to promo ${index + 1}`}
            aria-current={index === activeIndex ? "true" : "false"}
          />
        ))}
      </div>
    </div>
  );
}

/* =====================================================================
   ORDER IN FOCUS - SLIM WHITE CARD
   ===================================================================== */
function OrderInFocus({ order, onTrack }) {
  const isReady = order.status === "ready";
  const stageIndex = Math.min(order.currentStep, STEP_CONFIG.length - 1);
  const statusLabel = order.isBooking
    ? "Pending Approval"
    : isReady
      ? "Ready for Pickup"
      : STEP_CONFIG[stageIndex]?.label || "In progress";
  const displayWeight = order.finalWeight > 0 ? order.finalWeight : order.estimatedWeight;

  return (
    <div className="order-card-slim">
      <div className="focus-order-heading">
        <div className="focus-order-copy">
          <span className="focus-section-title">Laundry in Progress</span>
          <h2>#{order.id}</h2>
          <p>{order.service}</p>
          {displayWeight > 0 && (
            <small>{order.finalWeight > 0 ? "Final" : "Estimated"} Weight: {displayWeight} kg</small>
          )}
        </div>
        <div className="focus-order-total">
          <strong>{peso(order.total)}</strong>
          <small>{order.finalWeight > 0 ? "Final Total" : "Estimated Total"}</small>
          <span className={`focus-status-chip ${isReady ? "ready" : order.isBooking ? "pending" : ""}`}>{statusLabel}</span>
        </div>
      </div>
      <div className="focus-order-stepper" aria-label={`Order progress: ${statusLabel}`}>
        {STEP_CONFIG.map((step, index) => {
          const done = !order.isBooking && index < stageIndex;
          const current = !order.isBooking && index === stageIndex;
          return (
            <div className={`focus-step ${done ? "done" : ""} ${current ? "current" : ""}`} key={step.key}>
              <span className="focus-step-circle">
                {done ? <PictureIcon name="check" size={16} /> : current ? <span /> : null}
              </span>
              <span>{step.label === "Ready for Pickup" ? <>Ready for<br />Pickup</> : step.label}</span>
            </div>
          );
        })}
      </div>
      <div className="focus-order-footer">
        <div>
          <span>Current Status</span>
          <strong>{statusLabel.toUpperCase()}</strong>
          <small>{order.isBooking ? "Waiting for shop approval" : "Order details update automatically"}</small>
        </div>
        <button type="button" onClick={onTrack}>{isReady ? "VIEW PICKUP CODE" : "TRACK ORDER"}</button>
      </div>
    </div>
  );
}

/* =====================================================================
   ACTIVE ORDERS CARD
   ===================================================================== */
function ActiveOrdersCard({ orders, totalCount, onOrderClick, onViewAll }) {
  const getStatusColor = (status) => {
    if (status === "received") return "amber";
    if (status === "ready") return "green";
    return "teal";
  };
  
  const getStatusLabel = (order) => {
    if (order.isBooking) return "Pending Approval";
    if (order.status === "ready") return "Ready for Pickup";
    if (order.status === "washing") return "Washing";
    if (order.status === "drying") return "Drying";
    if (order.status === "folding") return "Folding";
    return ["weighed", "paid"].includes(order.status) ? "Processing" : "In progress";
  };
  
  const getDisplayWeight = (order) => {
    // Show estimated weight if not yet weighed (finalWeight is 0 or missing)
    if (!order.finalWeight || order.finalWeight === 0) {
      return order.estimatedWeight ? `~${order.estimatedWeight} kg` : "Pending";
    }
    return `${order.finalWeight} kg`;
  };
  
  return (
    <section className="active-orders-card">
      <div className="active-orders-header">
        <div>
          <span className="customer-section-kicker">MY ORDERS</span>
          <h2 className="card-title">Active Orders</h2>
        </div>
        <button type="button" className="active-orders-see-all" onClick={onViewAll}>
          <span className="count-badge">{totalCount}</span> See All
        </button>
      </div>
      
      <div className="active-orders-list">
        {orders.length === 0 && (
          <p className="active-orders-empty">No other active orders.</p>
        )}
        {orders.map((order) => {
          const statusColor = getStatusColor(order.status);
          
          return (
            <button
              key={order.id}
              type="button"
              className={`active-order-row ${order.status === "ready" ? "ready" : order.isBooking ? "booking" : "active"}`}
              onClick={() => onOrderClick(order.id)}
            >
              <div className="active-order-content">
                <div className="active-order-topline">
                  <span className="active-order-number">#{order.id}</span>
                  <span className={`order-type-tag ${order.isBooking ? "booking" : order.status === "ready" ? "ready" : "active"}`}>
                    {order.isBooking ? "BOOKING" : order.status === "ready" ? "READY" : "ACTIVE"}
                  </span>
                  <span className="active-order-total">{peso(order.total)}</span>
                </div>
                <div className="active-order-bottomline">
                  <span>{getDisplayWeight(order)} · {order.service}</span>
                  <span className={`status-chip ${statusColor}`}>{getStatusLabel(order)}</span>
                </div>
                {order.status === "ready" && (
                  <span className="active-order-ready-note">
                    <PictureIcon name="circle-check" size={14} />
                    Ready to pick up!
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ServicePhotoStrip({ services, onViewAll }) {
  return (
    <section className="service-photo-section">
      <div className="service-photo-header">
        <h2 className="card-title">Our Services</h2>
        <button type="button" className="services-see-all" onClick={onViewAll}>
          See All
        </button>
      </div>

      {services.length > 0 ? (
        <div className="service-photo-grid">
          <button
            className="service-photo-card service-photo-composite"
            type="button"
            onClick={onViewAll}
            aria-label={`View ${services.slice(0, 2).map((service) => service.name).join(" and ")} services`}
          >
            {services.slice(0, 2).map((service) => {
              const picture = getServicePicture(service.name);
              // Use bundled full-resolution artwork; catalog photos may be low-resolution thumbnails.
              const image = picture.photo || service.photo;
              return (
                <span className="service-photo-panel" key={service.id}>
                  {image && <img src={image} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
                  <span className="service-photo-shade" aria-hidden="true" />
                  <span className="service-photo-label">{service.name}</span>
                </span>
              );
            })}
          </button>
        </div>
      ) : (
        <p className="service-photo-empty">No active services are available right now.</p>
      )}
    </section>
  );
}

function ServicesRow({ services, loading, error, onViewAll }) {
  return (
    <section className="services-section">
      <div className="services-header">
        <div>
          <span className="customer-section-kicker">SERVICES &amp; PRICING</span>
          <h2 className="card-title">What We Offer</h2>
        </div>
        <button type="button" className="services-see-all" onClick={onViewAll}>
          See All
        </button>
      </div>

      <div className="services-browse-note">
        <strong>Browse only — no booking here</strong>
        <span>To place an order, use Book Now on the quick actions above.</span>
      </div>
      {error && <p className="services-data-error" role="alert">{error}</p>}
      {loading && services.length === 0 && (
        <p className="services-data-loading" role="status">Loading available services…</p>
      )}

      <div className="services-grid">
        {services.map((service) => {
          const picture = getServicePicture(service.name);
          const image = service.photo || picture.photo;
          const turnaround = service.est
            ? (/^est\.?/i.test(service.est) || /confirm/i.test(service.est) ? service.est : "Est. " + service.est)
            : "Turnaround varies";

          return (
            <article key={service.id} className="service-card">
              <div className="service-image-wrap">
                <div className="service-image-fallback" aria-hidden="true">
                  <PictureIcon name={picture.icon || "fold"} size={40} />
                </div>
                {image && (
                  <img
                    className="service-image"
                    src={image}
                    alt=""
                    loading="lazy"
                    onError={(event) => event.currentTarget.remove()}
                  />
                )}
              </div>

              <div className="service-content">
                <div className="service-card-heading">
                  <h3 className="service-name">
                    {service.name} <PictureIcon name={picture.icon || "fold"} size={14} />
                  </h3>
                  <span className="service-price-chip">{peso(service.pricePerKg)}/kg</span>
                </div>
                {service.description && <p className="service-description">{service.description}</p>}
                <span className="service-turnaround">{turnaround}</span>
              </div>
            </article>
          );
        })}
        {!loading && services.length === 0 && (
          <p className="service-photo-empty">No active services are available right now.</p>
        )}
      </div>
    </section>
  );
}
const PREPARATION_TIPS = [
  { icon: "shirt", tone: "blue", title: "Sort by Color", text: "Separate lights, darks, and whites." },
  { icon: "search", tone: "orange", title: "Check Pockets", text: "Empty pockets before drop-off." },
  { icon: "receipt", tone: "purple", title: "Read Care Labels", text: "Point out delicate items to our team." },
  { icon: "package", tone: "green", title: "Use a Laundry Bag", text: "Keep your laundry together for drop-off." },
];

function PreparationTips() {
  return (
    <section className="preparation-section">
      <div className="customer-section-heading">
        <div>
          <span className="customer-section-kicker">HELPFUL TIPS</span>
          <h2>Laundry Preparation</h2>
        </div>
      </div>
      <div className="preparation-grid">
        {PREPARATION_TIPS.map(tip => (
          <article className="preparation-card" key={tip.title}>
            <span className={`preparation-icon ${tip.tone}`}><PictureIcon name={tip.icon} size={24} /></span>
            <h3>{tip.title}</h3>
            <p>{tip.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const PICKUP_STEPS = [
  { title: 'Wait for the "Ready for Pickup" notification', text: "Check Alerts when your order is ready." },
  { title: "Show your QR code at the counter", text: "Open the QR code on your ready order and show it to staff." },
  { title: "Claim and go!", text: "Staff will verify and release your laundry." },
];

function PickupSteps({ shop }) {
  return (
    <section className="pickup-help-section">
      <div className="customer-section-heading">
        <div>
          <span className="customer-section-kicker">PICKUP &amp; HELP</span>
          <h2>Getting Your Clothes Back</h2>
        </div>
      </div>
      <ol className="pickup-steps-card">
        {PICKUP_STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="pickup-step-number">{index + 1}</span>
            <div><h3>{step.title}</h3><p>{step.text}</p></div>
          </li>
        ))}
      </ol>
      <HelpCard shop={shop} />
    </section>
  );
}

function HelpCard({ shop }) {
  const location = shop.address || "Cebu City, Cebu";
  return (
    <aside className="dashboard-help-card">
      <span className="dashboard-help-icon"><PictureIcon name="message-square" size={20} /></span>
      <div><h2>Need Help?</h2><p>For questions about your laundry, ask the team at the store in {location}.</p></div>
    </aside>
  );
}
