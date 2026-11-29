import { colors, spacing } from '../../theme/tokens';

/**
 * Card Component
 * 
 * Slim, flat, white card with 1px border
 * Small title row (14px, 500 weight) with optional action on right
 * Card padding: 16px
 * Square corners (no border radius)
 * Optional hover state for clickable cards
 */

export default function Card({
  title,
  action,
  children,
  clickable = false,
  onClick,
  className = '',
  noPadding = false,
  ...props
}) {
  const baseStyles = {
    backgroundColor: colors.cardBg,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    transition: clickable ? 'border-color 150ms ease' : 'none',
    cursor: clickable ? 'pointer' : 'default',
  };
  
  const hoverStyles = clickable ? {
    borderColor: colors.hover.border,
  } : {};
  
  return (
    <div
      className={className}
      style={baseStyles}
      onClick={clickable ? onClick : undefined}
      onMouseEnter={(e) => {
        if (clickable) {
          Object.assign(e.currentTarget.style, hoverStyles);
        }
      }}
      onMouseLeave={(e) => {
        if (clickable) {
          e.currentTarget.style.borderColor = colors.border;
        }
      }}
      {...props}
    >
      {/* Title row */}
      {(title || action) && (
        <div 
          className="flex items-center justify-between"
          style={{
            padding: noPadding ? `${spacing.cardPadding}px` : `0 0 ${spacing.cardPadding}px 0`,
            fontSize: '14px',
            fontWeight: 500,
            color: colors.text,
          }}
        >
          {title && <div>{title}</div>}
          {action && <div>{action}</div>}
        </div>
      )}
      
      {/* Content */}
      <div style={noPadding ? {} : { padding: `${spacing.cardPadding}px` }}>
        {children}
      </div>
    </div>
  );
}
