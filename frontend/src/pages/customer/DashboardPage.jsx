import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import CustomerPageHeader from "../../components/CustomerPageHeader.jsx";
import { getServices, FLOW, peso } from "../../services/adminService.js";
import { getCustomerOrders, getLoyaltyProgress } from "../../services/customerPortalData.js";
import useCustomerSession from "../../hooks/useCustomerSession.js";
import useCustomerOrders from "../../hooks/useCustomerOrders.js";
import usePublicShopSettings from "../../hooks/usePublicShopSettings.js";
import { getServicePicture, useStore } from "../admin/AdminUI.jsx";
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
const SERVICE_ICONS = {
  "wash-dry-fold": "fold",
  "wash-dry-press": "press",
  "heavy-laundry": "heavy",
  "comforter-curtains": "blanket",
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function toPromo(promotion, coverUrl) {
  const discount = Number(promotion.discountPercent);
  return {
    id: "shop-promotion",
    headline: promotion.title,
    description: promotion.description || `${discount}% off`,
    validFrom: promotion.startsOn,
    validUntil: promotion.endsOn,
    coverImage: coverUrl || "",
    accent: "#25A9BA",
    badge: promotion.title.toUpperCase(),
    sticker: { text: `${discount}% OFF` },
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
  const services = useStore(getServices).filter(service => service.active);
  const { customer } = useCustomerSession();
  const { orders: storedOrders } = useCustomerOrders(customer);
  const { settings: shopSettings, error: shopSettingsError } = usePublicShopSettings();
  const user = {
    name: customer?.name || "",
    address: customer?.address || "",
  };
  const [unreadCount] = useState(0);

  const ownedOrders = getCustomerOrders(storedOrders, customer);
  const customerOrders = ownedOrders
    .filter(order => order.status !== "Rejected")
    .map(toCustomerOrder);
  const loyaltyProgress = getLoyaltyProgress(ownedOrders, shopSettings?.loyalty);
  const focusOrder = selectFocusOrder(customerOrders);
  const activePromos = shopSettings?.activePromotion
    ? [toPromo(shopSettings.activePromotion, shopSettings.coverUrl)]
    : [];
  const shopInfo = toShopInfo(shopSettings);
  
  const otherOrders = customerOrders
    .filter(order => order.status !== "released")
    .slice(0, 4);
  const activeOrdersCount = customerOrders.filter(order => order.status !== "released").length;
  const readyOrdersCount = customerOrders.filter(order => order.status === "ready").length;
  const completedOrdersCount = customerOrders.filter(order => order.status === "released").length;

  return (
    <CustomerLayout unreadCount={unreadCount} dashboardUser={user}>
      <div className="dashboard-page">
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

        <div className="dashboard-container">
          {/* Featured offer */}
          <PromoCarousel 
            promos={activePromos}
            onBook={(promoId) => navigate(`/book?promo=${promoId}`)}
          />

          <div className="dashboard-content-grid">
            <div className="dashboard-left-column">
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

              <ServicesRow
                services={services}
                onViewAll={() => navigate("/services")}
              />
            </div>

            <aside className="dashboard-right-stack">
              <LoyaltyCard progress={loyaltyProgress} />
              <ShopInfoCard shop={shopInfo} settingsError={shopSettingsError} />
              <HelpfulTips shop={shopInfo} />
            </aside>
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
  const greeting = getGreeting();
  const firstName = user.name.split(/\s+/)[0] || "there";
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || firstName[0].toUpperCase();
  
  return (
    <CustomerPageHeader
      title={
        <>
          <span className="customer-greeting-time">{greeting},</span>
          <span className="customer-greeting-name">{firstName}! <span aria-hidden="true">👋</span></span>
        </>
      }
      userName={user.name}
      subtitle={
        <span className="customer-dashboard-address">
          <PictureIcon name="map-pin" size={20} />
          <span>{user.address || "Cebu City, Cebu"}</span>
        </span>
      }
      showBookNow={false}
      actions={
        <div className="customer-dashboard-header-actions">
          <button type="button" className="customer-header-icon" onClick={onNotificationClick} aria-label="Notifications">
            <PictureIcon name="bell" size={28} />
            {unreadCount > 0 && <span className="customer-header-unread" />}
          </button>
          <button type="button" className="customer-header-avatar" onClick={onProfileClick} aria-label="Open profile">
            {initials}
          </button>
        </div>
      }
    />
  );
}

function QuickActions({ onBook, onOrders, onPayment, onNotifications }) {
  const actions = [
    { label: "Book Now", icon: "plus", tone: "teal", onClick: onBook },
    { label: "My Orders", icon: "orders", tone: "blue", onClick: onOrders },
    { label: "Payment", icon: "credit-card", tone: "purple", onClick: onPayment },
    { label: "Notifications", icon: "bell", tone: "orange", onClick: onNotifications },
  ];

  return (
    <nav className="customer-quick-actions" aria-label="Quick actions">
      {actions.map(action => (
        <button className="quick-action" key={action.label} type="button" onClick={action.onClick}>
          <span className={`customer-quick-icon ${action.tone}`}>
            <PictureIcon name={action.icon} size={36} />
          </span>
          <span>{action.label}</span>
        </button>
      ))}
    </nav>
  );
}

function DashboardStats({ activeOrders, readyOrders, completedOrders }) {
  const stats = [
    { label: "Active orders", value: activeOrders, icon: "orders", tone: "teal" },
    { label: "Ready for pickup", value: readyOrders, icon: "check", tone: "green" },
    { label: "Completed orders", value: completedOrders, icon: "package", tone: "blue" },
  ];

  return (
    <section className="dashboard-stats" aria-labelledby="dashboard-stats-title">
      <header className="dashboard-stats-header">
        <div>
          <span className="dashboard-stats-eyebrow">CUSTOMER DASHBOARD</span>
          <h2 id="dashboard-stats-title">Order overview</h2>
        </div>
        <p>A quick look at your laundry orders.</p>
      </header>
      <div className="dashboard-stats-grid">
        {stats.map((stat) => (
          <article className={`dashboard-stat-card ${stat.tone}`} key={stat.label}>
            <span className="dashboard-stat-copy">
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </span>
            <span className={`dashboard-stat-icon ${stat.tone}`} aria-hidden="true">
              <PictureIcon name={stat.icon} size={21} />
            </span>
          </article>
        ))}
      </div>
    </section>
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
  
  const activePromos = promos;
  const hasPromos = activePromos.length > 0;
  const displayPromos = hasPromos ? activePromos : [];
  const hasMultiple = displayPromos.length > 1;
  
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
          key={promo.id}
          className={`promo-banner-slide ${index === currentIndex ? "active" : ""}`}
          aria-label={`${index + 1} of ${displayPromos.length}`}
        >
          {imageErrors[promo.id] ? (
            <div className="promo-banner-fallback" style={{ background: promo.accent }}>
              <PictureIcon name="crown" size={64} />
            </div>
          ) : (
            <img 
              src={promo.coverImage || "/images/laundry.jpg"}
              alt=""
              className="promo-banner-image"
              onError={() => handleImageError(promo.id)}
              loading="lazy"
            />
          )}
          
          <div className="promo-banner-overlay" aria-hidden="true"></div>
          
          <div className="promo-banner-content">
            <span className="promo-banner-badge" style={{ background: promo.accent }}>{promo.badge}</span>
            <h2 className="promo-banner-headline">{promo.headline}</h2>
            <p className="promo-banner-description">{promo.description}</p>
            {promo.sticker && (
              <div className="promo-banner-value">
                {promo.sticker.text}
                {promo.sticker.subtext && <span className="promo-sticker-subtext">{promo.sticker.subtext}</span>}
              </div>
            )}
            <p className="promo-banner-validity">
              {new Date(promo.validFrom).toLocaleDateString("en-US", { month: "short", day: "numeric" })} – {new Date(promo.validUntil).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </p>
            <div className="promo-banner-actions">
              <button 
                type="button" 
                className="promo-banner-cta"
                onClick={() => onBook(promo.id)}
              >
                Book now
              </button>
            </div>
          </div>
          
          {hasMultiple && <span className="promo-banner-count">{index + 1}/{displayPromos.length}</span>}
        </div>
      ))}
      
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
          
          <div className="promo-banner-dots">
            {displayPromos.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`promo-banner-dot ${index === currentIndex ? "active" : ""}`}
                onClick={() => goToSlide(index)}
                aria-label={`Go to promo ${index + 1}`}
                aria-current={index === currentIndex ? "true" : "false"}
              >
                {index === currentIndex && !isPaused && !prefersReducedMotion && (
                  <div className="promo-dot-progress"></div>
                )}
              </button>
            ))}
          </div>
        </>
      )}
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
          <span className="customer-section-kicker">LAUNDRY IN PROGRESS</span>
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
    if (order.isBooking) return "Pending approval";
    if (order.status === "ready") return "Ready for pickup";
    if (order.status === "washing") return "Washing";
    if (order.status === "drying") return "Drying";
    if (order.status === "folding") return "Folding";
    return "In progress";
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
              className="active-order-row"
              onClick={() => onOrderClick(order.id)}
            >
              <div className="active-order-content">
                <div className="active-order-topline">
                  <span className="active-order-number">#{order.id}</span>
                  <span className={`order-type-tag ${order.isBooking ? "booking" : "active"}`}>
                    {order.isBooking ? "BOOKING" : order.status === "ready" ? "READY" : "ACTIVE"}
                  </span>
                  <span className="active-order-total">{peso(order.total)}</span>
                </div>
                <div className="active-order-bottomline">
                  <span>{getDisplayWeight(order)} · {order.service}</span>
                  <span className={`status-chip ${statusColor}`}>{getStatusLabel(order)}</span>
                </div>
                {order.status === "ready" && <span className="active-order-ready-note">🎉 Ready to pick up!</span>}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* =====================================================================
   SERVICES ROW
   ===================================================================== */
function ServicesRow({ services, onViewAll }) {
  const [imageErrors, setImageErrors] = useState({});
  const [currentServiceIndex, setCurrentServiceIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const prefersReducedMotion = typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const activeServiceIndex = Math.min(currentServiceIndex, Math.max(services.length - 1, 0));
  
  const handleImageError = (serviceId, source, fallback) => {
    setImageErrors(prev => ({
      ...prev,
      [serviceId]: source === fallback ? "failed" : fallback || "failed",
    }));
  };

  const moveServices = (direction) => {
    if (services.length < 2) return;
    setCurrentServiceIndex((index) => (Math.min(index, services.length - 1) + direction + services.length) % services.length);
  };

  const showService = (index) => setCurrentServiceIndex(index);

  useEffect(() => {
    if (services.length < 2 || isPaused || prefersReducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setCurrentServiceIndex((index) => (Math.min(index, services.length - 1) + 1) % services.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, services.length]);
  
  return (
    <section
      className="services-section"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const startX = touchStartX.current;
        const endX = event.changedTouches[0]?.clientX;
        if (startX !== null && endX !== undefined && Math.abs(startX - endX) > 50) {
          moveServices(startX > endX ? 1 : -1);
        }
        touchStartX.current = null;
      }}
    >
      <div className="services-header">
        <h2 className="card-title">Our Services</h2>
        <div className="services-header-actions">
          {services.length > 1 && (
            <div className="services-carousel-controls" aria-label="Browse services">
              <button type="button" aria-label="Previous services" onClick={() => moveServices(-1)}>
                <PictureIcon name="arrow-left" size={15} />
              </button>
              <button type="button" aria-label="Next services" onClick={() => moveServices(1)}>
                <PictureIcon name="arrow-right" size={15} />
              </button>
            </div>
          )}
          <button type="button" className="services-see-all" onClick={onViewAll}>
            View all
          </button>
        </div>
      </div>
      
      <div className="services-grid" role="region" aria-roledescription="carousel" aria-label="Laundry services">
        {services[activeServiceIndex] && (() => {
          const service = services[activeServiceIndex];
          const picture = getServicePicture(service.name);
          const fallbackPhoto = picture.photo || ({
            "wash-dry-fold": "/images/service-wash-fold.jpg",
            "wash-dry-press": "/images/service-wash-press.jpg",
            "heavy-laundry": "/images/service-heavy-laundry.jpg",
            "comforter-curtains": "/images/service-comforters-curtains.jpg",
          }[service.id] || service.photo || "/images/service-wash-fold.jpg");
          const primaryImage = service.photo || fallbackPhoto || picture.icon;
          const displayedImage = imageErrors[service.id] || primaryImage;
          const imageFailed = displayedImage === "failed";
          
          return (
            <article key={service.id} className="service-card">
              <div className={`service-image-wrap${service.id === "comforter-curtains" ? " service-image-wrap--landscape" : ""}`}>
                {imageFailed ? (
                  <div className="service-image-fallback">
                    <PictureIcon name={SERVICE_ICONS[service.id] || "fold"} size={40} />
                  </div>
                ) : (
                  <img 
                    src={displayedImage}
                    alt={service.name}
                    className={`service-image ${displayedImage === picture.icon ? "service-picture-icon" : "service-picture-photo"}`}
                    onError={() => handleImageError(service.id, displayedImage, fallbackPhoto)}
                    loading="lazy"
                  />
                )}
              </div>
              
              <div className="service-content">
                <h3 className="service-name">{service.name}</h3>
                <span className="service-price-chip">{peso(service.pricePerKg)} / kg</span>
                <p className="service-description">{service.description || "Fresh, carefully cleaned laundry."}</p>
                <span className="service-turnaround">
                  <PictureIcon name="clock" size={12} />
                  {service.est ? `Est. ${service.est}` : "Turnaround varies"}
                </span>
              </div>
            </article>
          );
        })()}
        {services.length > 1 && (
          <span className="services-carousel-count" aria-live="polite">
            {activeServiceIndex + 1}/{services.length}
          </span>
        )}
      </div>
      {services.length > 1 && (
        <div className="services-carousel-dots" role="group" aria-label="Choose a service">
          {services.map((service, index) => (
            <button
              key={service.id}
              type="button"
              className={`services-carousel-dot${index === activeServiceIndex ? " active" : ""}`}
              aria-label={`Show ${service.name}`}
              aria-current={index === activeServiceIndex ? "true" : undefined}
              onClick={() => showService(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function LoyaltyCard({ progress }) {
  const progressPercent = progress.target > 0
    ? Math.min((progress.current / progress.target) * 100, 100)
    : 0;

  return (
    <section className="loyalty-card">
      <h2 className="loyalty-title">Loyalty rewards</h2>
      {progress.enabled ? (
        <>
          <p className="loyalty-message">
            {progress.current} of {progress.target} orders
          </p>
          <div
            className="loyalty-progress"
            role="progressbar"
            aria-label="Loyalty order progress"
            aria-valuemin={0}
            aria-valuemax={progress.target}
            aria-valuenow={progress.current}
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="loyalty-reward">{progress.reward}</p>
        </>
      ) : <p className="loyalty-message">The loyalty program is currently unavailable.</p>}
    </section>
  );
}

function HelpfulTips({ shop }) {
  return (
    <section className="helpful-tips-section" aria-labelledby="helpful-tips-title">
      <header className="customer-section-heading">
        <div>
          <span className="customer-section-kicker">HELPFUL TIPS</span>
          <h2 id="helpful-tips-title">Laundry Preparation &amp; Getting Your Clothes Back</h2>
        </div>
      </header>
      <div className="helpful-tips-groups">
        <PreparationTips />
        <div className="helpful-tips-return-support">
          <PickupSteps />
          <HelpCard shop={shop} />
        </div>
      </div>
    </section>
  );
}

function ShopInfoCard({ shop, settingsError }) {
  return (
    <section className="shop-info-card">
      <div className="shop-info-header">
        <span className="shop-info-icon"><PictureIcon name="map-pin" size={28} /></span>
        <h2 className="shop-info-title">{shop.name || "Shop information"}</h2>
      </div>
      <p className="shop-info-hours">
        <span>{shop.todayHours}</span>
        <span className={`shop-status ${shop.isOpen ? "open" : "closed"}`}>
          <span className="shop-status-dot" />
          {shop.isOpen ? "Open now" : "Closed"}
        </span>
      </p>
      {shop.address && <p className="shop-info-address">{shop.address}</p>}
      {shop.notice && <p className="shop-info-notice">{shop.notice}</p>}
      {settingsError && <p className="shop-info-error" role="status">Shop information could not be refreshed.</p>}
    </section>
  );
}

const PREPARATION_TIPS = [
  { icon: "shirt", tone: "blue", title: "Sort by Color", text: "Separate darks, lights, and whites to prevent color bleeding." },
  { icon: "search", tone: "orange", title: "Check Pockets", text: "Remove all items from pockets before drop-off." },
  { icon: "receipt", tone: "purple", title: "Read Care Labels", text: "Flag delicate items so our team handles them with care." },
  { icon: "package", tone: "green", title: "Use a Laundry Bag", text: "Pack items in a bag for easy drop-off and pickup." },
];

function PreparationTips() {
  return (
    <div className="helpful-tips-group helpful-tips-preparation">
      <h3 className="helpful-tips-subheading">Laundry Preparation</h3>
      <div className="preparation-grid">
        {PREPARATION_TIPS.map(tip => (
          <article className="preparation-card" key={tip.title}>
            <span className={`preparation-icon ${tip.tone}`}><PictureIcon name={tip.icon} size={24} /></span>
            <h3>{tip.title}</h3>
            <p>{tip.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

const PICKUP_STEPS = [
  { title: 'Wait for the "Ready for Pickup" notification', text: "You'll be notified in the Alerts tab when your order is ready." },
  { title: "QR receipt & claiming", text: "Show the QR code on your ready order for staff verification." },
  { title: "Inspect and store clean clothes", text: "Check your items before storing them at home." },
];

function PickupSteps() {
  return (
    <div className="helpful-tips-group helpful-tips-return">
      <h3 className="helpful-tips-subheading">Getting Your Clothes Back</h3>
      <ol className="pickup-steps-card">
        {PICKUP_STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="pickup-step-number">{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{step.title}</h3><p>{step.text}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function HelpCard({ shop }) {
  return (
    <aside className="dashboard-help-card dashboard-help-card--embedded">
      <span className="dashboard-help-icon"><PictureIcon name="phone" size={26} /></span>
      <div><h2>Need Help?</h2><p>For questions about your laundry, ask the team at {shop.address || "the shop"}.</p></div>
    </aside>
  );
}
