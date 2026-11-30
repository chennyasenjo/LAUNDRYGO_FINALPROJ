import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Bell,
  MapPin,
  ChevronRight,
  Clock,
  Gift,
  Check,
  Sparkles,
  Shirt,
  Wind,
  PackageCheck,
  Scale,
  Wallet,
  WashingMachine,
  Package as PackageIcon,
  CheckCircle,
  Bed,
} from "lucide-react";
import CustomerLayout from "../../components/CustomerLayout.jsx";
import { SERVICES_DATA } from "../../data/services.js";
import { getMyOrders } from "../../services/orderService.js";
import { getCurrentCustomer } from "../../services/authService.js";
import { getMyNotifications } from "../../services/staffService.js";
import "./DashboardPage.css";

/* =====================================================================
   DashboardPage.jsx  –  Redesigned LaundryGo Customer Dashboard
   Clean, organized layout with a bold hero order card
   Route: /dashboard
   ===================================================================== */

// Step configuration with icons
const STEP_CONFIG = [
  { key: "received", label: "Received", icon: PackageCheck },
  { key: "weighed", label: "Weighed", icon: Scale },
  { key: "paid", label: "Paid", icon: Wallet },
  { key: "washing", label: "Washing", icon: WashingMachine },
  { key: "drying", label: "Drying", icon: Wind },
  { key: "folding", label: "Folding", icon: Shirt },
  { key: "ready", label: "Ready", icon: PackageIcon },
  { key: "released", label: "Released", icon: CheckCircle },
];
const STATUS_KEYS = STEP_CONFIG.map((step) => step.key);

// Service icons mapping
const SERVICE_ICONS = {
  "wash-dry-fold": Sparkles,
  "wash-dry-press": Shirt,
  "heavy-laundry": Wind,
  "comforter-curtains": Bed,
};

// Sample promo data - 4 slides with full visual treatment
const PROMOS = [
  {
    id: "loyalty-reward",
    headline: "Free 1 kg wash after 10 orders",
    description: "Complete your loyalty card and get rewarded",
    validUntil: "2026-12-31",
    validFrom: "2026-09-01",
    coverImage: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1600&q=85",
    accent: "#0E7490", // teal
    badge: "Limited offer",
    sticker: { text: "FREE", subtext: "1 kg wash" },
  },
  {
    id: "heavy-laundry-week",
    headline: "Heavy laundry week: ₱35/kg",
    description: "Special rate for bedsheets, towels, and tablecloths",
    validUntil: "2026-09-30",
    validFrom: "2026-09-01",
    coverImage: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1600&q=85",
    accent: "#F59E0B", // amber
    badge: "This week only",
    sticker: { text: "₱35/kg", subtext: "was ₱40" },
  },
  {
    id: "morning-discount",
    headline: "Drop off 8 to 10 AM and save 10%",
    description: "Early bird special for morning drop-offs",
    validUntil: "2026-09-30",
    validFrom: "2026-09-01",
    coverImage: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?auto=format&fit=crop&w=1600&q=85",
    accent: "#0EA5E9", // sky blue
    badge: "Limited offer",
    sticker: { text: "10%", subtext: "OFF" },
  },
  {
    id: "press-special",
    headline: "Wash, dry & press at ₱45/kg",
    description: "Professional pressing for a polished look",
    validUntil: "2026-09-30",
    validFrom: "2026-09-01",
    coverImage: "https://images.unsplash.com/photo-1489274495757-95c7c837b101?auto=format&fit=crop&w=1600&q=85",
    accent: "#EC4899", // rose
    badge: "This week only",
    sticker: { text: "₱45/kg", subtext: "was ₱50" },
  },
];

// Sample shop data
const SHOP_INFO = {
  name: "LaundryGo Central",
  address: "Danao, Balud, Dalaguete, Cebu",
  hours: {
    monday: "8:00 AM - 8:00 PM",
    tuesday: "8:00 AM - 8:00 PM",
    wednesday: "8:00 AM - 8:00 PM",
    thursday: "8:00 AM - 8:00 PM",
    friday: "8:00 AM - 8:00 PM",
    saturday: "8:00 AM - 8:00 PM",
    sunday: "Closed",
  },
  todayHours: "8:00 AM - 8:00 PM",
  isOpen: true,
};

// Sample loyalty data (must match Profile page)
const LOYALTY_DATA = {
  current: 7,
  target: 10,
  unlocked: false,
  reward: "free 1 kg wash",
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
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
  
  return orderList[0] || null;
}

// Check if promo is active (startDate <= today <= endDate)
function isPromoActive(promo) {
  const now = new Date();
  now.setHours(0, 0, 0, 0); // Start of today
  
  const start = new Date(promo.validFrom);
  start.setHours(0, 0, 0, 0);
  
  const end = new Date(promo.validUntil);
  end.setHours(23, 59, 59, 999); // End of day
  
  // End date must be later than or equal to start date
  if (end < start) return false;
  
  // Check if current date is within range
  return now >= start && now <= end;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ name: "", address: "" });
  const [unreadCount, setUnreadCount] = useState(0);
  const [orders, setOrders] = useState([]);
  const [dashboardError, setDashboardError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getCurrentCustomer(), getMyOrders(), getMyNotifications()])
      .then(([account, orderRows, notifications]) => {
        if (!active) return;
        setUser({ name: account?.name || "", address: account?.address || "" });
        setOrders(orderRows.map((item) => {
          const pending = item.status === "Pending Approval";
          const status = pending ? "pending" : item.status === "Ready for Pickup"
            ? "ready" : item.status.toLowerCase().replaceAll(" ", "_");
          const currentStep = Math.max(0, STATUS_KEYS.indexOf(status));
          return {
            id: item.id,
            service: item.service,
            status,
            currentStep,
            isBooking: pending,
            estimatedWeight: item.estimatedWeightKg,
            finalWeight: 0,
            total: Number(item.estimatedTotal || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 }),
          };
        }).filter((order) => order.status !== "released" && order.status !== "rejected"));
        setUnreadCount(notifications.filter((notification) => !notification.isRead).length);
      })
      .catch((error) => { if (active) setDashboardError(error.message); });
    return () => { active = false; };
  }, []);
  
  const focusOrder = selectFocusOrder(orders);
  const activePromos = PROMOS.filter(isPromoActive);
  
  // Get all orders except the focus order
  const otherOrders = orders
    .filter(o => o.id !== focusOrder?.id)
    .slice(0, 4);

  return (
    <CustomerLayout>
      <div className="dashboard-page">
        {dashboardError && <p role="alert" className="mx-auto max-w-7xl px-4 pt-4 text-sm text-red-700">{dashboardError}</p>}
        {/* Header */}
        <DashboardHeader 
          user={user}
          unreadCount={unreadCount}
          onBookClick={() => navigate("/book")}
          onNotificationClick={() => navigate("/alerts")}
          onProfileClick={() => navigate("/profile")}
        />

        {/* Main Content */}
        <div className="dashboard-container">
          {/* Promo Carousel */}
          <PromoCarousel 
            promos={activePromos}
            onBook={(promoId) => navigate(`/book?promo=${promoId}`)}
          />

          {/* Order In Focus (Hero) */}
          {focusOrder && (
            <OrderInFocus 
              order={focusOrder}
              onTrack={() => navigate(`/orders/${focusOrder.id}`)}
            />
          )}

          {/* Two Column Row */}
          <div className="dashboard-two-col">
            {/* Active Orders */}
            <ActiveOrdersCard 
              orders={otherOrders}
              onOrderClick={(id) => navigate(`/orders/${id}`)}
              onViewAll={() => navigate("/orders")}
            />

            {/* Right Column Stack */}
            <div className="dashboard-right-stack">
              <LoyaltyCard 
                data={LOYALTY_DATA}
                onRedeem={() => navigate("/rewards")}
              />
              
              <ShopInfoCard 
                shop={SHOP_INFO}
                onDirections={() => window.open("https://maps.google.com", "_blank")}
              />
            </div>
          </div>

          {/* Services Row */}
          <ServicesRow 
            services={SERVICES_DATA}
            onBook={(serviceId) => navigate(`/book?service=${serviceId}`)}
            onViewAll={() => navigate("/services")}
          />
        </div>
      </div>
    </CustomerLayout>
  );
}

/* =====================================================================
   DASHBOARD HEADER - WHITE
   ===================================================================== */
function DashboardHeader({ user, unreadCount, onBookClick, onNotificationClick, onProfileClick }) {
  const greeting = getGreeting();
  
  return (
    <header className="dashboard-header-white">
      <div className="dashboard-header-left">
        <div>
          <h1 className="dashboard-greeting-white">{greeting}, {user.name}</h1>
          <div className="dashboard-address-white">
            <MapPin size={13} />
            <span>{user.address}</span>
          </div>
        </div>
      </div>
      
      <div className="dashboard-header-right-white">
        <button 
          type="button" 
          className="dashboard-book-btn-white"
          onClick={onBookClick}
        >
          <Plus size={18} />
          <span>Book laundry</span>
        </button>
        
        <button 
          type="button" 
          className="dashboard-notification-btn-white"
          onClick={onNotificationClick}
          aria-label="Notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="dashboard-notification-badge-white">{unreadCount}</span>
          )}
        </button>
        
        <button 
          type="button" 
          className="dashboard-avatar-white"
          onClick={onProfileClick}
          aria-label="Profile"
        >
          {user.name.charAt(0)}
        </button>
      </div>
    </header>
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
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  const activePromos = promos.filter(isPromoActive);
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
          {imageErrors[promo.id] || !promo.coverImage ? (
            <div className="promo-banner-fallback" style={{ background: promo.accent }}>
              <Gift size={64} />
            </div>
          ) : (
            <img 
              src={promo.coverImage}
              alt=""
              className="promo-banner-image"
              onError={() => handleImageError(promo.id)}
              loading="lazy"
            />
          )}
          
          <div className="promo-banner-overlay" aria-hidden="true"></div>
          
          <div className="promo-banner-content">
            <span className="promo-banner-badge" style={{ background: promo.accent }}>
              {promo.badge}
            </span>
            <h2 className="promo-banner-headline">{promo.headline}</h2>
            <p className="promo-banner-description">{promo.description}</p>
            <p className="promo-banner-validity">
              Valid until {new Date(promo.validUntil).toLocaleDateString("en-US", { 
                month: "short", 
                day: "numeric", 
                year: "numeric" 
              })}
            </p>
            <div className="promo-banner-actions">
              <button 
                type="button" 
                className="promo-banner-cta"
                onClick={() => onBook(promo.id)}
              >
                Book now
              </button>
              <button type="button" className="promo-banner-link">
                Details
              </button>
            </div>
          </div>
          
          {promo.sticker && (
            <div className="promo-banner-sticker" style={{ background: promo.accent }}>
              <div className="promo-sticker-text">{promo.sticker.text}</div>
              {promo.sticker.subtext && (
                <div className="promo-sticker-subtext">{promo.sticker.subtext}</div>
              )}
            </div>
          )}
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
            <ChevronRight size={22} style={{ transform: 'rotate(180deg)' }} />
          </button>
          
          <button 
            type="button"
            className="promo-banner-arrow promo-banner-arrow-next"
            onClick={goToNext}
            aria-label="Next promo"
          >
            <ChevronRight size={22} />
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
  
  const getStatusChipData = (order) => {
    if (order.isBooking) return { label: "Pending approval", color: "amber" };
    if (isReady) return { label: "Ready for pickup", color: "green" };
    return { label: "In progress", color: "teal" };
  };
  
  const statusChip = getStatusChipData(order);
  const serviceName = SERVICES_DATA.find(s => s.name.toLowerCase() === order.service.toLowerCase())?.name || order.service;
  const StepIcon = STEP_CONFIG[order.currentStep]?.icon || PackageCheck;
  
  return (
    <div className="order-card-slim">
      {/* Row 1: Icon, Order info, Status, Total, Button */}
      <div className="order-card-slim-row-1">
        <div className="order-card-slim-icon">
          <StepIcon size={20} />
        </div>
        
        <div className="order-card-slim-info">
          <h2 className="order-card-slim-number">Order #{order.id}</h2>
          <div className="order-card-slim-meta">{serviceName}</div>
        </div>
        
        <div className={`order-card-slim-status ${statusChip.color}`}>
          <span className="order-card-slim-status-dot"></span>
          <span>{statusChip.label}</span>
        </div>
        
        <div className="order-card-slim-total">₱{order.total}</div>
        
        <button 
          type="button" 
          className={`order-card-slim-btn ${isReady ? "ready" : ""}`}
          onClick={onTrack}
        >
          {isReady ? "Pickup code" : "Track"}
        </button>
      </div>
      
      {/* Row 2: Compact Stepper */}
      <div className="order-card-slim-row-2">
        <div className="order-card-slim-stepper-label">
          Step {order.currentStep + 1} of {STEP_CONFIG.length}
        </div>
        
        <div className="order-card-slim-stepper">
          {STEP_CONFIG.map((step, index) => {
            const isDone = index < order.currentStep;
            const isCurrent = index === order.currentStep;
            const isLast = index === STEP_CONFIG.length - 1;
            
            return (
              <div key={step.key} className="order-card-slim-stepper-item">
                <div 
                  className={`order-card-slim-stepper-circle ${isDone ? "done" : ""} ${isCurrent ? "current" : ""} ${isReady && isLast ? "ready-last" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {isDone && <Check size={9} />}
                </div>
                {index < STEP_CONFIG.length - 1 && (
                  <div className={`order-card-slim-stepper-line ${isDone ? "done" : ""}`} />
                )}
                <span className="order-card-slim-stepper-step-label">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   ACTIVE ORDERS CARD
   ===================================================================== */
function ActiveOrdersCard({ orders, onOrderClick, onViewAll }) {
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
  
  const getStatusIcon = (order) => {
    const step = STEP_CONFIG[order.currentStep];
    return step ? step.icon : PackageCheck;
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
        <h2 className="card-title">
          Active orders
          {orders.length > 0 && (
            <span className="count-badge">{orders.length}</span>
          )}
        </h2>
      </div>
      
      <div className="active-orders-list">
        {orders.map((order) => {
          const StatusIcon = getStatusIcon(order);
          const statusColor = getStatusColor(order.status);
          const serviceName = SERVICES_DATA.find(s => s.name.toLowerCase() === order.service.toLowerCase())?.name || order.service;
          
          return (
            <button
              key={order.id}
              type="button"
              className="active-order-row"
              onClick={() => onOrderClick(order.id)}
            >
              <div className={`active-order-accent ${statusColor}`}></div>
              
              <div className="active-order-icon">
                <StatusIcon size={20} />
              </div>
              
              <div className="active-order-content">
                <div className="active-order-number">Order #{order.id}</div>
                <div className="active-order-meta">
                  {serviceName} · {getDisplayWeight(order)}
                </div>
              </div>
              
              <div className="active-order-status">
                <span className={`status-chip ${statusColor}`}>
                  <span className="status-dot"></span>
                  {getStatusLabel(order)}
                </span>
              </div>
              
              <div className="active-order-total">₱{order.total}</div>
              
              <ChevronRight size={16} className="active-order-chevron" />
            </button>
          );
        })}
      </div>
      
      <button type="button" className="view-all-link" onClick={onViewAll}>
        View all orders
      </button>
    </section>
  );
}

/* =====================================================================
   LOYALTY CARD
   ===================================================================== */
function LoyaltyCard({ data, onRedeem }) {
  const progress = (data.current / data.target) * 100;
  const circumference = 2 * Math.PI * 32; // radius = 32
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  
  return (
    <section className={`loyalty-card ${data.unlocked ? "unlocked" : ""}`}>
      <h3 className="loyalty-title">Loyalty rewards</h3>
      
      <div className="loyalty-content">
        <div className="loyalty-ring">
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle
              cx="36"
              cy="36"
              r="32"
              fill="none"
              stroke="#E6F6F8"
              strokeWidth="8"
            />
            <circle
              cx="36"
              cy="36"
              r="32"
              fill="none"
              stroke="#0E7490"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 36 36)"
              style={{ transition: "stroke-dashoffset 0.5s ease" }}
            />
          </svg>
          <div className="loyalty-count">
            {data.current}/{data.target}
          </div>
        </div>
        
        <div className="loyalty-text">
          {data.unlocked ? (
            <>You've earned a {data.reward}</>
          ) : (
            <>{data.target - data.current} orders to your next {data.reward}</>
          )}
        </div>
      </div>
      
      {data.unlocked && (
        <button type="button" className="loyalty-redeem-btn" onClick={onRedeem}>
          Redeem reward
        </button>
      )}
    </section>
  );
}

/* =====================================================================
   SHOP INFO CARD
   ===================================================================== */
function ShopInfoCard({ shop, onDirections }) {
  return (
    <section className="shop-info-card">
      <div className="shop-info-header">
        <div className="shop-info-icon">
          <MapPin size={16} />
        </div>
        <h3 className="shop-info-title">{shop.name}</h3>
      </div>
      
      <div className="shop-info-hours">
        {shop.todayHours}
        <span className={`shop-status ${shop.isOpen ? "open" : "closed"}`}>
          <span className="shop-status-dot"></span>
          {shop.isOpen ? "Open now" : "Closed"}
        </span>
      </div>
      
      <p className="shop-info-address">{shop.address}</p>
      
      <button type="button" className="shop-directions-link" onClick={onDirections}>
        Get directions
      </button>
      
      <p className="shop-info-note">
        Drop-off only. Bring your laundry to the shop at your chosen time.
      </p>
    </section>
  );
}

/* =====================================================================
   SERVICES ROW
   ===================================================================== */
function ServicesRow({ services, onBook, onViewAll }) {
  const [imageErrors, setImageErrors] = useState({});
  
  const handleImageError = (serviceId) => {
    setImageErrors(prev => ({ ...prev, [serviceId]: true }));
  };
  
  return (
    <section className="services-section">
      <div className="services-header">
        <h2 className="card-title">Services & prices</h2>
        <button type="button" className="view-all-link" onClick={onViewAll}>
          View all
        </button>
      </div>
      
      <div className="services-grid">
        {services.map((service) => {
          const ServiceIcon = SERVICE_ICONS[service.id] || Sparkles;
          const hasImageError = imageErrors[service.id];
          
          return (
            <div key={service.id} className="service-card">
              <div className="service-image-wrap">
                {hasImageError ? (
                  <div className="service-image-fallback">
                    <ServiceIcon size={32} />
                  </div>
                ) : (
                  <img 
                    src={service.coverImage}
                    alt={service.name}
                    className="service-image"
                    onError={() => handleImageError(service.id)}
                    loading="lazy"
                  />
                )}
                <div className="service-image-overlay"></div>
                <span className="service-price-chip">₱{service.pricePerKg} / kg</span>
              </div>
              
              <div className="service-content">
                <h3 className="service-name">{service.name}</h3>
                <div className="service-turnaround">
                  <Clock size={14} />
                  <span>{service.turnaround}</span>
                </div>
                
                <button 
                  type="button" 
                  className="service-book-btn"
                  onClick={() => onBook(service.id)}
                >
                  Book
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
