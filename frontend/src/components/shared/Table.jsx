import { colors, layout, typography } from '../../theme/tokens';

/**
 * Table Component
 * 
 * FRAME: Continuous soft teal border on all four sides
 * - 1px solid #8CC3C9 (soft teal) on top, right, bottom, left
 * - Additional 2px #2B7F8A (mid teal) on top for stronger top edge
 * - Header background #2B7F8A (mid teal), white text, touches frame edges (left, right, top) with no white gap
 * - Footer background #F1F8F9 touches frame edges (left, right, bottom) with no white gap
 * - Toolbar background #F1F8F9 with 1px #D3E7EA bottom divider
 * - overflow: hidden and box-sizing: border-box to prevent white gaps at corners
 * 
 * HEADER: Background on the ROW (thead tr), not individual cells, fills full width
 * - Header has one cell for EVERY body column (including empty headers for unlabeled columns)
 * - Header and body use same column widths (same grid template)
 * 
 * ROWS: Slim (40px), no zebra stripes, 1px #E3EFF0 divider between rows
 * HEADER: white text on #2B7F8A, 12px weight 500, 40px high
 * HOVER: background #F1F8F9 with 2px #2B7F8A left inset border (inside frame, not over frame border)
 * SELECTED: background #E3F1F3
 */

export default function Table({
  columns = [],
  data = [],
  onRowClick,
  className = '',
  selectedId = null,
  toolbar = null,
}) {
  const hasClickableRows = !!onRowClick;
  
  return (
    <div 
      className={`${className}`}
      style={{
        // Continuous soft teal frame: 1px all sides + 2px mid teal on top
        border: `1px solid #8CC3C9`,
        borderTop: `2px solid #2B7F8A`, // Mid teal top border (stronger)
        borderRadius: 0,
        overflow: 'hidden', // Prevents white gaps at corners
        boxSizing: 'border-box',
        backgroundColor: colors.cardBg,
      }}
    >
      {/* Optional toolbar with #F1F8F9 background and bottom divider */}
      {toolbar && (
        <div
          style={{
            backgroundColor: '#F1F8F9',
            borderBottom: '1px solid #D3E7EA',
            padding: '12px 16px',
          }}
        >
          {toolbar}
        </div>
      )}
      
      <div style={{ overflowX: 'auto', width: '100%', backgroundColor: '#2B7F8A' }}>
        <table style={{ 
          width: '100%', 
          minWidth: '100%',
          borderCollapse: 'collapse', 
          margin: 0,
          tableLayout: 'auto',
        }}>
          {/* Header - #2B7F8A mid teal background on the ROW, fills full width */}
          <thead>
            <tr
              style={{
                height: `${layout.tableHeaderHeight}px`,
                backgroundColor: '#2B7F8A', // Background on the row itself
                borderBottom: `1px solid #E3EFF0`,
              }}
            >
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '0 12px',
                    fontSize: typography.size.label,
                    fontWeight: typography.weight.medium,
                    color: '#FFFFFF', // White text on mid teal header
                    textAlign: col.align || 'left',
                    whiteSpace: 'nowrap',
                    backgroundColor: '#2B7F8A', // Explicit background to ensure coverage
                  }}
                >
                  {col.header || ''} {/* Render empty string if no header, so cell still exists */}
                </th>
              ))}
            </tr>
          </thead>
          
          {/* Body */}
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{
                    padding: '32px',
                    textAlign: 'center',
                    fontSize: typography.size.base,
                    color: colors.textMuted,
                    backgroundColor: colors.cardBg,
                  }}
                >
                  No data available
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => {
                const isSelected = selectedId && row.id === selectedId;
                
                return (
                  <tr
                    key={row.id || rowIdx}
                    onClick={hasClickableRows ? () => onRowClick(row) : undefined}
                    style={{
                      height: `${layout.tableRowHeight}px`,
                      borderBottom: rowIdx < data.length - 1 ? `1px solid #E3EFF0` : 'none',
                      cursor: hasClickableRows ? 'pointer' : 'default',
                      transition: 'all 150ms ease',
                      position: 'relative',
                      backgroundColor: isSelected ? '#E3F1F3' : colors.cardBg,
                    }}
                    onMouseEnter={(e) => {
                      if (hasClickableRows && !isSelected) {
                        e.currentTarget.style.backgroundColor = '#F1F8F9';
                        // Add left border indicator (inset, not over frame)
                        const indicator = e.currentTarget.querySelector('.row-indicator');
                        if (indicator) {
                          indicator.style.width = '2px';
                        }
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (hasClickableRows && !isSelected) {
                        e.currentTarget.style.backgroundColor = colors.cardBg;
                        const indicator = e.currentTarget.querySelector('.row-indicator');
                        if (indicator) {
                          indicator.style.width = '0';
                        }
                      }
                    }}
                  >
                    {/* Left border indicator on hover - 2px mid teal inset inside frame */}
                    {hasClickableRows && !isSelected && (
                      <div
                        className="row-indicator"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: 0,
                          backgroundColor: '#2B7F8A',
                          transition: 'width 150ms ease',
                        }}
                      />
                    )}
                    
                    {columns.map((col, colIdx) => (
                      <td
                        key={colIdx}
                        style={{
                          padding: '0 12px',
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.normal,
                          color: colors.text,
                          textAlign: col.align || 'left',
                          fontVariantNumeric: col.numeric ? 'tabular-nums' : 'normal',
                        }}
                      >
                        {col.render ? col.render(row[col.key], row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * TableButton Component
 * 
 * Rounded buttons for use inside table rows only.
 * - Primary: #2B7F8A background, white text, hover #1F6F7A
 * - Secondary: white background, 1px #8CC3C9 border, text #1F6F7A, hover #F1F8F9
 * - Ghost (icon-only): transparent, hover #E3F1F3
 * - Size: 28px high, 12px horizontal padding, 12px text weight 500
 * - Border radius: 6px (only buttons inside tables are rounded)
 * - Focus ring: 2px solid #2B7F8A with 2px offset, 6px radius
 */
export function TableButton({
  variant = 'primary',
  icon = null,
  children,
  onClick,
  disabled = false,
  className = '',
  ...props
}) {
  const baseStyle = {
    height: '28px',
    padding: children ? '0 12px' : '0', // Icon-only buttons have no padding
    width: children ? 'auto' : '28px', // Icon-only buttons are square
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: icon && children ? '6px' : '0',
    fontSize: '12px',
    fontWeight: typography.weight.medium,
    lineHeight: 1,
    border: 'none',
    borderRadius: '6px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all 150ms ease',
    opacity: disabled ? 0.5 : 1,
    boxSizing: 'border-box',
    whiteSpace: 'nowrap',
  };

  const variants = {
    primary: {
      backgroundColor: '#2B7F8A',
      color: '#FFFFFF',
      border: 'none',
      ':hover': !disabled && {
        backgroundColor: '#1F6F7A',
      },
    },
    secondary: {
      backgroundColor: '#FFFFFF',
      color: '#1F6F7A',
      border: '1px solid #8CC3C9',
      ':hover': !disabled && {
        backgroundColor: '#F1F8F9',
      },
    },
    ghost: {
      backgroundColor: 'transparent',
      color: '#1F6F7A',
      border: 'none',
      ':hover': !disabled && {
        backgroundColor: '#E3F1F3',
      },
    },
  };

  const variantStyle = variants[variant] || variants.primary;

  const focusStyle = {
    outline: '2px solid #2B7F8A',
    outlineOffset: '2px',
    borderRadius: '6px',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        ...baseStyle,
        ...variantStyle,
      }}
      onFocus={(e) => {
        Object.assign(e.currentTarget.style, focusStyle);
      }}
      onBlur={(e) => {
        e.currentTarget.style.outline = 'none';
        e.currentTarget.style.outlineOffset = '0';
      }}
      onMouseEnter={(e) => {
        if (!disabled && variantStyle[':hover']) {
          Object.assign(e.currentTarget.style, variantStyle[':hover']);
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = variantStyle.backgroundColor;
        }
      }}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
