import { colors, layout, typography } from '../../theme/tokens';

/**
 * Button Component
 * 
 * Three variants:
 * - primary: solid teal (#0F5C66), white text
 * - secondary: white with border, text color
 * - ghost: no border, no background, hover to tint
 * 
 * All buttons: square corners, 32px height (or sm/lg variants)
 * 13px text, weight 500, 12px horizontal padding
 * 150ms transition on hover
 */

export default function Button({
  children,
  variant = 'primary',
  size = 'default',
  disabled = false,
  fullWidth = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const heights = {
    sm: 28,
    default: 32,
    lg: 40,
  };
  
  const paddings = {
    sm: 8,
    default: 12,
    lg: 16,
  };
  
  const height = heights[size] || heights.default;
  const padding = paddings[size] || paddings.default;
  
  const getVariantStyles = () => {
    if (disabled) {
      return {
        backgroundColor: colors.status.draft.bg,
        color: colors.status.draft.text,
        cursor: 'not-allowed',
        border: 'none',
      };
    }
    
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: colors.primary,
          color: '#FFFFFF',
          border: 'none',
        };
      case 'secondary':
        return {
          backgroundColor: colors.cardBg,
          color: colors.text,
          border: `1px solid ${colors.border}`,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: colors.textMuted,
          border: 'none',
        };
      default:
        return {};
    }
  };
  
  const getHoverStyles = () => {
    if (disabled) return {};
    
    switch (variant) {
      case 'primary':
        return {
          filter: 'brightness(1.1)',
        };
      case 'secondary':
        return {
          backgroundColor: colors.hover.bg,
          color: colors.hover.text,
          borderColor: colors.hover.border,
        };
      case 'ghost':
        return {
          backgroundColor: colors.hover.bg,
          color: colors.hover.text,
        };
      default:
        return {};
    }
  };
  
  const baseStyles = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    height: `${height}px`,
    padding: `0 ${padding}px`,
    fontSize: typography.size.base,
    fontWeight: typography.weight.medium,
    borderRadius: '6px',
    transition: 'all 150ms ease',
    cursor: disabled ? 'not-allowed' : 'pointer',
    width: fullWidth ? '100%' : 'auto',
    ...getVariantStyles(),
  };
  
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={className}
      style={baseStyles}
      onMouseEnter={(e) => {
        if (!disabled) {
          Object.assign(e.currentTarget.style, getHoverStyles());
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          Object.assign(e.currentTarget.style, getVariantStyles());
        }
      }}
      {...props}
    >
      {children}
    </button>
  );
}
