
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Star, UsersRound } from 'lucide-react';
import { Icon as PictureIcon } from "../components/shared/PortalIcon";
import LaundryMark from "../components/shared/LaundryMark.jsx";
import { peso } from "../services/adminService.js";
import useCustomerCatalog from "../hooks/useCustomerCatalog.js";
import { getServicePicture } from "./admin/AdminUI.jsx";
import { resolveApiUrl } from "../services/api.js";
import './LandingPage.css';

const CUSTOMER_FEEDBACK_KEY = 'laundrygo_customer_feedback_v1';

const DEFAULT_TESTIMONIALS = [
  {
    name: 'Maria Santos',
    role: 'Regular customer',
    photo: '',
    rating: 5,
    text: 'LaundryGo makes laundry day so easy. My clothes are clean, neatly folded, and ready exactly when promised.',
  },
  {
    name: 'John Cruz',
    role: 'Wash & Fold customer',
    photo: '',
    rating: 5,
    text: 'The pickup and delivery service is convenient and reliable. I especially appreciate the clear updates about my order.',
  },
  {
    name: 'Angela Reyes',
    role: 'LaundryGo customer',
    photo: '',
    rating: 5,
    text: 'My comforter came back fresh and perfectly handled. The staff was friendly and the service was worth every peso.',
  },
];

function readCustomerFeedback() {
  try {
    const entries = JSON.parse(window.localStorage.getItem(CUSTOMER_FEEDBACK_KEY) || '[]');
    return Array.isArray(entries) ? entries.filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim()) : [];
  } catch {
    return [];
  }
}

// ============================================
// SCROLL REVEAL
// ============================================

function useScrollReveal(options = {}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return true;

    return (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    );
  });

  useEffect(() => {
    const node = ref.current;
    if (!node || isVisible) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: options.threshold ?? 0,
        rootMargin: options.rootMargin ?? '0px'
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, options.threshold, options.rootMargin]);

  return [ref, isVisible];
}

function useScrollRevealItems(itemCount) {
  const itemRefs = useRef([]);
  const [visibleItems, setVisibleItems] = useState(() => new Set());

  useEffect(() => {
    const nodes = itemRefs.current.slice(0, itemCount).filter(Boolean);
    if (!nodes.length) return undefined;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setVisibleItems(new Set(nodes.map((node) => Number(node.dataset.revealIndex))));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      const entering = entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => Number(entry.target.dataset.revealIndex));
      if (!entering.length) return;

      setVisibleItems((current) => {
        const next = new Set(current);
        entering.forEach((index) => next.add(index));
        return next;
      });
      entries.filter((entry) => entry.isIntersecting).forEach((entry) => observer.unobserve(entry.target));
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [itemCount]);

  const revealRef = (index) => (node) => {
    if (!node) {
      itemRefs.current[index] = null;
      return;
    }
    node.dataset.revealIndex = String(index);
    itemRefs.current[index] = node;
  };

  return [revealRef, (index) => visibleItems.has(index)];
}

// ============================================
// FAQ
// ============================================

function AnimatedMetric({ value, suffix = '', decimals = 0, duration = 1900 }) {
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const target = Number(value);
  const [displayValue, setDisplayValue] = useState(() =>
    reduceMotion ? target : 0
  );

  useEffect(() => {
    if (typeof window === 'undefined' || reduceMotion) return undefined;

    let frameId;
    let startTime;
    const animate = (timestamp) => {
      if (startTime === undefined) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(target * easedProgress);
      if (progress < 1) frameId = window.requestAnimationFrame(animate);
      else setDisplayValue(target);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [target, duration, reduceMotion]);

  const renderedValue = reduceMotion ? target : displayValue;
  const formatted = renderedValue.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return <span aria-label={`${formatted}${suffix}`}>{formatted}{suffix}</span>;
}
function FAQItem({ question, answer, isOpen, onToggle, id, revealRef, isRevealed }) {
  const answerId = `faq-answer-${id}`;

  return (
    <div ref={revealRef} className={`faq-accordion-item ${isRevealed ? 'visible' : ''} ${isOpen ? 'open' : ''}`}>
      <button
        className="faq-question-button"
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={answerId}
      >
        <span>{question}</span>
        <PictureIcon name="chevron" size={20} className={`faq-chevron ${isOpen ? 'rotated' : ''}`} />
      </button>

      <div
        className={`faq-answer ${isOpen ? 'expanded' : ''}`}
        id={answerId}
        aria-hidden={!isOpen}
      >
        <div className="faq-answer-content">{answer}</div>
      </div>
    </div>
  );
}

// ============================================
// TESTIMONIAL CARD
// ============================================

function TestimonialCard({ name, role, photo, rating, text }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <article className="testimonial-card" aria-label={`${rating} out of 5 stars`}>
      <div className="testimonial-stars" aria-label={`${rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} className={`testimonial-star ${index < rating ? 'is-filled' : ''}`} aria-hidden="true">★</span>
        ))}
      </div>
      <div className="testimonial-author">
        {photo ? <img src={photo} alt="" className="testimonial-photo" loading="lazy" /> : <span className="testimonial-photo testimonial-initials" aria-hidden="true">{initials || 'LG'}</span>}
        <div className="testimonial-info">
          <div className="testimonial-name">{name}</div>
          <div className="testimonial-role">{role}</div>
        </div>
      </div>
      <span className="testimonial-quote-mark" aria-hidden="true">“</span>
      <p className="testimonial-text">{text}</p>
    </article>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function LandingPage() {
  const { services: serviceRecords, loading: servicesLoading, error: serviceError } = useCustomerCatalog();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openFAQ, setOpenFAQ] = useState(null);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [customerTestimonials, setCustomerTestimonials] = useState(readCustomerFeedback);
  const [isTestimonialPaused, setIsTestimonialPaused] = useState(false);

  useEffect(() => {
    const refreshFeedback = () => setCustomerTestimonials(readCustomerFeedback());
    window.addEventListener('storage', refreshFeedback);
    window.addEventListener('laundrygo-feedback-updated', refreshFeedback);
    return () => {
      window.removeEventListener('storage', refreshFeedback);
      window.removeEventListener('laundrygo-feedback-updated', refreshFeedback);
    };
  }, []);
  const [activeLandingSection, setActiveLandingSection] = useState(null);
  const [isExperienceOpen, setIsExperienceOpen] = useState(false);
  const experienceDialogRef = useRef(null);
  const experienceBackButtonRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024) setIsMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [])
  const focusLandingNavigation = () => {
    window.setTimeout(() => {
      const returnTarget = window.innerWidth <= 1024
        ? document.querySelector('.mobile-menu-toggle')
        : document.querySelector('.nav-link-production');
      returnTarget?.focus();
    }, 0);
  };

  useEffect(() => {
    if (!isExperienceOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    experienceDialogRef.current?.focus();

    const handleDialogKeydown = (event) => {
      if (event.key === 'Escape') {
        setIsExperienceOpen(false);
        setActiveLandingSection(null);
        focusLandingNavigation();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = [...(experienceDialogRef.current?.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      ) || [])].filter((element) => !element.closest('[hidden]') && element.getClientRects().length > 0);
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleDialogKeydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDialogKeydown);
    };
  }, [isExperienceOpen]);

  const openLandingChoices = () => {
    setActiveLandingSection(null);
    setIsExperienceOpen(true);
    setIsMenuOpen(false);
  };
  const navigateToLandingSection = (id) => {
    setIsMenuOpen(false);
    window.setTimeout(() => {
      const section = document.getElementById(id);
      if (!section) return;

      const stickyNavigation = document.querySelector('.navbar-production');
      const navigationHeight = stickyNavigation?.getBoundingClientRect().height ?? 76;
      const sectionHeading = section.querySelector('.section-header') ?? section;
      const headingTop = sectionHeading.getBoundingClientRect().top + window.scrollY;
      const targetTop = Math.max(0, headingTop - navigationHeight - 18);

      window.history.replaceState(null, '', `#${id}`);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }, 0);
  };

  const returnToLandingChoices = () => {
    const focusCardId = `landing-section-card-${activeLandingSection || 'features'}`;
    setActiveLandingSection(null);
    window.setTimeout(() => document.getElementById(focusCardId)?.focus(), 0);
  };

  const closeLandingExperience = () => {
    setActiveLandingSection(null);
    setIsExperienceOpen(false);
    setIsMenuOpen(false);
    focusLandingNavigation();
  };
  const landingSectionCards = [
    { id: 'features', icon: 'shield-check', title: 'Why Choose LaundryGO', description: 'See the simple features that make laundry care easier.' },
    { id: 'how-it-works', icon: 'calendar', title: 'Simple Process', description: 'Follow your laundry from drop-off through pickup.' },
    { id: 'technology', icon: 'package', title: 'Our Technology', description: 'Explore order tracking and helpful updates.' },
    { id: 'pricing', icon: 'services', title: 'Our Services', description: 'Compare laundry services and clear pricing.' },
    { id: 'testimonials', icon: 'users', title: 'Customer Stories', description: 'Read what customers say about LaundryGO.' },
    { id: 'faq', icon: 'circle-help', title: 'Got Questions?', description: 'Find answers to common service questions.' }
  ];
  const [featuresRef, featuresVisible] = useScrollReveal();
  const [howItWorksRef, howItWorksVisible] = useScrollReveal();
  const [showcaseRef, showcaseVisible] = useScrollReveal();
  const [pricingRef, pricingVisible] = useScrollReveal();
  const [testimonialsRef, testimonialsVisible] = useScrollReveal();
  const [faqRef, faqVisible] = useScrollReveal();

  const features = [
    {
      icon: 'bell',
      title: 'SMS & Email Notifications',
      description: 'Receive updates throughout the order process, from order confirmation to pickup readiness.',
      footer: { type: 'status', text: 'Ready for pickup', dot: true }
    },
    {
      icon: 'archive',
      title: 'Real-Time Order Tracking',
      description: 'Check your laundry order status through the web portal and stay informed at every stage.',
      footer: { type: 'status', text: 'Washing → Drying → Ready', arrow: true }
    },
    {
      icon: 'banknote',
      title: 'Flexible Payment Options',
      description: 'Choose from the payment methods supported by the laundry service for a convenient checkout.',
      footer: { type: 'chips', items: ['Cash', 'GCash'] }
    },
    {
      icon: 'hourglass',
      title: 'Digital Weighing & Receipts',
      description: 'Get clear order details with recorded weight, selected service, and total cost.',
      footer: { type: 'text', text: 'Digital Slip' }
    },
    {
      icon: 'shield-check',
      title: 'Walk-in or Registered',
      description: 'Visit the shop as a walk-in customer or create an account to access online order tracking.',
      footer: { type: 'chips', items: ['Web Account'] }
    },
    {
      icon: 'tag',
      title: 'Promos & Discounts',
      description: 'Keep track of available promotions and applicable discounts when placing your order.',
      footer: { type: 'code', code: 'CODE: FIRST10', offer: '10% OFF' }
    }
  ];

  const howItWorksSteps = [
    {
      number: '01',
      icon: 'calendar-check',
      photo: '/images/how-booking.jpg',
      title: 'Book or Drop Off',
      footer: 'Walk-ins welcome',
      description: 'Book a drop-off time online or bring your laundry directly to the shop. Walk-ins are welcome.'
    },
    {
      number: '02',
      icon: 'scale',
      photo: '/images/how-weigh-confirm.png',
      title: 'Weigh & Confirm',
      footer: 'Digital receipt issued',
      description: 'Your laundry is weighed, your service is confirmed, and your order details are recorded.'
    },
    {
      number: '03',
      icon: 'wash-machine',
      photo: '/images/how-wash-finish.png',
      title: 'Wash, Dry & Finish',
      footer: 'Separate load care',
      description: 'Your laundry is processed according to your selected service, whether folding or pressing.'
    },
    {
      number: '04',
      icon: 'package-check',
      photo: '/images/how-pickup-laundry.png',
      title: 'Pick Up Your Laundry',
      footer: 'SMS pickup alert',
      description: 'Check your order status and collect your clean laundry when it is ready for pickup.'
    }
  ];

  const pricingPlans = serviceRecords.map((service) => {
      const name = service.name.toLowerCase();
      const icon = name.includes('heavy') ? 'heavy'
        : name.includes('comforter') || name.includes('curtain') ? 'blanket'
          : name.includes('press') ? 'press' : 'fold';
      const turnaround = service.turnaroundHours
        ? `${service.turnaroundHours} hours`
        : 'Turnaround varies';
      return {
        id: service.code,
        name: service.name,
        price: service.pricePerKg,
        unit: '/kg',
        description: service.description,
        turnaround,
        photo: service.photoUrl
          ? resolveApiUrl(service.photoUrl)
          : getServicePicture(service.name).photo || '',
        features: [
          `Estimated turnaround: ${turnaround}`,
          'Price is set per kilogram',
          'Final total confirmed after weighing'
        ],
        icon
      };
    });
  const fallbackPricingPlans = [
    { id: 'wash-dry-fold', name: 'Wash, Dry & Fold', price: 30, unit: '/kg', photo: '/images/service-wash-fold.jpg', description: 'Everyday clothes washed, dried, and neatly folded.', turnaround: '24 hours', icon: 'fold', features: ['Estimated turnaround: 24 hours', 'Price is set per kilogram', 'Final total confirmed after weighing'] },
    { id: 'wash-dry-press', name: 'Wash, Dry & Press', price: 50, unit: '/kg', photo: '/images/service-wash-press.jpg', description: 'Clothes washed, dried, and pressed for a ready-to-wear finish.', turnaround: '24–48 hours', icon: 'press', features: ['Estimated turnaround: 24–48 hours', 'Price is set per kilogram', 'Final total confirmed after weighing'] },
    { id: 'heavy-laundry', name: 'Heavy Laundry', price: 40, unit: '/kg', photo: '/images/service-heavy-laundry.jpg', description: 'For bedsheets, towels, tablecloths, and other heavier household laundry.', turnaround: '24–48 hours', icon: 'heavy', features: ['Estimated turnaround: 24–48 hours', 'Price is set per kilogram', 'Final total confirmed after weighing'] },
    { id: 'comforters-curtains', name: 'Comforters & Curtains', price: 70, unit: '/kg', photo: '/images/service-comforters-curtains.jpg', description: 'Special care for bulky bedding and curtains.', turnaround: '48–72 hours', icon: 'blanket', features: ['Estimated turnaround: 48–72 hours', 'Price is set per kilogram', 'Final total confirmed after weighing'] }
  ];
  const displayedPricingPlans = pricingPlans.length ? pricingPlans : (serviceError ? fallbackPricingPlans : []);
  const servicePriceSummary = pricingPlans
    .map((service) => `${service.name}: ${peso(service.price)}/kg`)
    .join('; ');
  const turnaroundSummary = pricingPlans
    .map((service) => `${service.name}: ${service.turnaround}`)
    .join('; ');

  const submittedTestimonials = customerTestimonials.map((feedback) => ({
      name: feedback.name || 'LaundryGO customer',
      role: 'Customer feedback',
      photo: feedback.photo || '',
      rating: Math.max(1, Math.min(5, Number(feedback.rating) || 5)),
      text: feedback.text.trim(),
  }));
  const testimonials = [
    ...DEFAULT_TESTIMONIALS,
    ...submittedTestimonials,
  ];

  const faqs = [
    {
      question: 'What are your operating hours?',
      answer: 'We are open daily from 8:00 AM to 5:00 PM.'
    },
    {
      question: 'How do you charge for laundry services?',
      answer: servicePriceSummary
        ? `Services are priced per kilogram. Current prices: ${servicePriceSummary}. The final amount is confirmed after weighing.`
        : 'There are no active services available at the moment.'
    },
    {
      question: 'How long does laundry processing take?',
      answer: turnaroundSummary
        ? `Estimated turnaround times: ${turnaroundSummary}. Actual processing time may vary with order volume.`
        : 'Estimated processing times will appear when services are available.'
    },
    {
      question: 'What payment methods do you accept?',
      answer: 'Please confirm the payment methods currently supported by your shop and update this answer before deployment.'
    },
    {
      question: 'Do I need to create an account?',
      answer: 'Walk-in customers are welcome. Creating an account gives customers access to online order tracking and order information, depending on the features enabled in the system.'
    },
    {
      question: 'How can I track my order?',
      answer: 'Use the order information provided after drop-off. Registered customers can sign in to the web portal to check the status of their orders.'
    },
    {
      question: 'Can I use promo codes or discounts?',
      answer: 'Available promotions and discounts depend on the offers currently active at the shop. Ask the staff about applicable promotions when placing your order.'
    },
    {
      question: 'Where is your shop located?',
      answer: 'Our shop is located in Lamacan, Argao, Cebu.'
    }
  ];

  const [featureCardRef, isFeatureCardVisible] = useScrollRevealItems(features.length);
  const [processStepRef, isProcessStepVisible] = useScrollRevealItems(howItWorksSteps.length);
  const [pricingCardRef, isPricingCardVisible] = useScrollRevealItems(displayedPricingPlans.length);
  const [faqItemRef, isFAQItemVisible] = useScrollRevealItems(faqs.length);

  const showPreviousTestimonial = () => {
    setCurrentTestimonial((previous) =>
      previous === 0 ? testimonials.length - 1 : previous - 1
    );
  };

  const showNextTestimonial = () => {
    setCurrentTestimonial((previous) =>
      (previous + 1) % testimonials.length
    );
  };

  useEffect(() => {
    if (isTestimonialPaused || testimonials.length <= 1) return;

    const timer = window.setInterval(() => {
      setCurrentTestimonial((previous) =>
        (previous + 1) % testimonials.length
      );
    }, 6000);

    return () => window.clearInterval(timer);
  }, [isTestimonialPaused, testimonials.length]);

  const testimonialOffsets = testimonials.length > 2
    ? [-1, 0, 1]
    : testimonials.length === 2 ? [0, 1] : testimonials.length === 1 ? [0] : [];
  const testimonialSlots = testimonialOffsets.map((offset) => ({
    index: (currentTestimonial + offset + testimonials.length) % testimonials.length,
    position: offset < 0 ? 'left' : offset > 0 ? 'right' : 'center'
  }));
  return (
    <div className="landing-production">

      <div className="bubbles-container" aria-hidden="true">
        <div className="bubble bubble-1" />
        <div className="bubble bubble-2" />
        <div className="bubble bubble-3" />
        <div className="bubble bubble-4" />
        <div className="bubble bubble-5" />
      </div>

      {/* NAVBAR */}
      <nav className={`navbar-production ${scrolled ? 'scrolled' : ''}`} aria-label="Main navigation">
        <div className="navbar-container-production">
          <Link to="/" className="navbar-logo" aria-label="LaundryGO Home">
            <span className="navbar-brand-mark" aria-hidden="true">
              <LaundryMark size={42} />
            </span>
            <span className="navbar-brand-copy">
              <strong>Laundry<span>Go</span></strong>
              <small>Fresh clothes. Easy tracking.</small>
            </span>
          </Link>

          <ul className={`nav-menu-production ${isMenuOpen ? 'mobile-open' : ''}`} id="mobile-navigation">
            {[
              ['features', 'Features'],
              ['how-it-works', 'How It Works'],
              ['technology', 'Technology'],
              ['pricing', 'Pricing'],
              ['testimonials', 'Testimonials'],
              ['faq', 'FAQ'],
            ].map(([id, label]) => (
              <li key={id}><a href={`#${id}`} className="nav-link-production" onClick={(event) => { event.preventDefault(); navigateToLandingSection(id); }}>{label}</a></li>
            ))}
            <li className="nav-cta-list-item"><Link to="/login" className="cta-nav-button cta-nav-mobile">Get Started <PictureIcon name="arrowright" size={18} /></Link></li>
          </ul>

          <Link to="/login" className="cta-nav-button cta-nav-desktop">Get Started <PictureIcon name="arrowright" size={18} /></Link>
<button
            className="mobile-menu-toggle"
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <PictureIcon name="x" size={24} /> : (
              <svg className="mobile-menu-bars" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-laundromat">
        <video className="hero-bg-video" autoPlay muted loop playsInline preload="metadata">
          <source src="/videos/Laundrygo-Hero-UserClip.mp4" type="video/mp4" />
        <span className="hero-watermark-cover" aria-hidden="true" />
        </video>

        <div className="hero-centered-content">
          <div className="hero-content-inner">
            <div className="hero-eyebrow-row">
              <div className="hero-eyebrow slide-up-stagger">
                <span className="hero-eyebrow-icon"><PictureIcon name="crown" size={15} /></span>
                LAUNDRY CARE, MADE SIMPLE
              </div>
              <div className="hero-eyebrow hero-location-eyebrow slide-up-stagger delay-1">
                <span className="hero-eyebrow-icon"><PictureIcon name="map-pin" size={15} /></span>
                LAMACAN, ARGAO, CEBU <span aria-hidden="true">•</span> OPEN DAILY
              </div>
            </div>

            <h1 className="hero-main-heading slide-up-stagger delay-1">
              Timeless care
              <br className="hero-heading-break" />
              <span className="hero-heading-highlight"> for every thread.</span>
            </h1>

            <p className="hero-sub-text slide-up-stagger delay-2">
              Professional wash, dry, and fold services with convenient
              order tracking. Drop off your laundry and stay updated
              until it is ready for pickup.
            </p>
            <section className="social-proof-strip" aria-label="LaundryGO statistics">
              <div className="proof-container">
                <div className="proof-stat">
                  <span className="proof-icon-wrap"><ShoppingCart size={27} strokeWidth={2.5} className="proof-icon proof-icon-cart" aria-hidden="true" /></span>
                  <div className="proof-content">
                    <div className="proof-number"><AnimatedMetric value={1250} suffix="+" /></div>
                    <div className="proof-label">Orders Completed</div>
                  </div>
                </div>
                <div className="proof-divider" />
                <div className="proof-stat">
                  <span className="proof-icon-wrap"><UsersRound size={29} strokeWidth={2.5} className="proof-icon proof-icon-customers" aria-hidden="true" /></span>
                  <div className="proof-content">
                    <div className="proof-number"><AnimatedMetric value={850} suffix="+" /></div>
                    <div className="proof-label">Happy Customers</div>
                  </div>
                </div>
                <div className="proof-divider" />
                <div className="proof-stat">
                  <span className="proof-icon-wrap"><Star size={26} strokeWidth={1.7} className="proof-icon proof-icon-star" aria-hidden="true" /></span>
                  <div className="proof-content">
                    <div className="proof-number"><AnimatedMetric value={4.9} decimals={1} suffix="/5" /></div>
                    <div className="proof-label">Average Rating</div>
                  </div>
                </div>
              </div>
            </section>
            <div className="hero-trust-line" aria-label="LaundryGO benefits">
              <span><PictureIcon name="check" size={18} /> Clear service pricing</span>
              <span><PictureIcon name="check" size={18} /> Convenient order updates</span>
              <span><PictureIcon name="check" size={18} /> Walk-ins welcome</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom-fade" aria-hidden="true" />
      </section>

      {/* SAME-VIEW SECTION CHOOSER */}
      <div
        className="landing-experience-overlay"
        hidden={false}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeLandingExperience();
        }}
      >
        <div
          className="landing-experience-shell"
          ref={experienceDialogRef}
          tabIndex={-1}
          aria-label={activeLandingSection
            ? landingSectionCards.find((card) => card.id === activeLandingSection)?.title || 'LaundryGO information'
            : 'Explore LaundryGO sections'}
        >
          <div className="landing-experience-toolbar">

            <button className="landing-experience-close" type="button" onClick={closeLandingExperience} aria-label="Close section chooser">
              <PictureIcon name="x" size={20} />
              <span>Close</span>
            </button>
          </div>
      {/* QUICK SECTION SELECTOR */}
      <section id="landing-section-hub" className={`landing-section-hub ${activeLandingSection ? 'has-active-section' : ''}`} aria-label="LaundryGO sections">
        <div className="landing-hub-container">
          {activeLandingSection ? (
            <div className="landing-section-back-row">
              <button id="landing-experience-back" ref={experienceBackButtonRef} className="landing-section-back" type="button" onClick={returnToLandingChoices}>
                <PictureIcon name="arrow-left" size={18} />
                Back
              </button>

            </div>
          ) : (
            <>
              <div className="landing-hub-heading">
                <span className="section-eyebrow">Explore LaundryGO</span>
                <h2 id="landing-hub-title">What would you like to <span>know?</span></h2>
                <p>Choose a card to open that section without browsing the whole page.</p>
              </div>
              <div className="landing-section-cards" role="group" aria-label="Choose a landing page section">
                {landingSectionCards.map((card) => (
                  <button
                    key={card.id}
                    id={`landing-section-card-${card.id}`}
                    className="landing-section-card"
                    type="button"
                    aria-controls={card.id}
                    onClick={() => navigateToLandingSection(card.id)}
                  >
                    <span className="landing-section-card-icon"><PictureIcon name={card.icon} size={25} /></span>
                    <span className="landing-section-card-copy">
                      <strong>{card.title}</strong>
                      <small>{card.description}</small>
                    </span>
                    <PictureIcon name="chevron-right" size={19} className="landing-section-card-arrow" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      {/* FEATURES */}
      <section id="features" className="features-section" ref={featuresRef} role="region" aria-label="Why Choose LaundryGO">
        <div className="section-container">
          <div className={`section-header ${featuresVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Why Choose LaundryGO</span>
            <h2 className="section-heading">
              Laundry day, <span className="heading-accent">made easier.</span>
            </h2>
            <p className="section-subheading">
              Enjoy convenient laundry care with clear pricing,
              helpful updates, and a simple order experience.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => {
              return (
                <article
                  key={feature.title}
                  ref={featureCardRef(index)}
                  className={`feature-card ${isFeatureCardVisible(index) ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  <div className="feature-icon-wrapper">
                    <PictureIcon name={feature.icon} size={27} />
                  </div>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                                    {feature.footer && (
                    <div className={`feature-card-footer footer-${feature.footer.type}`}>
                      {feature.footer.type === 'chips' ? (
                        feature.footer.items.map((item) => <span className="feature-footer-chip" key={item}>{item}</span>)
                      ) : feature.footer.type === 'code' ? (
                        <><span className="feature-footer-code">{feature.footer.code}</span><span className="feature-footer-offer">{feature.footer.offer}</span></>
                      ) : (
                        <><span>{feature.footer.text}</span>{feature.footer.arrow && <PictureIcon name="arrowright" size={15} />}{feature.footer.dot && <i className="feature-footer-dot" aria-hidden="true" />}</>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="how-it-works-section" ref={howItWorksRef} role="region" aria-label="Simple Process">
        <div className="section-container">
          <div className={`section-header ${howItWorksVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Simple Process</span>
            <h2 className="section-heading">
              Clean clothes in <span className="heading-accent">four steps.</span>
            </h2>
            <p className="section-subheading">
              From drop-off to pickup, getting your laundry done is simple.
            </p>
          </div>

          <div className="timeline-steps">
            {howItWorksSteps.map((step, index) => (
              <div
                key={step.number}
                ref={processStepRef(index)}
                className={`timeline-step ${isProcessStepVisible(index) ? 'visible' : ''}`}
                style={{ transitionDelay: `${index * 0.12}s` }}
              >
                <div className="step-photo" style={{ '--step-photo-url': `url("${step.photo}")` }}>
                  <img src={step.photo} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />
                </div>
                <div className="step-number-badge">{step.number}</div>
                <div className="step-content">
                  <h3 className="step-title"><PictureIcon name={step.icon} size={18} /> {step.title}</h3>
                  <p className="step-description">{step.description}</p>
                  <div className="step-footer">
                    <span className="step-footer-label">{step.footer}</span>
                    <span className={`timeline-connector ${index === howItWorksSteps.length - 1 ? 'is-complete' : ''}`} aria-hidden="true">
                      <PictureIcon name={index === howItWorksSteps.length - 1 ? 'check' : 'arrowright'} size={16} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SYSTEM SHOWCASE */}
      <section id="technology" className="showcase-section" ref={showcaseRef} role="region" aria-label="Our Technology">
        <div className="section-container">
          <div className={`section-header ${showcaseVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Our Technology</span>
            <h2 className="section-heading">
              Stay updated at <span className="heading-accent">every step.</span>
            </h2>
            <p className="section-subheading">
              A convenient web experience to help customers follow
              their laundry orders and stay informed.
            </p>
          </div>

          <div className={`showcase-visual ${showcaseVisible ? 'visible' : ''}`}>
            <div className="showcase-glow" aria-hidden="true" />
            <div className="device-frame desktop-frame">
              <div className="device-browser-bar">
                <span /><span /><span />
                <div className="device-browser-address">laundrygo.app</div>
              </div>
              <img
                src="/images/laundry-app-ui.jpg"
                alt="Laundry app home and order tracking screens"
                className="device-screen"
                loading="lazy"
                onError={(event) => event.currentTarget.remove()}
              />
            </div>

            <div className="device-frame mobile-frame">
              <div className="mobile-device-notch" />
              <img
                src="/images/laundrygo-mobile-interface.jpg"
                alt="Modern LaundryGO mobile app interface"
                className="device-screen"
                loading="lazy"
                onError={(event) => event.currentTarget.remove()}
              />
            </div>

            <div className="showcase-floating-card showcase-floating-top">
              <span className="showcase-floating-icon"><PictureIcon name="bell" size={18} /></span>
              <span>
                <strong>Helpful notifications</strong>
                <small>Know when your order is ready</small>
              </span>
            </div>

            <div className="showcase-floating-card showcase-floating-bottom">
              <span className="showcase-floating-icon"><PictureIcon name="package" size={18} /></span>
              <span>
                <strong>Order tracking</strong>
                <small>Stay updated on your laundry</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="pricing-section" ref={pricingRef} role="region" aria-label="Our Services">
        <div className="section-container">
          <div className={`section-header ${pricingVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Our Services</span>
            <h2 className="section-heading">
              Quality care. <span className="heading-accent">Clear prices.</span>
            </h2>
            <p className="section-subheading">
              Choose the laundry service that fits your needs.
              Pricing is displayed per kilogram.
            </p>
          </div>

          {serviceError && !pricingPlans.length && <p className="pricing-offline-note" role="status">Showing standard LaundryGO prices while the live catalog is unavailable.</p>}`r`n          <div className="pricing-grid">
            {displayedPricingPlans.length ? displayedPricingPlans.map((plan, index) => {
              const cardBadge = plan.badge || (index === 0 ? 'Popular' : (plan.turnaround || '').replace(/\s+hours?/i, ' HRS'));
              return (
                <article
                  key={plan.id}
                  ref={pricingCardRef(index)}
                  className={`pricing-card ${plan.highlighted ? 'highlighted' : ''} ${isPricingCardVisible(index) ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  <div className={`pricing-badge ${index === 0 ? "is-popular" : "is-turnaround"}`}>{cardBadge}</div>
                  <div className={`pricing-icon${plan.photo ? ' has-photo' : ''}`}>
                    <PictureIcon name={plan.icon} size={27} />
                    {plan.photo && (
                      <img
                        src={plan.photo}
                        alt=""
                        className="pricing-service-photo"
                        loading="lazy"
                        onError={(event) => event.currentTarget.remove()}
                      />
                    )}
                  </div>
                  <h3 className="pricing-name">{plan.name}</h3>
                  <div className="pricing-price">
                    <span className="price-amount">{peso(plan.price)}</span>
                    <span className="price-unit">{plan.unit}</span>
                  </div>
                  <p className="pricing-description">{plan.description}</p>
                  <div className="pricing-divider" />
                  <ul className="pricing-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <span className="pricing-check"><PictureIcon name="check" size={13} /></span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/login"
                    className={`pricing-cta ${plan.highlighted ? 'primary' : 'secondary'}`}
                  >
                    Choose Service <PictureIcon name="arrowright" size={16} />
                  </Link>
                </article>
              );
            }) : (
              <p className="pricing-empty">
                {serviceError || (servicesLoading
                  ? 'Loading services…'
                  : 'There are no active services available right now.')}
              </p>
            )}
          </div>

          <p className="pricing-note">
            <PictureIcon name="shield-check" size={15} />
            Final order cost is based on the recorded laundry weight and selected service.
          </p>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="testimonials-section" ref={testimonialsRef} role="region" aria-label="Customer Stories">
        <div className="section-container testimonial-frame">
          <div
            className={`testimonials-carousel ${testimonialsVisible ? 'visible' : ''}`}
            onMouseEnter={() => setIsTestimonialPaused(true)}
            onMouseLeave={() => setIsTestimonialPaused(false)}
            onFocus={() => setIsTestimonialPaused(true)}
            onBlur={() => setIsTestimonialPaused(false)}
          >
            <div className="testimonial-panel-heading">
              <button className="carousel-nav prev" type="button" onClick={showPreviousTestimonial} aria-label="Previous testimonial" disabled={testimonials.length < 2}>
                <PictureIcon name="chevron" size={23} />
              </button>
              <h2>What Our Customers Say About Us</h2>
              <button className="carousel-nav next" type="button" onClick={showNextTestimonial} aria-label="Next testimonial" disabled={testimonials.length < 2}>
                <PictureIcon name="chevron" size={23} />
              </button>
            </div>
            {!!testimonials.length && (
              <div className="carousel-dots" aria-label="Choose a testimonial">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`dot ${index === currentTestimonial ? 'active' : ''}`}
                    onClick={() => setCurrentTestimonial(index)}
                    aria-label={`Show testimonial ${index + 1}`}
                    aria-current={index === currentTestimonial ? 'true' : undefined}
                  />
                ))}
              </div>
            )}
            {testimonials.length ? (
              <div className="testimonials-track testimonial-stage" aria-live="polite">
                {testimonialSlots.map(({ index, position }) => (
                  <div
                    key={`${testimonials[index].name}-${index}-${position}`}
                    className={`testimonial-slide testimonial-slide-${position} ${position === 'center' ? 'active' : ''}`}
                    aria-hidden={position !== 'center'}
                  >
                    <TestimonialCard {...testimonials[index]} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="testimonial-empty">No customer reviews yet.</p>
            )}
          </div>
        </div>
      </section>
      {/* FAQ */}
      <section id="faq" className="faq-section" ref={faqRef} role="region" aria-label="Got Questions">
        <div className="section-container">
          <div className={`section-header ${faqVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Got Questions?</span>
            <h2 className="section-heading">
              Answers to your <span className="heading-accent">questions.</span>
            </h2>
            <p className="section-subheading">
              Find helpful information about LaundryGO services.
            </p>
          </div>

          <div className={`faq-accordion ${faqVisible ? 'visible' : ''}`}>
            {faqs.map((faq, index) => (
              <FAQItem
                key={faq.question}
                id={index}
                question={faq.question}
                answer={faq.answer}
                revealRef={faqItemRef(index)}
                isRevealed={isFAQItemVisible(index)}
                isOpen={openFAQ === index}
                onToggle={() => setOpenFAQ((current) => current === index ? null : index)}
              />
            ))}
          </div>
        </div>
      </section>

      </div>
      </div>

      {/* FINAL CTA */}
      <section className="final-cta-section">
        <div className="final-cta-content">
          <span className="final-cta-kicker">
            <PictureIcon name="sparkles" size={15} /> A FRESHER WAY TO DO LAUNDRY
          </span>
          <h2>Make laundry day a little easier.</h2>
          <p>
            Get started with LaundryGO and enjoy a simpler way
            to manage your laundry orders.
          </p>
          <Link to="/login" className="final-cta-button">
            Get Started Now <PictureIcon name="arrowright" size={18} />
          </Link>
        </div>
        <div className="final-cta-decoration final-cta-decoration-one" />
        <div className="final-cta-decoration final-cta-decoration-two" />
      </section>

      {/* FOOTER */}
      <footer className="footer-production">
        <svg className="footer-wave-art" viewBox="0 0 1600 520" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="footer-wave-back" d="M0 332 C180 378 250 456 438 438 C650 418 768 378 990 398 C1190 416 1402 334 1600 82 L1600 520 L0 520 Z" />
          <path className="footer-wave-middle" d="M0 388 C178 421 300 482 500 454 C720 423 866 390 1080 404 C1288 418 1446 300 1600 174 L1600 520 L0 520 Z" />
          <path className="footer-wave-front" d="M0 436 C210 464 335 508 548 475 C762 442 920 402 1122 421 C1320 439 1472 342 1600 270 L1600 520 L0 520 Z" />
        </svg>
        <div className="footer-container">
          <div className="footer-grid">
            <div className="footer-column brand-column">
              <div className="footer-logo">
                <span className="navbar-brand-mark" aria-hidden="true">
                  <LaundryMark size={38} />
                </span>
                <span className="logo-text-production">LaundryGo</span>
              </div>
              <p className="footer-description">Easy drop-off laundry care, made simple.</p>
              <div className="footer-brand-tagline">Fresh clothes. Easy tracking.</div>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Quick Links</h4>
              <ul className="footer-links">
                <li><span className="footer-static-link"><PictureIcon name="shield-check" size={19} /><span>Features</span></span></li>
                <li><span className="footer-static-link"><PictureIcon name="calendar" size={19} /><span>How It Works</span></span></li>
                <li><span className="footer-static-link"><PictureIcon name="tag" size={19} /><span>Pricing</span></span></li>
                <li><span className="footer-static-link"><PictureIcon name="circle-help" size={19} /><span>FAQs</span></span></li>
                <li><span className="footer-static-link"><PictureIcon name="user" size={19} /><span>Sign In</span></span></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Our Services</h4>
              <ul className="footer-links">
                {displayedPricingPlans.map((service) => (
                  <li key={service.id}><span className="footer-static-link"><PictureIcon name={service.icon} size={19} /><span>{service.name}</span></span></li>
                ))}
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Contact Us</h4>
              <ul className="footer-contact">
                <li><PictureIcon name="map-pin" size={16} /><span>Lamacan Argao Cebu</span></li>
                <li><PictureIcon name="phone" size={16} /><span>09702560282</span></li>
                <li><PictureIcon name="envelope" size={16} /><span>LaundryGo@gmail.com</span></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copyright">
              © {new Date().getFullYear()} LaundryGO. All rights reserved.
            </p>

          </div>
        </div>
      </footer>

    </div>
  );
}
