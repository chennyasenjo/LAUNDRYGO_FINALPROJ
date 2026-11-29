
import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  Clock, Shield, Award, DollarSign, Bell, ChevronRight,
  ChevronDown, Menu, X, MapPin, Phone, Mail, Sparkles,
  Package, TrendingUp, Users, Star, ChevronLeft, Check,
  Shirt, Wind, BedDouble, ArrowRight, Play, Sparkle
} from 'lucide-react';
import './LandingPage.css';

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
        <ChevronDown
          className={`faq-chevron ${isOpen ? 'rotated' : ''}`}
          size={20}
          aria-hidden="true"
        />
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
  return (
    <div className="testimonial-card">
      <div className="testimonial-stars" aria-label={`${rating} out of 5 stars`}>
        {[...Array(5)].map((_, index) => (
          <Star
            key={index}
            size={16}
            fill={index < rating ? '#F59E0B' : 'none'}
            stroke={index < rating ? '#F59E0B' : '#CBD5E1'}
            aria-hidden="true"
          />
        ))}
      </div>

      <p className="testimonial-text">“{text}”</p>

      <div className="testimonial-author">
        <img src={photo} alt="" className="testimonial-photo" loading="lazy" />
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openFAQ, setOpenFAQ] = useState(null);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [isTestimonialPaused, setIsTestimonialPaused] = useState(false);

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
  }, []);

  const scrollToSection = (id) => {
    const element = document.getElementById(id);

    if (element) {
      const navbarHeight = window.innerWidth <= 640 ? 64 : 76;
      const top =
        element.getBoundingClientRect().top +
        window.scrollY -
        navbarHeight;

      window.scrollTo({
        top,
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth'
      });
    }

    setIsMenuOpen(false);
  };

  const [featuresRef, featuresVisible] = useScrollReveal();
  const [howItWorksRef, howItWorksVisible] = useScrollReveal();
  const [showcaseRef, showcaseVisible] = useScrollReveal();
  const [pricingRef, pricingVisible] = useScrollReveal();
  const [testimonialsRef, testimonialsVisible] = useScrollReveal();
  const [faqRef, faqVisible] = useScrollReveal();

  const features = [
    {
      icon: Bell,
      title: 'SMS & Email Notifications',
      description: 'Receive updates throughout the order process, from order confirmation to pickup readiness.'
    },
    {
      icon: Package,
      title: 'Real-Time Order Tracking',
      description: 'Check your laundry order status through the web portal and stay informed at every stage.'
    },
    {
      icon: DollarSign,
      title: 'Flexible Payment Options',
      description: 'Choose from the payment methods supported by the laundry service for a convenient checkout.'
    },
    {
      icon: Clock,
      title: 'Digital Weighing & Receipts',
      description: 'Get clear order details with recorded weight, selected service, and total cost.'
    },
    {
      icon: Shield,
      title: 'Walk-in or Registered',
      description: 'Visit the shop as a walk-in customer or create an account to access online order tracking.'
    },
    {
      icon: Award,
      title: 'Promos & Discounts',
      description: 'Keep track of available promotions and applicable discounts when placing your order.'
    }
  ];

  const howItWorksSteps = [
    {
      number: '01',
      title: 'Book or Drop Off',
      description: 'Book a drop-off time online or bring your laundry directly to the shop. Walk-ins are welcome.'
    },
    {
      number: '02',
      title: 'Weigh & Confirm',
      description: 'Your laundry is weighed, your service is confirmed, and your order details are recorded.'
    },
    {
      number: '03',
      title: 'Wash, Dry & Finish',
      description: 'Your laundry is processed according to your selected service, whether folding or pressing.'
    },
    {
      number: '04',
      title: 'Pick Up Your Laundry',
      description: 'Check your order status and collect your clean laundry when it is ready for pickup.'
    }
  ];

  const pricingPlans = [
    {
      name: 'Wash, Dry & Fold',
      price: 30,
      unit: '/kg',
      description: 'Everyday clothes washed, dried, and neatly folded.',
      features: [
        'Professional washing & drying',
        'Neatly folded and packaged',
        'Estimated 24-hour turnaround',
        'Order status notifications',
        'Digital weighing & receipt'
      ],
      highlighted: false,
      icon: Shirt
    },
    {
      name: 'Wash, Dry & Press',
      price: 50,
      unit: '/kg',
      description: 'Clothes washed, dried, and pressed for a ready-to-wear finish.',
      features: [
        'Everything in Wash & Fold',
        'Professional pressing service',
        'Ready-to-wear finish',
        'Estimated 24–48 hours',
        'Ideal for work clothes'
      ],
      highlighted: true,
      badge: 'Most Popular',
      icon: Sparkles
    },
    {
      name: 'Heavy Laundry',
      price: 40,
      unit: '/kg',
      description: 'For bedsheets, towels, tablecloths, and other heavy items.',
      features: [
        'Heavy-duty washing',
        'Large-capacity machines',
        'Estimated 24–48 hours',
        'Ideal for household linens',
        'Ask about bulk orders'
      ],
      highlighted: false,
      icon: Wind
    },
    {
      name: 'Comforter & Curtains',
      price: 70,
      unit: '/kg',
      description: 'Special care for bulky bedding and curtains.',
      features: [
        'Specialized cleaning process',
        'Extra-large capacity machines',
        'Gentle fabric treatment',
        'Turnaround depends on item',
        'Careful handling'
      ],
      highlighted: false,
      icon: BedDouble
    }
  ];

  const testimonials = [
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

  const faqs = [
    {
      question: 'What are your operating hours?',
      answer: '[ADD YOUR ACTUAL BUSINESS HOURS HERE] Update this answer with your confirmed opening and closing times.'
    },
    {
      question: 'How do you charge for laundry services?',
      answer: 'Services are priced per kilogram. Laundry is weighed and the total is calculated based on the selected service. Wash, Dry & Fold: ₱30/kg; Wash, Dry & Press: ₱50/kg; Heavy Laundry: ₱40/kg; Comforter & Curtains: ₱70/kg.'
    },
    {
      question: 'How long does laundry processing take?',
      answer: 'Estimated processing times depend on the selected service and order volume. Wash, Dry & Fold is estimated at 24 hours. Wash, Dry & Press and Heavy Laundry are estimated at 24–48 hours. Special items may require additional time.'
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
              <svg viewBox="0 0 40 40" fill="none">
                <rect x="5" y="5" width="30" height="30" rx="9" />
                <circle cx="20" cy="21" r="8" />
                <path d="M14.5 21c1.7-2 3.3 2 5.5 0s3.8-2 5.5 0" />
                <circle cx="13" cy="11.5" r="1" className="navbar-brand-dot" />
                <circle cx="17" cy="11.5" r="1" className="navbar-brand-dot" />
              </svg>
            </span>
            <span className="navbar-brand-copy">
              <strong>Laundry<span>Go</span></strong>
              <small>Fresh clothes. Easy tracking.</small>
            </span>
          </Link>

          <ul className={`nav-menu-production ${isMenuOpen ? 'mobile-open' : ''}`} id="mobile-navigation">
            <li><button onClick={() => scrollToSection('features')} className="nav-link-production">Features</button></li>
            <li><button onClick={() => scrollToSection('how-it-works')} className="nav-link-production">How It Works</button></li>
            <li><button onClick={() => scrollToSection('pricing')} className="nav-link-production">Pricing</button></li>
            <li><button onClick={() => scrollToSection('testimonials')} className="nav-link-production">Testimonials</button></li>
            <li><button onClick={() => scrollToSection('faq')} className="nav-link-production">FAQ</button></li>
          </ul>

          <Link to="/login" className="cta-nav-button">
            Get Started <ArrowRight size={16} />
          </Link>

          <button
            className="mobile-menu-toggle"
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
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
              <span className="hero-eyebrow-icon"><Sparkle size={15} /></span>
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

            <div className="hero-actions slide-up-stagger delay-3">
              <Link to="/login" className="hero-cta-btn">
                Get Started <ArrowRight size={18} />
              </Link>
              <button
                type="button"
                className="hero-cta-secondary"
                onClick={() => scrollToSection('how-it-works')}
              >
                <Play size={16} fill="currentColor" />
                See How It Works
              </button>
            </div>

            <div className="hero-trust-line">
              <span><Check size={15} /> Clear service pricing</span>
              <span><Check size={15} /> Convenient order updates</span>
              <span><Check size={15} /> Walk-ins welcome</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom-fade" aria-hidden="true" />
      </section>

      {/* ANIMATED SOCIAL PROOF STATISTICS */}
      <section className="social-proof-strip" aria-label="LaundryGO statistics">
        <div className="proof-container">

          <div className="proof-stat">
            <span className="proof-icon-wrap">
              <TrendingUp size={23} className="proof-icon" />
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
              <Users size={23} className="proof-icon" />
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
              <Star size={23} className="proof-icon" fill="currentColor" />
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

      {/* FEATURES */}
      <section id="features" className="features-section" ref={featuresRef}>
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
              const FeatureIcon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className={`feature-card ${featuresVisible ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  <div className="feature-icon-wrapper">
                    <FeatureIcon size={27} strokeWidth={1.7} />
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
      <section id="how-it-works" className="how-it-works-section" ref={howItWorksRef}>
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
                <div className="step-number-badge">{step.number}</div>
                <div className="step-content">
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-description">{step.description}</p>
                </div>
                {index < howItWorksSteps.length - 1 && (
                  <div className="timeline-connector" aria-hidden="true">
                    <ArrowRight size={17} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SYSTEM SHOWCASE */}
      <section className="showcase-section" ref={showcaseRef}>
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
                src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85"
                alt="Example dashboard interface"
                className="device-screen"
                loading="lazy"
              />
            </div>

            <div className="device-frame mobile-frame">
              <div className="mobile-device-notch" />
              <img
                src="https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400&q=85"
                alt="Example mobile interface"
                className="device-screen"
                loading="lazy"
              />
            </div>

            <div className="showcase-floating-card showcase-floating-top">
              <span className="showcase-floating-icon"><Package size={18} /></span>
              <span>
                <strong>Order tracking</strong>
                <small>Stay updated on your laundry</small>
              </span>
            </div>

            <div className="showcase-floating-card showcase-floating-bottom">
              <span className="showcase-floating-icon"><Bell size={18} /></span>
              <span>
                <strong>Helpful notifications</strong>
                <small>Know when your order is ready</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="pricing-section" ref={pricingRef}>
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
            {pricingPlans.map((plan, index) => {
              const PlanIcon = plan.icon;
              return (
                <article
                  key={plan.name}
                  className={`pricing-card ${plan.highlighted ? 'highlighted' : ''} ${pricingVisible ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.08}s` }}
                >
                  {plan.badge && <div className="pricing-badge">{plan.badge}</div>}
                  <div className="pricing-icon">
                    <PlanIcon size={27} strokeWidth={1.7} />
                  </div>
                  <h3 className="pricing-name">{plan.name}</h3>
                  <div className="pricing-price">
                    <span className="price-currency">₱</span>
                    <span className="price-amount">{plan.price}</span>
                    <span className="price-unit">{plan.unit}</span>
                  </div>
                  <p className="pricing-description">{plan.description}</p>
                  <div className="pricing-divider" />
                  <ul className="pricing-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <span className="pricing-check"><Check size={13} strokeWidth={2.5} /></span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/login"
                    className={`pricing-cta ${plan.highlighted ? 'primary' : 'secondary'}`}
                  >
                    Choose Service <ArrowRight size={16} />
                  </Link>
                </article>
              );
            })}
          </div>

          <p className="pricing-note">
            <Shield size={15} />
            Final order cost is based on the recorded laundry weight and selected service.
          </p>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="testimonials-section" ref={testimonialsRef}>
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
              <ChevronLeft size={23} />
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
              <ChevronRight size={23} />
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
      <section id="faq" className="faq-section" ref={faqRef}>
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

      {/* FINAL CTA */}
      <section className="final-cta-section">
        <div className="final-cta-content">
          <span className="final-cta-kicker">
            <Sparkles size={15} /> A FRESHER WAY TO DO LAUNDRY
          </span>
          <h2>Make laundry day a little easier.</h2>
          <p>
            Get started with LaundryGO and enjoy a simpler way
            to manage your laundry orders.
          </p>
          <Link to="/login" className="final-cta-button">
            Get Started <ArrowRight size={18} />
          </Link>
        </div>
        <div className="final-cta-decoration final-cta-decoration-one" />
        <div className="final-cta-decoration final-cta-decoration-two" />
      </section>

      {/* FOOTER */}
      <footer className="footer-production">
        <div className="footer-container">
          <div className="footer-grid">
            <div className="footer-column brand-column">
              <div className="footer-logo">
                <span className="navbar-brand-mark" aria-hidden="true">
                  <svg viewBox="0 0 40 40" fill="none">
                    <rect x="5" y="5" width="30" height="30" rx="9" />
                    <circle cx="20" cy="21" r="8" />
                    <path d="M14.5 21c1.7-2 3.3 2 5.5 0s3.8-2 5.5 0" />
                    <circle cx="13" cy="11.5" r="1" className="navbar-brand-dot" />
                    <circle cx="17" cy="11.5" r="1" className="navbar-brand-dot" />
                  </svg>
                </span>
                <span className="logo-text-production">LaundryGO</span>
              </div>
              <p className="footer-description">Easy drop-off laundry care, made simple.</p>
              <div className="footer-brand-tagline">Fresh clothes. Easy tracking.</div>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Quick Links</h4>
              <ul className="footer-links">
                <li><button onClick={() => scrollToSection('features')}>Features</button></li>
                <li><button onClick={() => scrollToSection('how-it-works')}>How It Works</button></li>
                <li><button onClick={() => scrollToSection('pricing')}>Pricing</button></li>
                <li><button onClick={() => scrollToSection('faq')}>FAQs</button></li>
                <li><Link to="/login">Sign In</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Our Services</h4>
              <ul className="footer-links">
                <li><Link to="/login">Wash & Fold</Link></li>
                <li><Link to="/login">Wash & Press</Link></li>
                <li><Link to="/login">Heavy Laundry</Link></li>
                <li><Link to="/login">Comforter Care</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4 className="footer-heading">Contact Us</h4>
              <ul className="footer-contact">
                <li><MapPin size={16} /><span>[Add actual shop address]</span></li>
                <li><Phone size={16} /><span>[Add actual contact number]</span></li>
                <li><Mail size={16} /><span>[Add actual business email]</span></li>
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
