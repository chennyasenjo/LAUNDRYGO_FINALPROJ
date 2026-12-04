/* ═══════════════════════════════════════════════════
   UPDATED COMPONENTS FOR CUSTOMER DASHBOARD
   
   Changes:
   1. WHITE FLAT HEADER (64px)
   2. PROMO CAROUSEL (full-bleed images, 4 slides)
   3. SLIM ORDER IN FOCUS card (120px tall)
   ═══════════════════════════════════════════════════ */

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon as PictureIcon } from "../../components/shared/PortalIcon";

/* ═══════════════════════════════════════════════════
   1. UPDATED HEADER JSX
   ═══════════════════════════════════════════════════ */

export function DashboardHeader({ user, menuOpen, setMenuOpen, onBook, onNotifications, logout }) {
  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        {/* Left: Greeting + Address */}
        <div className="dash-greeting">
          <h1 className="dash-greeting-text">Good morning, {user.firstName}</h1>
          <div className="dash-address">
            <PictureIcon name="map-pin" size={13} />
            <span>{user.address}</span>
          </div>
        </div>

        {/* Right: Book button, Bell, Avatar */}
        <div className="dash-actions">
          <button type="button" className="dash-book-btn" onClick={onBook}>
            <PictureIcon name="plus" size={18} />
            <span>Book laundry</span>
          </button>

          <button
            type="button"
            className="dash-bell-btn"
            aria-label="Notifications"
            onClick={onNotifications}
          >
            <PictureIcon name="bell" size={20} />
            <span className="dash-bell-badge" />
          </button>

          <div className="dash-avatar-wrap">
            <button
              type="button"
              className="dash-avatar"
              aria-label="Account menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {user.initials}
            </button>
            {menuOpen && (
              <>
                <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
                <div className="menu" role="menu">
                  <strong>{user.name}</strong>
                  <span>{user.id}</span>
                  <button type="button" role="menuitem" onClick={logout}>
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/* ═══════════════════════════════════════════════════
   2. PROMO CAROUSEL COMPONENT
   ═══════════════════════════════════════════════════ */

export function PromoCarousel({ promos = SAMPLE_PROMOS }) {
  const [slide, setSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [imageFailed, setImageFailed] = useState({});
  const touchX = useRef(null);
  const autoPlayRef = useRef(null);

  // Filter active promos
  const activePromos = useMemo(() => {
    const today = new Date();
    return promos.filter((p) => {
      const start = new Date(p.startDate);
      const end = new Date(p.endDate);
      return start <= today && today <= end;
    });
  }, [promos]);

  const currentSlide = activePromos[slide] || activePromos[0];
  const hasMultiple = activePromos.length > 1;

  // Auto-play
  useEffect(() => {
    if (!hasMultiple || isPaused) return;
    
    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    autoPlayRef.current = setInterval(() => {
      setSlide((s) => (s + 1) % activePromos.length);
    }, 6000);

    return () => clearInterval(autoPlayRef.current);
  }, [slide, isPaused, hasMultiple, activePromos.length]);

  // Touch handlers
  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current === null || !hasMultiple) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 50) return;
    setSlide((s) =>
      dx < 0 ? (s + 1) % activePromos.length : (s - 1 + activePromos.length) % activePromos.length
    );
  };

  const goToSlide = (index) => setSlide(index);
  const nextSlide = () => setSlide((s) => (s + 1) % activePromos.length);
  const prevSlide = () => setSlide((s) => (s - 1 + activePromos.length) % activePromos.length);

  if (!currentSlide) return null;

  return (
    <section
      className="promo-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Promotional offers"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="promo-slides">
        {activePromos.map((promo, i) => (
          <div
            key={promo.id}
            className={`promo-slide ${i === slide ? 'active' : ''}`}
            style={{ '--accent': promo.accent }}
            aria-hidden={i !== slide}
            aria-label={`${i + 1} of ${activePromos.length}`}
          >
            {/* Background image */}
            {!imageFailed[promo.id] ? (
              <img
                src={promo.image}
                alt=""
                className="promo-bg-image"
                onError={() => setImageFailed((prev) => ({ ...prev, [promo.id]: true }))}
              />
            ) : (
              <div className="promo-bg-fallback">
                <PictureIcon name="package" size={80} />
              </div>
            )}

            {/* Gradient overlay */}
            <div className="promo-overlay" />

            {/* Content */}
            <div className="promo-content">
              <span className="promo-badge" style={{ background: promo.accent }}>
                {promo.badge}
              </span>
              <h2 className="promo-headline">{promo.headline}</h2>
              <p className="promo-description">{promo.description}</p>
              <p className="promo-validity">Valid until {promo.validUntil}</p>

              <div className="promo-actions">
                <button type="button" className="promo-book-btn">
                  Book now
                </button>
                <button type="button" className="promo-details-btn">
                  Details
                </button>
              </div>
            </div>

            {/* Price sticker */}
            {promo.price && (
              <div className="promo-sticker" style={{ background: promo.accent }}>
                {promo.oldPrice && <span className="promo-old-price">{promo.oldPrice}</span>}
                <span className="promo-price">{promo.price}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Controls */}
      {hasMultiple && (
        <>
          {/* Navigation buttons */}
          <button
            type="button"
            className="promo-nav promo-nav-prev"
            onClick={prevSlide}
            aria-label="Previous promo"
          >
            <PictureIcon name="chevron" size={20} />
          </button>
          <button
            type="button"
            className="promo-nav promo-nav-next"
            onClick={nextSlide}
            aria-label="Next promo"
          >
            <PictureIcon name="chevron" size={20} />
          </button>

          {/* Dots */}
          <div className="promo-dots">
            {activePromos.map((promo, i) => (
              <button
                key={promo.id}
                type="button"
                className={`promo-dot ${i === slide ? 'active' : ''}`}
                onClick={() => goToSlide(i)}
                aria-label={`Go to promo ${i + 1}`}
                aria-current={i === slide ? 'true' : 'false'}
              >
                {i === slide && <span className="promo-dot-progress" />}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════
   3. ORDER IN FOCUS (slim white card)
   ═══════════════════════════════════════════════════ */

export function OrderInFocus({ order }) {
  if (!order) return null;

  const isReady = order.status === 'Ready for Pickup';
  const currentStep = STEP_MAP[order.status] || 0;

  return (
    <section className="order-focus" aria-label="Current order">
      {/* Row 1: Order info, status chip, total, button */}
      <div className="order-focus-row1">
        <div className="order-focus-info">
          <div className="order-focus-icon">
            <PictureIcon name="package" size={20} />
          </div>
          <div>
            <h3 className="order-focus-title">Order #{order.id}</h3>
            <p className="order-focus-meta">
              {order.service} · {order.weight}
            </p>
          </div>
        </div>

        <div className="order-focus-status">
          <span className={`order-status-chip ${getStatusTone(order.status)}`}>
            <i className="status-dot" />
            {order.status}
          </span>
        </div>

        <div className="order-focus-actions">
          <strong className="order-focus-total">{order.total}</strong>
          <button type="button" className="order-focus-btn">
            {isReady ? 'Show pickup code' : 'Track order'}
          </button>
        </div>
      </div>

      {/* Row 2: Stepper */}
      <div className="order-focus-row2">
        <span className="order-stepper-label">Step {currentStep + 1} of {STEPS.length}</span>
        <ol className="order-stepper">
          {STEPS.map((step, i) => {
            const state = i < currentStep ? 'done' : i === currentStep ? 'current' : 'upcoming';
            return (
              <li key={step} className={`order-step ${state}`}>
                <span className="order-step-circle">
                  {state === 'done' && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
                <span className="order-step-label">{step}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Ready time (only for ready orders) */}
      {isReady && order.readyTime && (
        <p className="order-ready-note">Ready since {order.readyTime}</p>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════
   SAMPLE DATA
   ═══════════════════════════════════════════════════ */

const SAMPLE_PROMOS = [
  {
    id: 'promo-loyalty',
    badge: 'Limited offer',
    headline: 'Free 1 kg wash after 10 orders',
    description: 'Complete 10 orders and unlock a free 1 kg wash on your next booking.',
    validUntil: 'Dec 31, 2026',
    accent: '#0E9290',
    image: '/images/promos/folded-clothes.jpg',
    price: 'FREE',
    oldPrice: null,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'promo-heavy',
    badge: 'This week only',
    headline: 'Heavy laundry week: ₱35/kg',
    description: 'Save on bed linens, towels, and heavy household items. Limited time offer.',
    validUntil: 'Dec 31, 2026',
    accent: '#F59E0B',
    image: '/images/promos/bed-linens.jpg',
    price: '₱35/kg',
    oldPrice: 'was ₱40',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'promo-morning',
    badge: 'Limited offer',
    headline: 'Drop off 8 to 10 AM and save 10%',
    description: 'Early bird discount for morning drop-offs. Book ahead and save.',
    validUntil: 'Dec 31, 2026',
    accent: '#0EA5E9',
    image: '/images/promos/laundry-baskets.jpg',
    price: '10% OFF',
    oldPrice: null,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'promo-press',
    badge: 'This week only',
    headline: 'Wash, dry & press at ₱45/kg',
    description: 'Get your clothes pressed and ready to wear. Perfect for work attire.',
    validUntil: 'Dec 31, 2026',
    accent: '#EC4899',
    image: '/images/promos/pressed-shirt.jpg',
    price: '₱45/kg',
    oldPrice: 'was ₱50',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
];

const STEPS = ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding', 'Ready', 'Released'];

const STEP_MAP = {
  'Received': 0,
  'Weighed': 1,
  'Paid': 2,
  'Washing': 3,
  'Drying': 4,
  'Folding': 5,
  'Ready for Pickup': 6,
  'Released': 7,
};

function getStatusTone(status) {
  if (status === 'Ready for Pickup') return 'green';
  if (status === 'Washing' || status === 'Drying' || status === 'Folding') return 'blue';
  if (status === 'Paid' || status === 'Weighed') return 'teal';
  return 'grey';
}

/* ═══════════════════════════════════════════════════
   SAMPLE ORDER DATA (matches #LG-2003 from orders)
   ═══════════════════════════════════════════════════ */

export const SAMPLE_ORDER = {
  id: 'LG-2003',
  service: 'Wash, dry & fold',
  weight: '4 kg',
  total: '₱180',
  status: 'Ready for Pickup',
  readyTime: 'Today, 9:40 AM',
};

/* ═══════════════════════════════════════════════════
   CSS STYLES
   ═══════════════════════════════════════════════════ */

export const updatedStyles = `
/* ═══════════════════════════════════════════════════
   1. WHITE FLAT HEADER
   ═══════════════════════════════════════════════════ */

.dash-header {
  position: sticky;
  top: 0;
  z-index: 10;
  width: 100%;
  height: 64px;
  background: #FFFFFF;
  border-bottom: 1px solid #D5EEF1;
}

.dash-header-inner {
  max-width: 1100px;
  height: 100%;
  margin: 0 auto;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.dash-greeting {
  flex: 1;
  min-width: 0;
}

.dash-greeting-text {
  font-size: 20px;
  font-weight: 600;
  color: #0F2A33;
  letter-spacing: normal;
  margin: 0;
  line-height: 1.3;
}

.dash-address {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  font-size: 13px;
  color: #7A929B;
}

.dash-address svg {
  flex-shrink: 0;
  color: #0E9290;
}

.dash-address span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dash-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dash-book-btn {
  height: 40px;
  padding: 0 20px;
  border: 0;
  border-radius: 10px;
  background: #0E9290;
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.dash-book-btn:hover {
  background: #0C7A79;
}

.dash-bell-btn {
  position: relative;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #0E9290;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.15s ease;
}

.dash-bell-btn:hover {
  background: #F0F9FA;
}

.dash-bell-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #EF4444;
  border: 2px solid #FFFFFF;
}

.dash-avatar-wrap {
  position: relative;
}

.dash-avatar {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: #D5EEF1;
  color: #0E9290;
  font-size: 13px;
  font-weight: 700;
  display: grid;
  place-items: center;
  cursor: pointer;
  letter-spacing: 0.02em;
}

@media (max-width: 768px) {
  .dash-book-btn span {
    display: none;
  }
  .dash-book-btn {
    width: 40px;
    padding: 0;
    justify-content: center;
  }
}

/* ═══════════════════════════════════════════════════
   2. PROMO CAROUSEL
   ═══════════════════════════════════════════════════ */

.promo-carousel {
  position: relative;
  width: 100%;
  height: 280px;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(14, 116, 144, 0.15);
}

.promo-slides {
  position: relative;
  width: 100%;
  height: 100%;
}

.promo-slide {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 500ms ease;
  pointer-events: none;
}

.promo-slide.active {
  opacity: 1;
  pointer-events: auto;
}

.promo-bg-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: promo-zoom 6s ease-out forwards;
}

@keyframes promo-zoom {
  from {
    transform: scale(1.03);
  }
  to {
    transform: scale(1);
  }
}

.promo-slide.active .promo-bg-image {
  animation: promo-zoom 6s ease-out forwards;
}

.promo-bg-fallback {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #0E9290 0%, #0C7A79 100%);
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.3);
}

.promo-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(8, 60, 75, 0.85) 0%,
    rgba(8, 60, 75, 0.45) 45%,
    rgba(8, 60, 75, 0) 80%
  );
}

.promo-content {
  position: relative;
  z-index: 2;
  max-width: 520px;
  height: 100%;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  color: #FFFFFF;
}

.promo-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  text-transform: capitalize;
  color: #FFFFFF;
  width: fit-content;
}

.promo-headline {
  margin-top: 12px;
  font-size: 34px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: normal;
  color: #FFFFFF;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.promo-description {
  margin-top: 10px;
  font-size: 15px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.9);
}

.promo-validity {
  margin-top: 6px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
}

.promo-actions {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.promo-book-btn {
  height: 44px;
  padding: 0 28px;
  border: 0;
  border-radius: 12px;
  background: #FFFFFF;
  color: #0E9290;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.promo-book-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.promo-details-btn {
  border: 0;
  background: none;
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
  padding: 0;
}

.promo-details-btn:hover {
  text-decoration: none;
}

.promo-sticker {
  position: absolute;
  bottom: 40px;
  right: 40px;
  z-index: 3;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
  transform: rotate(-8deg);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  border: 3px solid #FFFFFF;
}

.promo-old-price {
  font-size: 12px;
  text-decoration: line-through;
  opacity: 0.85;
}

.promo-price {
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
}

/* Navigation */
.promo-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: #0E9290;
  display: grid;
  place-items: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.promo-carousel:hover .promo-nav {
  opacity: 1;
}

.promo-nav:hover {
  transform: translateY(-50%) scale(1.05);
  background: #FFFFFF;
}

.promo-nav-prev {
  left: 16px;
}

.promo-nav-next {
  right: 16px;
}

/* Dots */
.promo-dots {
  position: absolute;
  bottom: 20px;
  left: 40px;
  z-index: 5;
  display: flex;
  gap: 8px;
}

.promo-dot {
  position: relative;
  width: 8px;
  height: 8px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 0;
  overflow: hidden;
  transition: width 0.3s ease, background 0.3s ease;
}

.promo-dot.active {
  width: 28px;
  background: rgba(255, 255, 255, 0.9);
}

.promo-dot-progress {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: #FFFFFF;
  animation: promo-progress 6s linear forwards;
}

@keyframes promo-progress {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

/* Mobile adjustments */
@media (max-width: 768px) {
  .promo-carousel {
    height: 220px;
  }

  .promo-content {
    padding: 28px 24px;
  }

  .promo-headline {
    font-size: 26px;
  }

  .promo-description {
    font-size: 14px;
  }

  .promo-sticker {
    width: 64px;
    height: 64px;
    bottom: 24px;
    right: 24px;
  }

  .promo-price {
    font-size: 16px;
  }

  .promo-old-price {
    font-size: 10px;
  }

  .promo-dots {
    left: 24px;
    bottom: 16px;
  }

  .promo-overlay {
    background: linear-gradient(
      0deg,
      rgba(8, 60, 75, 0.85) 0%,
      rgba(8, 60, 75, 0.45) 45%,
      rgba(8, 60, 75, 0) 80%
    );
  }
}

@media (max-width: 900px) {
  .promo-carousel {
    height: 220px;
  }
}

/* ═══════════════════════════════════════════════════
   3. ORDER IN FOCUS (slim white card)
   ═══════════════════════════════════════════════════ */

.order-focus {
  padding: 16px 20px;
  background: #FFFFFF;
  border: 1px solid #D5EEF1;
  border-radius: 14px;
  box-shadow: 0 2px 8px rgba(14, 116, 144, 0.08);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Row 1 */
.order-focus-row1 {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.order-focus-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 200px;
}

.order-focus-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #E8F7F8;
  color: #0E9290;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.order-focus-title {
  font-size: 16px;
  font-weight: 600;
  color: #0F2A33;
  margin: 0;
  line-height: 1.3;
}

.order-focus-meta {
  margin: 2px 0 0;
  font-size: 13px;
  color: #7A929B;
  line-height: 1.3;
}

.order-focus-status {
  flex-shrink: 0;
}

.order-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.order-status-chip.green {
  background: #DEF5E8;
  color: #187A44;
}

.order-status-chip.blue {
  background: #E3EEFF;
  color: #2B62C9;
}

.order-status-chip.teal {
  background: #E8F7F8;
  color: #0E9290;
}

.order-status-chip.grey {
  background: #F0F4F8;
  color: #5A6C7D;
}

.order-focus-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.order-focus-total {
  font-size: 18px;
  font-weight: 600;
  color: #0F2A33;
  white-space: nowrap;
}

.order-focus-btn {
  height: 40px;
  padding: 0 20px;
  border: 0;
  border-radius: 10px;
  background: #0E9290;
  color: #FFFFFF;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease;
}

.order-focus-btn:hover {
  background: #0C7A79;
}

/* Row 2: Stepper */
.order-focus-row2 {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.order-stepper-label {
  font-size: 12px;
  font-weight: 600;
  color: #7A929B;
}

.order-stepper {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 8px;
  position: relative;
}

.order-stepper::before {
  content: '';
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  height: 2px;
  background: #E1ECEF;
  z-index: 0;
}

.order-step {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}

.order-step-circle {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #FFFFFF;
  border: 2px solid #CFD9E6;
  transition: all 0.3s ease;
}

.order-step.done .order-step-circle {
  background: #0E9290;
  border-color: #0E9290;
}

.order-step.current .order-step-circle {
  background: #FFFFFF;
  border-color: #0E9290;
  box-shadow: 0 0 0 3px rgba(14, 146, 144, 0.2);
}

.order-step-label {
  font-size: 12px;
  font-weight: 600;
  color: #7A929B;
  line-height: 1.2;
}

.order-step.done .order-step-label {
  color: #0E9290;
}

.order-step.current .order-step-label {
  color: #0F2A33;
}

.order-ready-note {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: #DEF5E8;
  color: #187A44;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
}

/* Mobile adjustments */
@media (max-width: 768px) {
  .order-focus-row1 {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .order-focus-actions {
    width: 100%;
    margin-left: 0;
    justify-content: space-between;
  }

  .order-stepper {
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }

  .order-step-label {
    font-size: 10px;
  }

  .order-step-circle {
    width: 18px;
    height: 18px;
  }
}

@media (max-width: 480px) {
  .order-focus-btn {
    font-size: 12px;
    padding: 0 16px;
  }
}
`;
