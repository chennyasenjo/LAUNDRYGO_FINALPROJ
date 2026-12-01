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
 * Fixed height: 28px (width auto, maintains aspect ratio)
 * Logo tile is square, left-aligned, 16px left padding, vertically centered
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
      className={`inline-flex items-center ${className}`}
      style={{ height: `${height}px` }}
      aria-label="LaundryGo"
    >
      <svg 
        viewBox="0 0 120 28" 
        height={height}
        width={height * (120 / 28)}
        fill="none" 
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        {/* Logo tile (square) */}
        <rect 
          x="0" 
          y="0" 
          width="28" 
          height="28" 
          fill={color}
        />
        
        {/* Washing machine drum icon */}
        <circle 
          cx="14" 
          cy="16" 
          r="6" 
          stroke={variant === 'light' ? '#092A30' : '#FFFFFF'} 
          strokeWidth="1.5"
          fill="none"
        />
        <circle 
          cx="14" 
          cy="16" 
          r="3" 
          stroke={variant === 'light' ? '#092A30' : '#FFFFFF'} 
          strokeWidth="1.5"
          fill="none"
        />
        
        {/* Top controls */}
        <circle 
          cx="8" 
          cy="6" 
          r="1.5" 
          fill={variant === 'light' ? '#092A30' : '#FFFFFF'}
        />
        <circle 
          cx="14" 
          cy="6" 
          r="1.5" 
          fill={variant === 'light' ? '#092A30' : '#FFFFFF'}
        />
        <circle 
          cx="20" 
          cy="6" 
          r="1.5" 
          fill={variant === 'light' ? '#092A30' : '#FFFFFF'}
        />
        
        {/* LaundryGo text */}
        <text
          x="36"
          y="19"
          fill={color}
          fontSize="14"
          fontWeight="600"
          letterSpacing="-0.01em"
          fontFamily="Inter, system-ui, sans-serif"
        >
          LaundryGo
        </text>
      </svg>
    </Link>
  );
}
