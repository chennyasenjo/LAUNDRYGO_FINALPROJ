
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { Icon as PictureIcon } from "../components/shared/PortalIcon";
import LaundryMark from "../components/shared/LaundryMark.jsx";
import { getServices, peso } from "../services/adminService.js";
import { getServicePicture, useStore } from "./admin/AdminUI.jsx";
import './LandingPage.css';

const CUSTOMER_FEEDBACK_KEY = 'laundrygo_customer_feedback_v1';

function readCustomerFeedback() {
  try {
    const entries = JSON.parse(window.localStorage.getItem(CUSTOMER_FEEDBACK_KEY) || '[]');
    return Array.isArray(entries) ? entries.filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim()) : [];
  } catch {
    return [];
  }
}

// ============================================
// ANIMATED COUNTER
// ============================================

function AnimatedCounter({
  target,
  duration = 2000,
  suffix = '',
  prefix = '',
  decimals = 0
}) {
  const [prefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  const [count, setCount] = useState(prefersReducedMotion ? target : 0);
  const [isVisible, setIsVisible] = useState(prefersReducedMotion);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(node);
      }
    }, { threshold: 0.5 });

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!isVisible || prefersReducedMotion) return;

    let startTime = null;
    let animationFrame;

    const animate = (timestamp) => {
      if (startTime === null) startTime = timestamp;

      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = eased * target;

      setCount(
        decimals
          ? Number(nextValue.toFixed(decimals))
          : Math.floor(nextValue)
      );

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [isVisible, prefersReducedMotion, target, duration, decimals]);

  return (
    <span
      ref={ref}
      className={`counter-number ${decimals ? 'counter-number-decimal' : ''}`}
      aria-live="off"
    >
      {prefix}
      {decimals ? count.toFixed(decimals) : count.toLocaleString('en-US')}
      {suffix}
    </span>
  );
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

// ============================================
// FAQ
// ============================================

function FAQItem({ question, answer, isOpen, onToggle, id }) {
  const answerId = `faq-answer-${id}`;

  return (
    <div className={`faq-accordion-item ${isOpen ? 'open' : ''}`}>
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
    <div className="testimonial-card">
      <div className="testimonial-stars" aria-label={`${rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} className={`testimonial-star-icon ${index < rating ? "is-filled" : ""}`} size={16} aria-hidden="true" />
        ))}
      </div>

      <p className="testimonial-text">“{text}”</p>

      <div className="testimonial-author">
        {photo ? <img src={photo} alt="" className="testimonial-photo" loading="lazy" /> : <span className="testimonial-photo testimonial-initials" aria-hidden="true">{initials || 'LG'}</span>}
        <div className="testimonial-info">
          <div className="testimonial-name">{name}</div>
          <div className="testimonial-role">{role}</div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function LandingPage() {
  const serviceRecords = useStore(getServices);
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


  const focusLandingNavigation = () => {
    window.setTimeout(() => {
      const returnTarget = window.innerWidth <= 1024
        ? document.querySelector('.mobile-menu-toggle')
        : document.querySelector('.nav-link-production');
      returnTarget?.focus();
    }, 0);
  };
  const openLandingChoices = () => {
    setActiveLandingSection(null);
    setIsExperienceOpen(true);
    setIsMenuOpen(false);
  };
  const navigateToLandingSection = (id) => {

    setActiveLandingSection(id);
    setIsExperienceOpen(true);
    setIsMenuOpen(false);
    window.setTimeout(() => experienceBackButtonRef.current?.focus(), 0);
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
      description: 'Receive updates throughout the order process, from order confirmation to pickup readiness.'
    },
    {
      icon: 'package',
      title: 'Real-Time Order Tracking',
      description: 'Check your laundry order status through the web portal and stay informed at every stage.'
    },
    {
      icon: 'peso',
      title: 'Flexible Payment Options',
      description: 'Choose from the payment methods supported by the laundry service for a convenient checkout.'
    },
    {
      icon: 'clock',
      title: 'Digital Weighing & Receipts',
      description: 'Get clear order details with recorded weight, selected service, and total cost.'
    },
    {
      icon: 'shield-check',
      title: 'Walk-in or Registered',
      description: 'Visit the shop as a walk-in customer or create an account to access online order tracking.'
    },
    {
      icon: 'crown',
      title: 'Promos & Discounts',
      description: 'Keep track of available promotions and applicable discounts when placing your order.'
    }
  ];

  const howItWorksSteps = [
    {
      number: '01',
      icon: 'calendar-check',
      photo: '/images/how-booking.jpg',
      title: 'Book or Drop Off',
      description: 'Book a drop-off time online or bring your laundry directly to the shop. Walk-ins are welcome.'
    },
    {
      number: '02',
      icon: 'scale',
      photo: '/images/how-dropoff.jpg',
      title: 'Weigh & Confirm',
      description: 'Your laundry is weighed, your service is confirmed, and your order details are recorded.'
    },
    {
      number: '03',
      icon: 'wash-machine',
      photo: '/images/laundry.jpg',
      title: 'Wash, Dry & Finish',
      description: 'Your laundry is processed according to your selected service, whether folding or pressing.'
    },
    {
      number: '04',
      icon: 'package-check',
      photo: '/images/how-collection.jpg',
      title: 'Pick Up Your Laundry',
      description: 'Check your order status and collect your clean laundry when it is ready for pickup.'
    }
  ];

  const pricingPlans = serviceRecords
    .filter((service) => service.active)
    .map((service) => {
      const name = service.name.toLowerCase();
      const icon = name.includes('heavy') ? 'heavy'
        : name.includes('comforter') || name.includes('curtain') ? 'blanket'
          : name.includes('press') ? 'press' : 'fold';
      return {
        id: service.id,
        name: service.name,
        price: service.pricePerKg,
        unit: '/kg',
        description: service.description,
        turnaround: service.est || 'Turnaround varies',
        photo: service.photo || getServicePicture(service.name).photo || '',
        features: [
          `Estimated turnaround: ${service.est || 'Turnaround varies'}`,
          'Price is set per kilogram',
          'Final total confirmed after weighing'
        ],
        icon
      };
    });
  const servicePriceSummary = pricingPlans
    .map((service) => `${service.name}: ${peso(service.price)}/kg`)
    .join('; ');
  const turnaroundSummary = pricingPlans
    .map((service) => `${service.name}: ${service.turnaround}`)
    .join('; ');

  const demoTestimonials = [
    {
      name: 'Elon Musk',
      role: 'Fictional demo',
      photo: '/images/testimonial-elon-musk.jpg',
      rating: 5,
      text: 'Maayo kaayo ang serbisyo sa LaundryGo! Dali ra ang proseso, limpyo ug humot pa gyud ang akong mga sinina. Convenient kaayo para sa mga busy nga tawo!'
    },
    {
      name: 'René Descartes',
      role: 'Fictional demo',
      photo: '/images/testimonial-rene-descartes.webp',
      rating: 5,
      text: 'Impressive kaayo ang LaundryGo! Modern ug sayon gamiton ang ilang system. Dili na hasol ang pagpa-laundry kay organized ug paspas ang ilang serbisyo. Highly recommended!'
    },
    {
      name: 'Albert Einstein',
      role: 'Fictional demo',
      photo: '/images/testimonial-einstein.jpg',
      rating: 5,
      text: 'Brilliant kaayo ang idea sa LaundryGo! Limpyo ang mga sinina, affordable ang presyo, ug buotan kaayo ang staff. Truly a smart solution para sa adlaw-adlaw nga panginahanglan!'
    }
  ];
  const testimonials = [
    ...demoTestimonials,
    ...customerTestimonials.map((feedback) => ({
      name: feedback.name || 'LaundryGO customer',
      role: 'Customer feedback',
      photo: feedback.photo || '',
      rating: Math.max(1, Math.min(5, Number(feedback.rating) || 5)),
      text: feedback.text.trim(),
    })),
  ];

  const faqs = [
    {
      question: 'What are your operating hours?',
      answer: '[ADD YOUR ACTUAL BUSINESS HOURS HERE] Update this answer with your confirmed opening and closing times.'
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
      answer: '[ADD YOUR COMPLETE SHOP ADDRESS HERE] Include the street, barangay, city, and a nearby landmark.'
    }
  ];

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
            <li><button onClick={openLandingChoices} className="nav-link-production nav-link-explore"><span className="nav-explore-title">How LaundryGO Works</span><span className="nav-explore-hint">Click to explore <PictureIcon name="arrowright" size={13} /></span></button></li>
            <li className="nav-cta-list-item"><Link to="/login" className="cta-nav-button cta-nav-mobile">Get Started <PictureIcon name="arrowright" size={18} /></Link></li>
          </ul>

          <Link to="/login" className="cta-nav-button cta-nav-desktop">Get Started <PictureIcon name="arrowright" size={18} /></Link>


                    <button className="nav-mobile-explore" type="button" onClick={openLandingChoices} aria-label="How LaundryGO works, click to explore">
            <span>Explore</span>
            <PictureIcon name="arrowright" size={15} />
          </button>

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
          <source src="/videos/Laundrygo-Hero.mp4" type="video/mp4" />
        </video>

        <div className="hero-centered-content">
          <div className="hero-content-inner">
            <div className="hero-eyebrow slide-up-stagger">
              <span className="hero-eyebrow-icon"><PictureIcon name="crown" size={15} /></span>
              LAUNDRY CARE, MADE SIMPLE
            </div>

            <h1 className="hero-main-heading slide-up-stagger delay-1">
              Timeless care for
              <span className="hero-heading-highlight"> every thread.</span>
            </h1>

            <p className="hero-sub-text slide-up-stagger delay-2">
              Professional wash, dry, and fold services with convenient
              order tracking. Drop off your laundry and stay updated
              until it is ready for pickup.
            </p>

            <div className="hero-trust-line">
              <span><PictureIcon name="check" size={15} /> Clear service pricing</span>
              <span><PictureIcon name="check" size={15} /> Convenient order updates</span>
              <span><PictureIcon name="check" size={15} /> Walk-ins welcome</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom-fade" aria-hidden="true" />
      </section>

      {/* ANIMATED SOCIAL PROOF STATISTICS */}
      <section className="social-proof-strip" aria-label="LaundryGO statistics" hidden={isExperienceOpen}>
        <div className="proof-container">

          <div className="proof-stat">
            <span className="proof-icon-wrap">
              <PictureIcon name="bar-chart" size={23} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={1250} duration={2200} suffix="+" />
              </div>
              <div className="proof-label">Orders Completed</div>
            </div>
          </div>

          <div className="proof-divider" />

          <div className="proof-stat">
            <span className="proof-icon-wrap">
              <PictureIcon name="users" size={23} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={850} duration={2400} suffix="+" />
              </div>
              <div className="proof-label">Happy Customers</div>
            </div>
          </div>

          <div className="proof-divider" />

          <div className="proof-stat">
            <span className="proof-icon-wrap">
              <PictureIcon name="star" size={23} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={4.9} duration={2000} decimals={1} suffix="/5" />
              </div>
              <div className="proof-label">Average Rating</div>
            </div>
          </div>

        </div>
      </section>

      {/* SAME-VIEW SECTION CHOOSER */}
      <div
        className="landing-experience-overlay"
        hidden={!isExperienceOpen}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeLandingExperience();
        }}
      >
        <div
          className="landing-experience-shell"
          ref={experienceDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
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
      <section id="features" className="features-section" ref={featuresRef} hidden={activeLandingSection !== "features"} role="region" aria-label="Why Choose LaundryGO">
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
                  className={`feature-card ${featuresVisible ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  <div className="feature-icon-wrapper">
                    <PictureIcon name={feature.icon} size={27} />
                  </div>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                  <span className="feature-card-accent" aria-hidden="true" />
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="how-it-works-section" ref={howItWorksRef} hidden={activeLandingSection !== "how-it-works"} role="region" aria-label="Simple Process">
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
                className={`timeline-step ${howItWorksVisible ? 'visible' : ''}`}
                style={{ transitionDelay: `${index * 0.12}s` }}
              >
                <div className="step-photo">
                  <img src={step.photo} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />
                </div>
                <div className="step-number-badge">{step.number}</div>
                <div className="step-content">
                  <h3 className="step-title"><PictureIcon name={step.icon} size={18} /> {step.title}</h3>
                  <p className="step-description">{step.description}</p>
                </div>
                {index < howItWorksSteps.length - 1 && (
                  <div className="timeline-connector" aria-hidden="true">
                    <PictureIcon name="arrowright" size={17} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SYSTEM SHOWCASE */}
      <section id="technology" className="showcase-section" ref={showcaseRef} hidden={activeLandingSection !== "technology"} role="region" aria-label="Our Technology">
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
      <section id="pricing" className="pricing-section" ref={pricingRef} hidden={activeLandingSection !== "pricing"} role="region" aria-label="Our Services">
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

          <div className="pricing-grid">
            {pricingPlans.length ? pricingPlans.map((plan, index) => {
              return (
                <article
                  key={plan.id}
                  className={`pricing-card ${plan.highlighted ? 'highlighted' : ''} ${pricingVisible ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  {plan.badge && <div className="pricing-badge">{plan.badge}</div>}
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
              <p className="pricing-empty">There are no active services available right now.</p>
            )}
          </div>

          <p className="pricing-note">
            <PictureIcon name="shield-check" size={15} />
            Final order cost is based on the recorded laundry weight and selected service.
          </p>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="testimonials-section" ref={testimonialsRef} hidden={activeLandingSection !== "testimonials"} role="region" aria-label="Customer Stories">
        <div className="section-container">
          <div className={`section-header ${testimonialsVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Customer Stories</span>
            <h2 className="section-heading">
              A better laundry <span className="heading-accent">experience.</span>
            </h2>
            <p className="section-subheading">
              Fictional demo testimonials — not real customers or endorsements.
            </p>
          </div>

          <div
            className={`testimonials-carousel ${testimonialsVisible ? 'visible' : ''}`}
            onMouseEnter={() => setIsTestimonialPaused(true)}
            onMouseLeave={() => setIsTestimonialPaused(false)}
            onFocus={() => setIsTestimonialPaused(true)}
            onBlur={() => setIsTestimonialPaused(false)}
          >
            <button className="carousel-nav prev" type="button" onClick={showPreviousTestimonial} aria-label="Previous testimonial">
              <PictureIcon name="chevron" size={23} />
            </button>

            <div className="testimonials-track" aria-live="polite">
              {testimonials.map((testimonial, index) => (
                <div
                  key={`${testimonial.name}-${index}`}
                  className={`testimonial-slide ${index === currentTestimonial ? 'active' : ''}`}
                  aria-hidden={index !== currentTestimonial}
                >
                  <TestimonialCard {...testimonial} />
                </div>
              ))}
            </div>

            <button className="carousel-nav next" type="button" onClick={showNextTestimonial} aria-label="Next testimonial">
              <PictureIcon name="chevron" size={23} />
            </button>

            <div className="carousel-dots">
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
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="faq-section" ref={faqRef} hidden={activeLandingSection !== "faq"} role="region" aria-label="Got Questions">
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
      <section className="final-cta-section" hidden={isExperienceOpen}>
        <div className="final-cta-content">
          <span className="final-cta-kicker">
            <PictureIcon name="sparkles" size={15} /> A FRESHER WAY TO DO LAUNDRY
          </span>
          <h2>Make laundry day a little easier.</h2>
          <p>
            Get started with LaundryGO and enjoy a simpler way
            to manage your laundry orders.
          </p>
          
        </div>
        <div className="final-cta-decoration final-cta-decoration-one" />
        <div className="final-cta-decoration final-cta-decoration-two" />
      </section>

      {/* FOOTER */}
      <footer className="footer-production" hidden={isExperienceOpen}>
        <div className="footer-container">
          <div className="footer-grid">
            <div className="footer-column brand-column">
              <div className="footer-logo">
                <span className="navbar-brand-mark" aria-hidden="true">
                  <LaundryMark size={38} />
                </span>
                <span className="logo-text-production">LaundryGO</span>
              </div>
              <p className="footer-description">Easy drop-off laundry care, made simple.</p>
              <div className="footer-brand-tagline">Fresh clothes. Easy tracking.</div>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Quick Links</h4>
              <ul className="footer-links">
                <li><button onClick={() => navigateToLandingSection('features')}>Features</button></li>
                <li><button onClick={() => navigateToLandingSection('how-it-works')}>How It Works</button></li>
                <li><button onClick={() => navigateToLandingSection('pricing')}>Pricing</button></li>
                <li><button onClick={() => navigateToLandingSection('faq')}>FAQs</button></li>
                <li><Link to="/login">Sign In</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Our Services</h4>
              <ul className="footer-links">
                {pricingPlans.map((service) => (
                  <li key={service.id}><Link to="/login">{service.name}</Link></li>
                ))}
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Contact Us</h4>
              <ul className="footer-contact">
                <li><PictureIcon name="map-pin" size={16} /><span>[Add actual shop address]</span></li>
                <li><PictureIcon name="phone" size={16} /><span>[Add actual contact number]</span></li>
                <li><PictureIcon name="envelope" size={16} /><span>[Add actual business email]</span></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copyright">
              © {new Date().getFullYear()} LaundryGO. All rights reserved.
            </p>
            <div className="footer-social-legal">
              <span className="footer-made-for">Made for easier laundry days.</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
