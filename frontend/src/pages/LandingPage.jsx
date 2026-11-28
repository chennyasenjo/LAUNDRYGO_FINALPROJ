import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { 
  Clock, Shield, Award, DollarSign, Bell, ChevronRight, 
  ChevronDown, Menu, X, MapPin, Phone, Mail, Sparkles, Zap, 
  Package, TrendingUp, Users, Star, ChevronLeft, Check, Shirt, Wind, BedDouble
} from 'lucide-react';
import './LandingPage.css';

// ============================================
// UTILITY COMPONENTS
// ============================================

// Animated Counter with IntersectionObserver
function AnimatedCounter({ target, duration = 1800, suffix = '', prefix = '', decimals = 0 }) {
  const [prefersReducedMotion] = useState(
    () => typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [count, setCount] = useState(prefersReducedMotion ? target : 0);
  const [isVisible, setIsVisible] = useState(prefersReducedMotion);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!isVisible || prefersReducedMotion) return;

    let startTime = 0;
    let animationFrame;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const nextCount = easeOutCubic * target;
      setCount(decimals ? Number(nextCount.toFixed(decimals)) : Math.floor(nextCount));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isVisible, prefersReducedMotion, target, duration, decimals]);

  return (
    <span
      ref={ref}
      className={`counter-number ${decimals ? 'counter-number-decimal' : ''}`}
      aria-live="off"
    >
      {prefix}{decimals ? count.toFixed(decimals) : count.toLocaleString('en-US')}{suffix}
    </span>
  );
}

// Scroll Reveal Hook
function useScrollReveal(options = {}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { 
        threshold: options.threshold || 0.15, 
        rootMargin: options.rootMargin || '0px 0px -50px 0px' 
      }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, [options.threshold, options.rootMargin]);

  return [ref, isVisible];
}

// FAQ Accordion Item
function FAQItem({ question, answer, isOpen, onToggle }) {
  return (
    <div className={`faq-accordion-item ${isOpen ? 'open' : ''}`}>
      <button 
        className="faq-question-button" 
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span>{question}</span>
        <ChevronDown 
          className={`faq-chevron ${isOpen ? 'rotated' : ''}`} 
          size={20} 
          strokeWidth={2} 
          aria-hidden="true"
        />
      </button>
      <div className={`faq-answer ${isOpen ? 'expanded' : ''}`}>
        <div className="faq-answer-content">{answer}</div>
      </div>
    </div>
  );
}

// Testimonial Card
function TestimonialCard({ name, role, photo, rating, text }) {
  return (
    <div className="testimonial-card">
      <div className="testimonial-stars">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            size={16} 
            fill={i < rating ? '#F59E0B' : 'none'}
            stroke={i < rating ? '#F59E0B' : '#CBD5E1'}
            strokeWidth={1.5}
          />
        ))}
      </div>
      <p className="testimonial-text">"{text}"</p>
      <div className="testimonial-author">
        <img src={photo} alt={name} className="testimonial-photo" loading="lazy" />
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

  // Scroll detection for navbar
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-rotate testimonials
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Scroll to section smooth
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 76; // navbar height
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
    setIsMenuOpen(false);
  };

  // Scroll reveal hooks
  const [featuresRef, featuresVisible] = useScrollReveal();
  const [howItWorksRef, howItWorksVisible] = useScrollReveal();
  const [showcaseRef, showcaseVisible] = useScrollReveal();
  const [pricingRef, pricingVisible] = useScrollReveal();
  const [testimonialsRef, testimonialsVisible] = useScrollReveal();
  const [faqRef, faqVisible] = useScrollReveal();

  // Data - REAL SYSTEM FEATURES
  const features = [
    {
      icon: Bell,
      title: 'SMS & Email Notifications',
      description: 'Automatic notifications via SMS and email at every order stage - accepted, washing, ready for pickup.'
    },
    {
      icon: Package,
      title: 'Real-Time Order Tracking',
      description: 'Track your order status live through our web portal. See exactly what stage your laundry is in.'
    },
    {
      icon: DollarSign,
      title: 'Flexible Payment Options',
      description: 'Pay with Cash, GCash, PayMaya, or Credit/Debit Cards (Visa, Mastercard). Choose what works for you.'
    },
    {
      icon: Clock,
      title: 'Digital Weighing & Receipts',
      description: 'Accurate digital weighing at drop-off with instant receipt showing exact weight, service, and total cost.'
    },
    {
      icon: Shield,
      title: 'Walk-in or Registered',
      description: 'Register for an account to track orders online, or simply walk in - we serve everyone!'
    },
    {
      icon: Award,
      title: 'Promo & Discount System',
      description: 'Take advantage of ongoing promotions and discounts automatically applied to your orders.'
    }
  ];

  // REAL ORDER FLOW FROM SYSTEM
  const howItWorksSteps = [
    {
      number: '01',
      title: 'Book or Drop Off Your Laundry',
      description: 'Book a drop-off time online or bring your laundry to our shop. Walk-ins are welcome.'
    },
    {
      number: '02',
      title: 'Weighing & Order Confirmation',
      description: 'Our staff records the final weight, confirms your service and total, then provides a receipt and order code.'
    },
    {
      number: '03',
      title: 'Washing, Drying & Finishing',
      description: 'We wash and dry your laundry, then fold or press it according to your selected service. We’ll notify you when it’s ready.'
    },
    {
      number: '04',
      title: 'Pickup When Ready',
      description: 'Show your order code or QR at the counter. Staff verifies payment before releasing your fresh, clean laundry.'
    }
  ];

  // REAL SERVICES FROM SYSTEM (Services.jsx)
  const pricingPlans = [
    {
      name: 'Wash, Dry & Fold',
      price: 30,
      unit: '/kg',
      description: 'Everyday clothes washed, dried, and neatly folded',
      features: [
        'Professional washing & drying',
        'Neatly folded and packaged',
        'Estimated 24 hours turnaround',
        'SMS & email notifications',
        'Digital weighing & receipt'
      ],
      highlighted: false,
      icon: Shirt
    },
    {
      name: 'Wash, Dry & Press',
      price: 50,
      unit: '/kg',
      description: 'Clothes washed, dried, and pressed for ready-to-wear',
      features: [
        'Everything in Wash & Fold',
        'Professional pressing service',
        'Ready-to-wear finish',
        'Estimated 24-48 hours',
        'Perfect for work clothes'
      ],
      highlighted: true,
      badge: 'Most Popular',
      icon: Sparkles
    },
    {
      name: 'Heavy Laundry',
      price: 40,
      unit: '/kg',
      description: 'Bedsheets, towels, tablecloths and heavy items',
      features: [
        'Heavy-duty washing',
        'Large capacity machines',
        'Estimated 24-48 hours',
        'Perfect for household linens',
        'Bulk order discounts available'
      ],
      highlighted: false,
      icon: Wind
    },
    {
      name: 'Comforter & Curtains',
      price: 70,
      unit: '/kg',
      description: 'Special care for bulky bedding and curtains',
      features: [
        'Specialized cleaning process',
        'Extra-large capacity machines',
        'Gentle fabric treatment',
        'Extended turnaround time',
        'Professional handling'
      ],
      highlighted: false,
      icon: BedDouble
    }
  ];

  const testimonials = [
    {
      name: 'Maria Santos',
      role: 'Customer',
      photo: 'https://i.pravatar.cc/150?img=5',
      rating: 5,
      text: 'Replace with real customer testimonial. The SMS notifications are very helpful and tracking makes it easy to know when to pick up.'
    },
    {
      name: 'Juan Dela Cruz',
      role: 'Regular Customer',
      photo: 'https://i.pravatar.cc/150?img=12',
      rating: 5,
      text: 'Replace with real customer testimonial. The digital weighing system is transparent and I always get accurate pricing.'
    },
    {
      name: 'Ana Reyes',
      role: 'Walk-in Customer',
      photo: 'https://i.pravatar.cc/150?img=9',
      rating: 5,
      text: 'Replace with real customer testimonial. Great service, affordable rates, and very convenient location.'
    }
  ];

  const faqs = [
    {
      question: 'What are your operating hours?',
      answer: '[PLACEHOLDER - ADD YOUR REAL HOURS] Example: Monday to Saturday 7:00 AM - 8:00 PM, Sunday 9:00 AM - 6:00 PM. Update with your actual schedule.'
    },
    {
      question: 'How do you charge for laundry services?',
      answer: 'We charge per kilogram for all services. Items are weighed at drop-off using our digital scale, and you receive an instant receipt with the exact weight, service selection, and total cost. Wash/Dry/Fold: ₱30/kg, Wash/Dry/Press: ₱50/kg, Heavy Laundry: ₱40/kg, Comforter/Curtains: ₱70/kg.'
    },
    {
      question: 'How long does it take to process my laundry?',
      answer: 'Wash/Dry/Fold takes approximately 24 hours. Wash/Dry/Press and Heavy Laundry take 24-48 hours. Comforter/Curtains may take longer depending on size. You will receive SMS and email notifications when your order is ready for pickup.'
    },
    {
      question: 'What payment methods do you accept?',
      answer: 'We accept Cash, GCash, PayMaya, and Credit/Debit Cards (Visa, Mastercard). Payment is made at drop-off or pickup. Choose the method that works best for you.'
    },
    {
      question: 'Do I need to create an account?',
      answer: 'No, walk-ins are welcome! However, creating an account allows you to track your orders online in real-time, view order history, and receive notifications via email and SMS.'
    },
    {
      question: 'How do I track my order?',
      answer: 'After drop-off, you will receive an order code on your receipt. Registered customers can track orders in real-time through our web portal. All customers receive SMS and email notifications at each stage: Accepted, Washing, Drying, Folding/Pressing, and Ready for Pickup.'
    },
    {
      question: 'Can I use promo codes or discounts?',
      answer: 'Yes! We offer ongoing promotions and discounts. Available promos are automatically applied to your order at checkout. Ask our staff about current promotions when you drop off your laundry.'
    },
    {
      question: 'Where is your shop located?',
      answer: '[PLACEHOLDER - ADD YOUR REAL ADDRESS] Include full street address, landmarks, and directions for easy navigation.'
    }
  ];

  return (
    <div className="landing-production">
      {/* Floating Bubbles Background */}
      <div className="bubbles-container" aria-hidden="true">
        <div className="bubble bubble-1"></div>
        <div className="bubble bubble-2"></div>
        <div className="bubble bubble-3"></div>
        <div className="bubble bubble-4"></div>
        <div className="bubble bubble-5"></div>
      </div>

      {/* ============================================
          1. STICKY NAVBAR
          ============================================ */}
      <nav 
        className={`navbar-production ${scrolled ? 'scrolled' : ''}`}
        role="navigation"
        aria-label="Main navigation"
      >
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

          {/* Desktop Navigation */}
          <ul className={`nav-menu-production ${isMenuOpen ? 'mobile-open' : ''}`}>
            <li><button onClick={() => scrollToSection('features')} className="nav-link-production">Features</button></li>
            <li><button onClick={() => scrollToSection('how-it-works')} className="nav-link-production">How It Works</button></li>
            <li><button onClick={() => scrollToSection('pricing')} className="nav-link-production">Pricing</button></li>
            <li><button onClick={() => scrollToSection('testimonials')} className="nav-link-production">Testimonials</button></li>
            <li><button onClick={() => scrollToSection('faq')} className="nav-link-production">FAQ</button></li>
          </ul>

          <Link to="/login" className="cta-nav-button">
            Get Started
          </Link>

          {/* Mobile Menu Toggle */}
          <button 
            className="mobile-menu-toggle"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* ============================================
          2. HERO SECTION - MODERN LAUNDROMAT
          ============================================ */}
      <section className="hero-laundromat">
        <video
          className="hero-bg-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label="LaundryGo background video"
        >
          <source src="/videos/Laundrygo-Hero.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        
        <div className="hero-centered-content">
          <h1 className="hero-main-heading">
            Timeless care for<br />every thread!
          </h1>
          <p className="hero-sub-text">
            Professional wash, dry & fold service with real-time tracking.<br />
            Drop off at our counter, get notified when ready.
          </p>
          <div className="hero-actions">
            <Link to="/login" className="hero-cta-btn">
              GET STARTED
            </Link>
            <button
              type="button"
              className="hero-cta-secondary"
              onClick={() => scrollToSection('how-it-works')}
            >
              See How It Works
            </button>
          </div>
        </div>

      </section>

      {/* ============================================
          3. SOCIAL PROOF STRIP
          ============================================ */}
      <section className="social-proof-strip" aria-label="LaundryGO statistics">
        <div className="proof-container">
          <div className="proof-stat">
            <span className="proof-icon-wrap" aria-hidden="true">
              <TrendingUp size={21} strokeWidth={1.8} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={5000} suffix="+" />
              </div>
              <div className="proof-label">Orders Completed</div>
            </div>
          </div>

          <div className="proof-divider" aria-hidden="true"></div>

          <div className="proof-stat">
            <span className="proof-icon-wrap" aria-hidden="true">
              <Users size={21} strokeWidth={1.8} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={1200} suffix="+" />
              </div>
              <div className="proof-label">Happy Customers</div>
            </div>
          </div>

          <div className="proof-divider" aria-hidden="true"></div>

          <div className="proof-stat">
            <span className="proof-icon-wrap" aria-hidden="true">
              <Award size={21} strokeWidth={1.8} className="proof-icon" />
            </span>
            <div className="proof-content">
              <div className="proof-number">
                <AnimatedCounter target={4.9} decimals={1} />
                <span className="proof-rating-star" aria-hidden="true">★</span>
              </div>
              <div className="proof-label">Average Rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          4. FEATURES SECTION
          ============================================ */}
      <section id="features" className="features-section" ref={featuresRef}>
        <div className="section-container">
          <div className={`section-header ${featuresVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Why Choose LaundryGO</span>
            <h2 className="section-heading">Everything You Need for Hassle-Free Laundry</h2>
            <p className="section-subheading">
              Professional care, transparent pricing, and modern technology for a seamless experience
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <div 
                key={index}
                className={`feature-card ${featuresVisible ? 'visible' : ''}`}
                style={{ transitionDelay: `${index * 0.1}s` }}
              >
                <div className="feature-icon-wrapper">
                  <feature.icon size={28} strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          5. HOW IT WORKS TIMELINE
          ============================================ */}
      <section id="how-it-works" className="how-it-works-section" ref={howItWorksRef}>
        <div className="section-container">
          <div className={`section-header ${howItWorksVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Simple Process</span>
            <h2 className="section-heading">How LaundryGO Works</h2>
            <p className="section-subheading">
              From booking or drop-off to pickup in 4 easy steps
            </p>
          </div>

          <div className="timeline-steps">
            {howItWorksSteps.map((step, index) => (
              <div 
                key={index}
                className={`timeline-step ${howItWorksVisible ? 'visible' : ''}`}
                style={{ transitionDelay: `${index * 0.15}s` }}
              >
                <div className="step-number-badge">{step.number}</div>
                <div className="step-content">
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-description">{step.description}</p>
                </div>
                {index < howItWorksSteps.length - 1 && (
                  <div className="timeline-connector"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          6. SYSTEM SHOWCASE
          ============================================ */}
      <section className="showcase-section" ref={showcaseRef}>
        <div className="section-container">
          <div className={`section-header ${showcaseVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Our Technology</span>
            <h2 className="section-heading">Track Every Step of Your Laundry Journey</h2>
            <p className="section-subheading">
              Real-time updates on web and mobile so you always know the status
            </p>
          </div>

          <div className={`showcase-visual ${showcaseVisible ? 'visible' : ''}`}>
            {/* Dashboard Mockup - Replace with real screenshot */}
            <div className="device-frame desktop-frame">
              <img 
                src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85" 
                alt="LaundryGO dashboard showing order tracking and analytics"
                className="device-screen"
                loading="lazy"
              />
            </div>

            {/* Mobile Mockup - Replace with real app screenshot */}
            <div className="device-frame mobile-frame">
              <img 
                src="https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400&q=85" 
                alt="LaundryGO mobile app showing live order status"
                className="device-screen"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          7. PRICING SECTION - REAL SERVICES
          ============================================ */}
      <section id="pricing" className="pricing-section" ref={pricingRef}>
        <div className="section-container">
          <div className={`section-header ${pricingVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Our Services</span>
            <h2 className="section-heading">Transparent Per-Kilo Pricing</h2>
            <p className="section-subheading">
              Professional laundry services with clear, upfront rates
            </p>
          </div>

          <div className="pricing-grid">
            {pricingPlans.map((plan, index) => {
              const IconComponent = plan.icon;
              return (
                <div 
                  key={index}
                  className={`pricing-card ${plan.highlighted ? 'highlighted' : ''} ${pricingVisible ? 'visible' : ''}`}
                  style={{ transitionDelay: `${index * 0.1}s` }}
                >
                  {plan.badge && (
                    <div className="pricing-badge">{plan.badge}</div>
                  )}
                  <div className="pricing-icon">
                    <IconComponent size={32} strokeWidth={1.5} />
                  </div>
                  <h3 className="pricing-name">{plan.name}</h3>
                  <div className="pricing-price">
                    <span className="price-currency">₱</span>
                    <span className="price-amount">{plan.price}</span>
                    <span className="price-unit">{plan.unit}</span>
                  </div>
                  <p className="pricing-description">{plan.description}</p>
                  
                  <ul className="pricing-features">
                    {plan.features.map((feature, i) => (
                      <li key={i}>
                        <Check size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link 
                    to="/login" 
                    className={`pricing-cta ${plan.highlighted ? 'primary' : 'secondary'}`}
                  >
                    Book Now
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================
          8. TESTIMONIALS CAROUSEL
          ============================================ */}
      <section id="testimonials" className="testimonials-section" ref={testimonialsRef}>
        <div className="section-container">
          <div className={`section-header ${testimonialsVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Customer Stories</span>
            <h2 className="section-heading">What Our Customers Say</h2>
            <p className="section-subheading">
              Real feedback from real customers across Metro Manila
            </p>
          </div>

          <div className={`testimonials-carousel ${testimonialsVisible ? 'visible' : ''}`}>
            <button 
              className="carousel-nav prev"
              onClick={() => setCurrentTestimonial((prev) => 
                prev === 0 ? testimonials.length - 1 : prev - 1
              )}
              aria-label="Previous testimonial"
            >
              <ChevronLeft size={24} strokeWidth={2} />
            </button>

            <div className="testimonials-track">
              {testimonials.map((testimonial, index) => (
                <div 
                  key={index}
                  className={`testimonial-slide ${index === currentTestimonial ? 'active' : ''}`}
                >
                  <TestimonialCard {...testimonial} />
                </div>
              ))}
            </div>

            <button 
              className="carousel-nav next"
              onClick={() => setCurrentTestimonial((prev) => 
                (prev + 1) % testimonials.length
              )}
              aria-label="Next testimonial"
            >
              <ChevronRight size={24} strokeWidth={2} />
            </button>

            <div className="carousel-dots">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  className={`dot ${index === currentTestimonial ? 'active' : ''}`}
                  onClick={() => setCurrentTestimonial(index)}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================
          9. FAQ ACCORDION
          ============================================ */}
      <section id="faq" className="faq-section" ref={faqRef}>
        <div className="section-container">
          <div className={`section-header ${faqVisible ? 'visible' : ''}`}>
            <span className="section-eyebrow">Got Questions?</span>
            <h2 className="section-heading">Frequently Asked Questions</h2>
            <p className="section-subheading">
              Everything you need to know about our service
            </p>
          </div>

          <div className={`faq-accordion ${faqVisible ? 'visible' : ''}`}>
            {faqs.map((faq, index) => (
              <FAQItem
                key={index}
                question={faq.question}
                answer={faq.answer}
                isOpen={openFAQ === index}
                onToggle={() => setOpenFAQ(openFAQ === index ? null : index)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================
          10. FOOTER - COMPACT DEEP TEAL
          ============================================ */}
      <footer className="footer-production">
        <div className="footer-container">
          <div className="footer-grid">
            {/* Brand Column */}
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
              <p className="footer-description">
                Easy drop-off laundry care, made simple.
              </p>
            </div>

            {/* Quick Links */}
            <div className="footer-column">
              <h4 className="footer-heading">Quick Links</h4>
              <ul className="footer-links">
                <li><button onClick={() => scrollToSection('features')}>Features</button></li>
                <li><button onClick={() => scrollToSection('how-it-works')}>How It Works</button></li>
                <li><button onClick={() => scrollToSection('pricing')}>Pricing</button></li>
                <li><Link to="/login">Sign In</Link></li>
              </ul>
            </div>

            {/* Services */}
            <div className="footer-column">
              <h4 className="footer-heading">Services</h4>
              <ul className="footer-links">
                <li><Link to="/login">Wash & Fold</Link></li>
                <li><Link to="/login">Wash & Press</Link></li>
                <li><Link to="/login">Heavy Laundry</Link></li>
                <li><Link to="/login">Comforter Care</Link></li>
              </ul>
            </div>

            {/* Sample contact details; replace with the shop's real contact info. */}
            <div className="footer-column">
              <h4 className="footer-heading">Contact Us</h4>
              <ul className="footer-contact">
                <li>
                  <MapPin size={16} strokeWidth={1.5} />
                  <span>Sample: Argao, Cebu</span>
                </li>
                <li>
                  <Phone size={16} strokeWidth={1.5} />
                  <span>Sample: +63 900 000 0000</span>
                </li>
                <li>
                  <Mail size={16} strokeWidth={1.5} />
                  <span>Sample: support@laundrygo.example</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Footer Bottom */}
          <div className="footer-bottom">
            <p className="footer-copyright">© 2026 LaundryGO. All rights reserved.</p>
            <div className="footer-social-legal">
              {/* Social Icons - PLACEHOLDERS */}
              <div className="social-icons-compact">
                <a href="#" aria-label="Facebook" className="social-link-compact" title="[ADD REAL FACEBOOK LINK]">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M9.198 21.5h4v-8.01h3.604l.396-3.98h-4V7.5a1 1 0 0 1 1-1h3v-4h-3a5 5 0 0 0-5 5v2.01h-2l-.396 3.98h2.396v8.01Z"/>
                  </svg>
                </a>
                <a href="#" aria-label="Instagram" className="social-link-compact" title="[ADD REAL INSTAGRAM LINK]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                <a href="#" aria-label="Twitter" className="social-link-compact" title="[ADD REAL TWITTER LINK]">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5 0-.28-.03-.56-.08-.83A7.72 7.72 0 0 0 23 3Z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
