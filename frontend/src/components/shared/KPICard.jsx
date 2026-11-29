import { useEffect, useState, useRef } from 'react';
import { colors, spacing, typography } from '../../theme/tokens';

/**
 * KPICard Component
 * 
 * Slim KPI card with:
 * - Small muted label
 * - Large number (24px, 600 weight) that counts up from 0
 * - Optional small square delta chip (+4.2% soft green / -1.1% soft red)
 * - Optional tiny sparkline
 * 
 * Animation: numbers count up on mount (600-800ms, ease-out)
 */

function AnimatedNumber({ target, duration = 700, decimals = 0, prefix = '', suffix = '' }) {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);
  
  // Intersection observer to trigger animation when visible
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
  
  // Count up animation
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

export default function KPICard({
  label,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  delta = null,
  sparklineData = null,
  className = '',
}) {
  return (
    <div
      className={className}
      style={{
        backgroundColor: colors.cardBg,
        border: `1px solid ${colors.border}`,
        padding: `${spacing.cardPadding}px`,
        borderRadius: '8px',
      }}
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
        {label}
      </div>
      
      {/* Value + Delta */}
      <div className="flex items-baseline gap-2 mb-2">
        <div
          style={{
            fontSize: typography.size.kpi,
            fontWeight: typography.weight.semibold,
            color: colors.text,
            letterSpacing: typography.letterSpacing.tight,
          }}
        >
          <AnimatedNumber
            target={value}
            prefix={prefix}
            suffix={suffix}
            decimals={decimals}
          />
        </div>
        
        {delta != null && <DeltaChip value={delta} />}
      </div>
      
      {/* Optional sparkline placeholder */}
      {sparklineData && (
        <div
          style={{
            height: '24px',
            width: '100%',
            borderTop: `1px solid ${colors.border}`,
            paddingTop: '8px',
          }}
        >
          {/* Simple visual representation - could integrate recharts mini chart */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '16px' }}>
            {sparklineData.slice(-10).map((val, idx) => {
              const max = Math.max(...sparklineData);
              const height = max > 0 ? (val / max) * 16 : 2;
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${height}px`,
                    backgroundColor: colors.primary,
                    opacity: 0.3 + (idx / sparklineData.length) * 0.7,
                  }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
