import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Shield, Award, MapPin, Phone, Mail, Calendar, Package } from 'lucide-react';
import { Logo, Button, Card, StatusTag } from '../components/shared';
import { colors, typography, spacing } from '../theme/tokens';

/**
 * LandingPage
 * 
 * Clean flat hero with value proposition on left, pickup scheduler card on right.
 * Transparent per-kg pricing cards below.
 * No large banner image or gradient.
 * Professional, enterprise-grade, calm aesthetic.
 */

const SERVICES = [
  {
    id: 'wash-fold',
    name: 'Wash & Fold',
    price: 35,
    turnaround: '24 hours',
    icon: Package,
    description: 'Fresh, clean laundry folded and ready',
  },
  {
    id: 'wash-press',
    name: 'Wash & Press',
    price: 45,
    turnaround: '24-48 hours',
    icon: Package,
    description: 'Professional ironing for a polished look',
  },
  {
    id: 'heavy',
    name: 'Heavy Items',
    price: 40,
    turnaround: '48 hours',
    icon: Package,
    description: 'Bedsheets, curtains, comforters',
  },
];

const FEATURES = [
  {
    icon: Clock,
    title: 'Fast Turnaround',
    description: 'Most orders ready in 24-48 hours',
  },
  {
    icon: Shield,
    title: 'Quality Assured',
    description: 'Professional care for your garments',
  },
  {
    icon: Award,
    title: 'Trusted Service',
    description: 'Serving the community since 2024',
  },
];

export default function LandingPage() {
  const [selectedService, setSelectedService] = useState('wash-fold');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [address, setAddress] = useState('');
  
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  
  return (
    <div style={{ backgroundColor: colors.cardBg }}>
      {/* Top Navigation */}
      <nav 
        className="border-b"
        style={{
          height: '48px',
          borderColor: colors.border,
          backgroundColor: colors.cardBg,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
          <Logo variant="teal" to="/" />
          
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link to="/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <Link to="/book">
                  <Button variant="primary">Book Now</Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Login</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary">Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
      
      {/* Hero Section */}
      <section 
        className="border-b"
        style={{ 
          borderColor: colors.border,
          backgroundColor: colors.pageBg,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Left: Value Proposition */}
            <div className="flex flex-col justify-center">
              <h1 
                style={{
                  fontSize: '32px',
                  fontWeight: typography.weight.semibold,
                  letterSpacing: typography.letterSpacing.tight,
                  color: colors.text,
                  marginBottom: '16px',
                }}
              >
                Professional Laundry Service
              </h1>
              
              <p 
                style={{
                  fontSize: '16px',
                  color: colors.textMuted,
                  marginBottom: '24px',
                  lineHeight: 1.6,
                }}
              >
                Quality laundry care with transparent pricing. Book pickup online,
                track your order, and get fresh laundry delivered to your door.
              </p>
              
              <div className="flex flex-wrap gap-4 mb-8">
                {FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="flex items-start gap-2">
                      <Icon 
                        size={16} 
                        strokeWidth={1.5}
                        style={{ color: colors.primary, marginTop: '2px' }}
                        aria-hidden="true"
                      />
                      <div>
                        <div 
                          style={{
                            fontSize: typography.size.base,
                            fontWeight: typography.weight.medium,
                            color: colors.text,
                          }}
                        >
                          {feature.title}
                        </div>
                        <div 
                          style={{
                            fontSize: typography.size.label,
                            color: colors.textMuted,
                          }}
                        >
                          {feature.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="flex gap-2">
                <Link to={user ? "/book" : "/register"}>
                  <Button variant="primary" size="lg">
                    Book Pickup
                  </Button>
                </Link>
                <Link to="/about">
                  <Button variant="secondary" size="lg">
                    Learn More
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Right: Pickup Scheduler Card */}
            <div>
              <Card title="Schedule Pickup">
                <div className="space-y-4">
                  {/* Address */}
                  <div>
                    <label 
                      htmlFor="address"
                      style={{
                        display: 'block',
                        fontSize: typography.size.label,
                        fontWeight: typography.weight.medium,
                        color: colors.textMuted,
                        marginBottom: '4px',
                      }}
                    >
                      Pickup Address
                    </label>
                    <input
                      id="address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter your address"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: typography.size.base,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 0,
                      }}
                    />
                  </div>
                  
                  {/* Service Type */}
                  <div>
                    <label 
                      style={{
                        display: 'block',
                        fontSize: typography.size.label,
                        fontWeight: typography.weight.medium,
                        color: colors.textMuted,
                        marginBottom: '8px',
                      }}
                    >
                      Service Type
                    </label>
                    <div className="space-y-2">
                      {SERVICES.map((service) => (
                        <button
                          key={service.id}
                          onClick={() => setSelectedService(service.id)}
                          className="w-full text-left p-3 transition-all duration-150"
                          style={{
                            border: `1px solid ${selectedService === service.id ? colors.primary : colors.border}`,
                            backgroundColor: selectedService === service.id ? colors.primaryTint : colors.cardBg,
                            borderRadius: 0,
                          }}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div 
                                style={{
                                  fontSize: typography.size.base,
                                  fontWeight: typography.weight.medium,
                                  color: colors.text,
                                }}
                              >
                                {service.name}
                              </div>
                              <div 
                                style={{
                                  fontSize: typography.size.label,
                                  color: colors.textMuted,
                                }}
                              >
                                {service.description}
                              </div>
                            </div>
                            <div 
                              style={{
                                fontSize: typography.size.base,
                                fontWeight: typography.weight.semibold,
                                color: colors.primary,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              ₱{service.price}/kg
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Date & Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label 
                        htmlFor="pickup-date"
                        style={{
                          display: 'block',
                          fontSize: typography.size.label,
                          fontWeight: typography.weight.medium,
                          color: colors.textMuted,
                          marginBottom: '4px',
                        }}
                      >
                        Pickup Date
                      </label>
                      <input
                        id="pickup-date"
                        type="date"
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          fontSize: typography.size.base,
                          border: `1px solid ${colors.border}`,
                          borderRadius: 0,
                        }}
                      />
                    </div>
                    <div>
                      <label 
                        htmlFor="pickup-time"
                        style={{
                          display: 'block',
                          fontSize: typography.size.label,
                          fontWeight: typography.weight.medium,
                          color: colors.textMuted,
                          marginBottom: '4px',
                        }}
                      >
                        Pickup Time
                      </label>
                      <input
                        id="pickup-time"
                        type="time"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          fontSize: typography.size.base,
                          border: `1px solid ${colors.border}`,
                          borderRadius: 0,
                        }}
                      />
                    </div>
                  </div>
                  
                  <Link to={user ? "/book" : "/register"}>
                    <Button variant="primary" fullWidth>
                      Continue to Booking
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>
      
      {/* Pricing Section */}
      <section style={{ backgroundColor: colors.cardBg }}>
        <div className="max-w-7xl mx-auto px-4 py-16">
          <h2 
            style={{
              fontSize: '24px',
              fontWeight: typography.weight.semibold,
              letterSpacing: typography.letterSpacing.tight,
              color: colors.text,
              marginBottom: '8px',
              textAlign: 'center',
            }}
          >
            Transparent Pricing
          </h2>
          <p 
            style={{
              fontSize: typography.size.base,
              color: colors.textMuted,
              marginBottom: '32px',
              textAlign: 'center',
            }}
          >
            Simple per-kilogram pricing. No hidden fees.
          </p>
          
          <div className="grid md:grid-cols-3 gap-4">
            {SERVICES.map((service) => (
              <Card key={service.id}>
                <div className="text-center">
                  <div 
                    style={{
                      width: '48px',
                      height: '48px',
                      backgroundColor: colors.primaryTint,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                    }}
                  >
                    <service.icon 
                      size={24} 
                      strokeWidth={1.5}
                      style={{ color: colors.primary }}
                      aria-hidden="true"
                    />
                  </div>
                  
                  <div 
                    style={{
                      fontSize: '16px',
                      fontWeight: typography.weight.semibold,
                      color: colors.text,
                      marginBottom: '4px',
                    }}
                  >
                    {service.name}
                  </div>
                  
                  <div 
                    style={{
                      fontSize: '28px',
                      fontWeight: typography.weight.semibold,
                      color: colors.primary,
                      marginBottom: '4px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    ₱{service.price}<span style={{ fontSize: '16px' }}>/kg</span>
                  </div>
                  
                  <div 
                    style={{
                      fontSize: typography.size.label,
                      color: colors.textMuted,
                      marginBottom: '8px',
                    }}
                  >
                    {service.turnaround} turnaround
                  </div>
                  
                  <div 
                    style={{
                      fontSize: typography.size.base,
                      color: colors.text,
                    }}
                  >
                    {service.description}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer 
        className="border-t"
        style={{
          borderColor: colors.border,
          backgroundColor: colors.darkBg,
          color: colors.darkText,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <Logo variant="light" />
              <p 
                style={{
                  fontSize: typography.size.base,
                  marginTop: '12px',
                }}
              >
                Professional laundry service with transparent pricing and quality care.
              </p>
            </div>
            
            <div>
              <h3 
                style={{
                  fontSize: typography.size.heading,
                  fontWeight: typography.weight.semibold,
                  marginBottom: '12px',
                }}
              >
                Contact
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span style={{ fontSize: typography.size.base }}>
                    Danao, Balud, Dalaguete, Cebu
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span style={{ fontSize: typography.size.base }}>
                    (123) 456-7890
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span style={{ fontSize: typography.size.base }}>
                    info@laundrygo.com
                  </span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 
                style={{
                  fontSize: typography.size.heading,
                  fontWeight: typography.weight.semibold,
                  marginBottom: '12px',
                }}
              >
                Hours
              </h3>
              <div 
                style={{
                  fontSize: typography.size.base,
                  lineHeight: 1.8,
                }}
              >
                Mon - Sat: 8:00 AM - 8:00 PM<br />
                Sunday: Closed
              </div>
            </div>
          </div>
          
          <div 
            className="mt-12 pt-8 border-t text-center"
            style={{
              borderColor: 'rgba(255,255,255,0.1)',
              fontSize: typography.size.label,
            }}
          >
            © 2024 LaundryGo. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
