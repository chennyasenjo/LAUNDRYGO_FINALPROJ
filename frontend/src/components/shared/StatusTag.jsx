import { getStatusColors, typography } from '../../theme/tokens';

/**
 * StatusTag Component
 * 
 * Status tags are square with an optional 6px square dot
 * Always text + color together (never color alone)
 * Uses design system status colors
 * 
 * Status types (mapped automatically):
 * - Pending / In Progress: #C58B2A on #FBF3E2
 * - Completed / Delivered: #1E7E62 on #E6F4EE
 * - Cancelled / Error: #B42318 on #FDECEA
 * - Draft / Inactive: #5A6F73 on #F1F4F5
 */

export default function StatusTag({ 
  status = '', 
  showDot = false,
  className = '' 
}) {
  const statusColors = getStatusColors(status);
  
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-1 ${className}`}
      style={{
        backgroundColor: statusColors.bg,
        color: statusColors.text,
        fontSize: typography.size.label,
        fontWeight: typography.weight.medium,
        borderRadius: '8px',
        lineHeight: 1,
      }}
    >
      {/* Optional dot indicator */}
      {showDot && (
        <div
          style={{
            width: '6px',
            height: '6px',
            backgroundColor: statusColors.text,
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
      )}
      
      {/* Status text */}
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
        {status}
      </span>
    </div>
  );
}
