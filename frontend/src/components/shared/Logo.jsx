import { Link } from 'react-router-dom';
import { layout } from '../../theme/tokens';


/**
 * Logo Component
 * 
 * Single unified logo used across ALL portals and pages:
 * - Customer landing, booking, account
 * - Admin dashboard
 * - Staff view
 * - Login/register
 * - Error pages
 * 
 * Fixed height: 28px with a circular white emblem badge
 * 
 * Variants:
 * - 'light' (white) for dark backgrounds
 * - 'teal' (#0F5C66) for white backgrounds (default)
 */

export default function Logo({ variant = 'teal', to = '/', className = '' }) {
  const height = layout.logoHeight;
  const color = variant === 'light' ? '#FFFFFF' : '#0F5C66';
  
  return (
    <Link 
      to={to}
      className={`inline-flex items-center gap-2 ${className}`}
      style={{ height: `${height}px` }}
      aria-label="LaundryGo"
    >
      <img className="laundrygo-logo-image" src="/images/laundrygo-logo-reference.jpg" alt="" aria-hidden="true" style={{ width: `${height}px`, height: `${height}px`, objectFit: "cover", borderRadius: 8, flex: "0 0 auto" }} />
      <span style={{ color, fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
        LaundryGo
      </span>
    </Link>
  );
}
