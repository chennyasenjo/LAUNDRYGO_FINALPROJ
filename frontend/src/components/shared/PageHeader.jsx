import { colors, layout, typography } from '../../theme/tokens';

/**
 * PageHeader Component
 * 
 * Full-width solid #0F5C66 band used on every admin page.
 * Fixed height 112px, padding 16px 24px.
 * 
 * Left: title 18px weight 600 white, subtitle 12px #BFE3E7
 * Right: primary action button (white bg, #0F5C66 text, 32px high, square, 13px weight 500, 16px icon)
 * 
 * Action button hover: #E8F3F4 background
 */

export default function PageHeader({ 
  title, 
  subtitle, 
  action = null,
  actionLabel = '',
  actionIcon = null,
  onAction = null,
}) {
  const ActionIcon = actionIcon;
  
  return (
    <div
      style={{
        height: `${layout.pageHeaderHeight}px`,
        backgroundColor: colors.primary,
        padding: layout.pageHeaderPadding,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {/* Left: Title + Subtitle */}
      <div>
        <h1
          style={{
            fontSize: typography.size.pageTitle,
            fontWeight: typography.weight.semibold,
            color: '#FFFFFF',
            marginBottom: '4px',
            letterSpacing: typography.letterSpacing.tight,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: typography.size.label,
              color: '#BFE3E7',
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      
      {/* Right: Primary Action Button */}
      {(action || (actionLabel && onAction)) && (
        <div>
          {action || (
            <button
              onClick={onAction}
              className="inline-flex items-center gap-2 transition-all duration-150"
              style={{
                height: '32px',
                padding: '0 12px',
                backgroundColor: '#FFFFFF',
                color: colors.primary,
                fontSize: typography.size.base,
                fontWeight: typography.weight.medium,
                border: 'none',
                borderRadius: 0,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#E8F3F4';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF';
              }}
            >
              {ActionIcon && <ActionIcon size={16} strokeWidth={1.5} />}
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
