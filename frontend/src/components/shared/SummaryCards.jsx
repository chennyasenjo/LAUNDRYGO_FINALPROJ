import { useEffect, useState, useRef } from 'react';
import { colors, spacing, typography } from '../../theme/tokens';

/**
 * SummaryCards Component
 * 
 * White cards overlapping the PageHeader band by 40px (negative margin-top).
 * 1px #DCE6E8 border, 12px gap, equal width.
 * 
 * Label: 12px #5A6F73
 * Number: 24px weight 600 tabular-nums
 * 3px top border in the status color
 * Optional small square delta chip and tiny sparkline
 * 
 * Numbers count up over 600-700ms.
 * 
 * Can act as filter tabs: active card #E8F3F4 with 1px #0F5C66 border
 */

function AnimatedNumber({ target, duration = 700, decimals = 0, prefix = '', suffix = '' }) {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    
    if (ref.current) {
      observer.observe(ref.current);
    }
    
    return () => observer.disconnect();
  }, []);
  
  useEffect(() => {
    if (!isVisible) return;
    
    let startTime = 0;
    let animationFrame;
    
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const nextCount = easeOut * target;
      
      setCount(decimals ? Number(nextCount.toFixed(decimals)) : Math.floor(nextCount));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [isVisible, target, duration, decimals]);
  
  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}{decimals ? count.toFixed(decimals) : count.toLocaleString('en-US')}{suffix}
    </span>
  );
}

function DeltaChip({ value, suffix = '%' }) {
  if (value === 0 || value == null) return null;
  
  const isPositive = value > 0;
  const bgColor = isPositive ? '#E6F4EE' : '#FDECEA';
  const textColor = isPositive ? '#1E7E62' : '#B42318';
  
  return (
    <div
      className="inline-flex items-center px-1.5 py-0.5"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        fontSize: typography.size.label,
        fontWeight: typography.weight.medium,
        borderRadius: 0,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {isPositive ? '+' : ''}{value.toFixed(1)}{suffix}
    </div>
  );
}

export default function SummaryCards({
  cards = [],
  activeCard = null,
  onCardClick = null,
  accentColors = {},
}) {
  const isTabMode = typeof onCardClick === 'function';
  
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
      style={{
        gap: '12px',
        marginTop: '-40px',
        marginBottom: '24px',
        padding: '0 24px',
      }}
    >
      {cards.map((card, idx) => {
        const isActive = isTabMode && activeCard === card.id;
        const accentColor = accentColors[card.id] || colors.primary;
        
        return (
          <div
            key={card.id || idx}
            onClick={isTabMode ? () => onCardClick(card.id) : undefined}
            className={isTabMode ? 'cursor-pointer' : ''}
            style={{
              backgroundColor: isActive ? '#E8F3F4' : colors.cardBg,
              border: isActive ? `1px solid ${colors.primary}` : `1px solid ${colors.border}`,
              borderTop: `3px solid ${accentColor}`,
              padding: `${spacing.cardPadding}px`,
              borderRadius: 0,
              transition: 'all 150ms ease',
            }}
            onMouseEnter={isTabMode ? (e) => {
              if (!isActive) {
                e.currentTarget.style.backgroundColor = '#F3F8F8';
              }
            } : undefined}
            onMouseLeave={isTabMode ? (e) => {
              if (!isActive) {
                e.currentTarget.style.backgroundColor = colors.cardBg;
              }
            } : undefined}
          >
            {/* Label */}
            <div
              style={{
                fontSize: typography.size.label,
                fontWeight: typography.weight.normal,
                color: colors.textMuted,
                marginBottom: '8px',
              }}
            >
              {card.label}
            </div>
            
            {/* Value + Delta */}
            <div className="flex items-baseline gap-2">
              <div
                style={{
                  fontSize: typography.size.kpi,
                  fontWeight: typography.weight.semibold,
                  color: colors.text,
                  letterSpacing: typography.letterSpacing.tight,
                }}
              >
                <AnimatedNumber
                  target={card.value}
                  prefix={card.prefix || ''}
                  suffix={card.suffix || ''}
                  decimals={card.decimals || 0}
                  duration={650}
                />
              </div>
              
              {card.delta != null && <DeltaChip value={card.delta} />}
            </div>
            
            {/* Optional sparkline */}
            {card.sparklineData && card.sparklineData.length > 0 && (
              <div
                style={{
                  height: '24px',
                  width: '100%',
                  borderTop: `1px solid ${colors.border}`,
                  paddingTop: '8px',
                  marginTop: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '16px' }}>
                  {card.sparklineData.slice(-10).map((val, sparkIdx) => {
                    const max = Math.max(...card.sparklineData);
                    const height = max > 0 ? (val / max) * 16 : 2;
                    return (
                      <div
                        key={sparkIdx}
                        style={{
                          flex: 1,
                          height: `${height}px`,
                          backgroundColor: colors.primary,
                          opacity: 0.3 + (sparkIdx / card.sparklineData.length) * 0.7,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
