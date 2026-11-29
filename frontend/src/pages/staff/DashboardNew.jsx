import { useEffect, useState, useMemo } from 'react';
import { Plus, QrCode, Package, Clock, CheckCircle, TrendingUp, ArrowRight, Calendar, TrendingUpIcon } from 'lucide-react';
import {
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { motion, useReducedMotion } from 'framer-motion';
import { StatusTag } from '../../components/shared';
import {
  shouldUseDemoData,
  generateDailyOrders,
  generateHourlyOrders,
  generateOrderAging,
  generateRingProgress,
  generateKPIMetrics,
  generateNeedsAttention,
} from '../../data/demoDashboard';

/**
 * Staff Dashboard - Modern Data Visualization (Fixed Height Layout)
 * 
 * Fits on one screen without scrolling on desktop (1280px+).
 * Uses a 12-column grid with fixed row heights.
 */

// Custom animated number component
function AnimatedNumber({ value, duration = 900, delay = 0 }) {
  const [displayValue, setDisplayValue] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayValue(value);
      return;
    }

    const startTime = Date.now() + delay;
    const endTime = startTime + duration;

    const updateValue = () => {
      const now = Date.now();
      if (now < startTime) {
        requestAnimationFrame(updateValue);
        return;
      }
      if (now >= endTime) {
        setDisplayValue(value);
        return;
      }
      const progress = (now - startTime) / duration;
      const easedProgress = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setDisplayValue(Math.floor(value * easedProgress));
      requestAnimationFrame(updateValue);
    };

    requestAnimationFrame(updateValue);
  }, [value, duration, delay, shouldReduceMotion]);

  return <>{displayValue}</>;
}

// Compact ring progress component
function RingProgress({ percent, color, size = 56, strokeWidth = 6 }) {
  const [progress, setProgress] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  
  useEffect(() => {
    if (shouldReduceMotion) {
      setProgress(percent);
    } else {
      const timer = setTimeout(() => setProgress(percent), 100);
      return () => clearTimeout(timer);
    }
  }, [percent, shouldReduceMotion]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  const gradientId = `ring-gradient-${color}-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color === 'teal' ? '#0F5C66' : color === 'emerald' ? '#1E7E62' : '#C58B2A'} />
            <stop offset="100%" stopColor={color === 'teal' ? '#2B9AA8' : color === 'emerald' ? '#4CC9A0' : '#F0B95A'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E3EFF0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: shouldReduceMotion ? 'none' : 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '13px',
          fontWeight: 600,
          color: '#132326',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <AnimatedNumber value={percent} duration={1200} />%
      </div>
    </div>
  );
}

export default function DashboardNew({ 
  orders = [], 
  go, 
  setSelected, 
  openWalkIn, 
  notifications = [] 
}) {
  const shouldReduceMotion = useReducedMotion();
  const [timeFilter, setTimeFilter] = useState('7days');
  const [chartFilter, setChartFilter] = useState('All');
  const [visibleLines, setVisibleLines] = useState({ washFold: true, dryClean: true, heavy: true });

  // Check if we should use demo data
  const useDemoData = shouldUseDemoData(orders, timeFilter);

  // Calculate metrics from real data
  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const inProgress = orders.filter(o => 
    ['Received', 'Weighed', 'Paid', 'Washing', 'Drying', 'Folding'].includes(o.status)
  ).length;
  const ready = orders.filter(o => o.status === 'Ready for Pickup').length;

  // Recent orders for table
  const recentOrders = orders.slice(0, 10);

  // Use demo or real data
  const demoKPI = useDemoData ? generateKPIMetrics() : null;
  const ordersToday = useDemoData ? demoKPI.ordersToday : todayOrders.length;
  const inProgressCount = useDemoData ? demoKPI.inProgress : inProgress;
  const readyCount = useDemoData ? demoKPI.readyForPickup : ready;
  const pickupsDueCount = useDemoData ? demoKPI.pickupsDue : ready;

  // Generate chart data for the past 14 days (use last 7 for display)
  const chartData = useMemo(() => {
    if (useDemoData) {
      return generateDailyOrders().slice(-7); // Last 7 days
    }
    
    const days = [];
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toDateString();
      
      const dayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === dateStr);
      
      days.push({
        day: date.toLocaleDateString('en', { weekday: 'short' }),
        washFold: dayOrders.filter(o => o.service === 'Wash & Fold').length,
        dryClean: dayOrders.filter(o => o.service === 'Dry Clean').length,
        heavy: dayOrders.filter(o => o.service === 'Heavy Laundry').length,
        all: dayOrders.length,
      });
    }
    
    return days;
  }, [orders, useDemoData]);

  // Calculate totals for legend
  const totals = useMemo(() => ({
    washFold: chartData.reduce((sum, d) => sum + d.washFold, 0),
    dryClean: chartData.reduce((sum, d) => sum + d.dryClean, 0),
    heavy: chartData.reduce((sum, d) => sum + d.heavy, 0),
  }), [chartData]);

  // Check if chart has any data
  const hasChartData = totals.washFold + totals.dryClean + totals.heavy > 0;

  // Calculate Y axis domain (0 to max + 20%)
  const chartYMax = useMemo(() => {
    const max = Math.max(
      ...chartData.map(d => Math.max(d.washFold, d.dryClean, d.heavy))
    );
    return Math.ceil(max * 1.2);
  }, [chartData]);

  // Orders by hour data (7am to 8pm)
  const ordersByHour = useMemo(() => {
    if (useDemoData) {
      return generateHourlyOrders();
    }
    
    const hours = Array.from({ length: 14 }, (_, i) => ({ hour: i + 7, count: 0 }));
    orders.forEach(o => {
      const hour = new Date(o.createdAt).getHours();
      if (hour >= 7 && hour <= 20) {
        hours[hour - 7].count++;
      }
    });
    return hours;
  }, [orders, useDemoData]);

  const currentHour = new Date().getHours();

  // Order aging data
  const orderAging = useMemo(() => {
    if (useDemoData) {
      return generateOrderAging();
    }
    
    const now = new Date();
    const buckets = [
      { label: '0-1 day', count: 0 },
      { label: '1-2 days', count: 0 },
      { label: '2-3 days', count: 0 },
      { label: '3+ days', count: 0 },
    ];

    orders.forEach(o => {
      if (['Released', 'Rejected'].includes(o.status)) return;
      const days = (now - new Date(o.createdAt)) / (1000 * 60 * 60 * 24);
      if (days < 1) buckets[0].count++;
      else if (days < 2) buckets[1].count++;
      else if (days < 3) buckets[2].count++;
      else buckets[3].count++;
    });

    const max = Math.max(...buckets.map(b => b.count), 1);
    return buckets.map(b => ({ ...b, percent: (b.count / max) * 100 }));
  }, [orders, useDemoData]);

  // Ring progress data
  const ringData = useMemo(() => {
    if (useDemoData) {
      return generateRingProgress();
    }
    
    return {
      ordersCompleted: 60,
      pickupsOnTime: 85,
      paymentsCollected: 40,
      ordersCompletedCount: 24,
      pickupsOnTimeCount: 34,
      paymentsCollectedCount: 16,
    };
  }, [useDemoData]);

  // Needs attention - first 4 items
  const needsAttention = useMemo(() => {
    if (useDemoData) {
      return generateNeedsAttention();
    }
    
    return [
      ...orders.filter(o => o.status === 'Pending Approval'),
      ...orders.filter(o => o.status === 'Ready for Pickup'),
    ].slice(0, 4);
  }, [orders, useDemoData]);

  const kpiCards = [
    {
      label: 'Orders Today',
      value: ordersToday,
      icon: Package,
      gradient: 'linear-gradient(135deg, #0F5C66 0%, #2B9AA8 100%)',
      color: '#0F5C66',
      progress: 75,
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      icon: Clock,
      gradient: 'linear-gradient(135deg, #2F6FB5 0%, #7FB0E8 100%)',
      color: '#2F6FB5',
      progress: 60,
    },
    {
      label: 'Ready for Pickup',
      value: readyCount,
      icon: CheckCircle,
      gradient: 'linear-gradient(135deg, #1E7E62 0%, #4CC9A0 100%)',
      color: '#1E7E62',
      progress: 85,
    },
    {
      label: 'Pickups Due',
      value: pickupsDueCount,
      icon: TrendingUp,
      gradient: 'linear-gradient(135deg, #C58B2A 0%, #F0B95A 100%)',
      color: '#C58B2A',
      progress: 40,
    },
  ];

  return (
    <>
      <div 
        className="dashboard-fluid-layout"
        style={{ 
          padding: 'clamp(12px, 2vw, 16px)',
          backgroundColor: '#EEF3F4',
          fontFamily: 'Inter, system-ui, sans-serif',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
        }}
      >
      <style>{`
        /* Fluid responsive dashboard */
        .dashboard-fluid-layout {
          display: flex;
          flex-direction: column;
          gap: clamp(12px, 2vw, 16px);
        }
        
        /* KPI Cards Grid - Auto-fit responsive */
        .kpi-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
          gap: clamp(12px, 2vw, 16px);
        }
        
        /* Charts Row Grid */
        .charts-row-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: clamp(12px, 2vw, 16px);
        }
        
        @media (min-width: 768px) {
          .charts-row-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (min-width: 1280px) {
          .charts-row-grid {
            grid-template-columns: 2fr 1fr 1fr;
          }
        }
        
        /* Actions/Cards Row Grid */
        .actions-row-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: clamp(12px, 2vw, 16px);
        }
        
        @media (min-width: 768px) {
          .actions-row-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (min-width: 1024px) {
          .actions-row-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
        
        /* Card base styles */
        .dashboard-card {
          background: #FFFFFF;
          border-radius: 4px;
          padding: clamp(12px, 2vw, 16px);
          min-width: 0;
          overflow: hidden;
        }
        
        /* Desktop fixed height layout (optional) */
        @media (min-width: 1280px) {
          .dashboard-fluid-layout.desktop-fixed {
            height: calc(100vh - 48px);
            overflow: hidden;
            display: grid;
            grid-template-rows: auto auto 1fr auto;
          }
        }
        
        /* Custom scrollbars */
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #E3EFF0;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #5A6F73;
          border-radius: 2px;
        }
        .recent-orders-scroll::-webkit-scrollbar {
          height: 8px;
        }
        .recent-orders-scroll::-webkit-scrollbar-track {
          background: #F8FAFB;
        }
        .recent-orders-scroll::-webkit-scrollbar-thumb {
          background: #0F5C66;
          border-radius: 4px;
        }
        .recent-orders-scroll::-webkit-scrollbar-thumb:hover {
          background: #2B9AA8;
        }
      `}</style>

      {/* Page Header */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 auto' }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 'clamp(16px, 3vw, 18px)', fontWeight: 600, color: '#132326', margin: 0, lineHeight: 1.2 }}>
              Dashboard
            </h1>
            <p style={{ fontSize: 'clamp(11px, 2vw, 12px)', color: '#5A6F73', margin: 0, lineHeight: 1.2 }}>
              Overview of shop operations
            </p>
          </div>
          
          {/* Sample Data Tag */}
          {useDemoData && (
            <div style={{
              padding: '3px 8px',
              backgroundColor: '#FBF3E2',
              color: '#C58B2A',
              fontSize: '11px',
              fontWeight: 500,
              borderRadius: 0,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}>
              Sample data
            </div>
          )}
        </div>
        
        {/* Time Filter */}
        <div style={{ display: 'flex', gap: 0, border: '1px solid #DCE6E8', borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
          {[
            { key: 'today', label: 'Today' },
            { key: '7days', label: '7 days' },
            { key: '30days', label: '30 days' },
          ].map(filter => (
            <button
              key={filter.key}
              onClick={() => setTimeFilter(filter.key)}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 500,
                border: 'none',
                backgroundColor: timeFilter === filter.key ? '#0F5C66' : '#FFFFFF',
                color: timeFilter === filter.key ? '#FFFFFF' : '#132326',
                cursor: 'pointer',
                transition: 'all 150ms',
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* KPI Cards - Fluid responsive grid */}
      <div className="kpi-cards-grid">{kpiCards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={idx}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            whileHover={shouldReduceMotion ? {} : { y: -2, transition: { duration: 0.2 } }}
            style={{
              background: card.gradient,
              borderRadius: '4px',
              padding: 'clamp(14px, 2vw, 16px)',
              minHeight: '100px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: `0 8px 16px ${card.color}40`,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Watermark icon */}
            <Icon
              size={48}
              strokeWidth={1.5}
              style={{
                position: 'absolute',
                top: '8px',
                right: '12px',
                color: 'rgba(255, 255, 255, 0.18)',
              }}
            />
            
            {/* Content */}
            <div style={{ position: 'relative', zIndex: 1, flex: 1 }}>
              <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.85)', marginBottom: '6px' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '22px', fontWeight: 600, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
                <AnimatedNumber value={card.value} duration={900} delay={idx * 80} />
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '4px', background: 'rgba(255, 255, 255, 0.3)' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${card.progress}%` }}
                transition={shouldReduceMotion ? {} : { duration: 1, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: '100%', background: 'rgba(255, 255, 255, 1)' }}
              />
            </div>
            
            {/* Progress percentage */}
            <div style={{ position: 'absolute', bottom: '6px', right: '16px', fontSize: '11px', color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
              <AnimatedNumber value={card.progress} duration={1000} delay={idx * 80} />%
            </div>
          </motion.div>
        );
      })}</div>

      {/* Charts Row - Fluid responsive grid */}
      <div className="charts-row-grid">
        {/* Orders Overview Chart */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="dashboard-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '300px',
            minWidth: 0,
          }}
        >
        {/* Header with inline legend */}
        <div style={{ 
          padding: '12px 16px', 
          borderBottom: '1px solid #E3EFF0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#132326', margin: 0, lineHeight: 1.2 }}>
                Orders Overview
              </h3>
              <p style={{ fontSize: '11px', color: '#5A6F73', margin: 0, lineHeight: 1.2 }}>
                Daily orders by service
              </p>
            </div>
            
            {/* Inline Legend */}
            <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
              {[
                { key: 'washFold', label: 'Wash & Fold', color: '#2B9AA8' },
                { key: 'dryClean', label: 'Dry Clean', color: '#F0B95A' },
                { key: 'heavy', label: 'Heavy', color: '#5B9BE0' },
              ].map(series => (
                <button
                  key={series.key}
                  onClick={() => setVisibleLines(prev => ({ ...prev, [series.key]: !prev[series.key] }))}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    opacity: visibleLines[series.key] ? 1 : 0.4,
                    transition: 'opacity 300ms',
                  }}
                >
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: series.color }} />
                  <span style={{ color: '#132326', fontWeight: 500 }}>{series.label}</span>
                  <span style={{ color: '#5A6F73', fontVariantNumeric: 'tabular-nums' }}>({totals[series.key]})</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart Area */}
        <div style={{ flex: 1, minHeight: 0, padding: '8px 16px 16px 8px' }}>
          {!hasChartData && !useDemoData ? (
            // Empty state
            <div style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}>
              <TrendingUpIcon size={16} strokeWidth={1.5} style={{ color: '#C9D8DB' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 500, color: '#132326', marginBottom: '4px' }}>
                  No orders yet for this period
                </div>
                <div style={{ fontSize: '12px', color: '#5A6F73' }}>
                  Orders will appear here as they come in
                </div>
              </div>
              <div style={{ width: '100%', height: '1px', borderTop: '2px dashed #E3EFF0', marginTop: '8px' }} />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  {/* Gradients for area fills */}
                  <linearGradient id="washFoldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2B9AA8" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#2B9AA8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dryCleanGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F0B95A" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#F0B95A" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="heavyGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5B9BE0" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#5B9BE0" stopOpacity={0} />
                  </linearGradient>
                  
                  {/* Glow filters */}
                  <filter id="glow-teal" height="300%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="glow-amber" height="300%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="glow-blue" height="300%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#E3EFF0" vertical={false} />
                <XAxis
                  dataKey="day"
                  stroke="#5A6F73"
                  style={{ fontSize: '10px', fontFamily: 'Inter' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#5A6F73"
                  style={{ fontSize: '10px', fontFamily: 'Inter', fontVariantNumeric: 'tabular-nums' }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, chartYMax]}
                  tickCount={5}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E3EFF0',
                    borderRadius: '4px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    fontSize: '11px',
                  }}
                />
                
                {visibleLines.washFold && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="washFold"
                      fill="url(#washFoldGradient)"
                      stroke="none"
                      animationDuration={1400}
                      animationBegin={200}
                    />
                    <Line
                      type="monotone"
                      dataKey="washFold"
                      stroke="#2B9AA8"
                      strokeWidth={2.5}
                      dot={{ fill: '#FFFFFF', stroke: '#2B9AA8', strokeWidth: 2, r: 4 }}
                      filter="url(#glow-teal)"
                      animationDuration={1400}
                      animationBegin={200}
                    />
                  </>
                )}
                
                {visibleLines.dryClean && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="dryClean"
                      fill="url(#dryCleanGradient)"
                      stroke="none"
                      animationDuration={1400}
                      animationBegin={400}
                    />
                    <Line
                      type="monotone"
                      dataKey="dryClean"
                      stroke="#F0B95A"
                      strokeWidth={2.5}
                      dot={{ fill: '#FFFFFF', stroke: '#F0B95A', strokeWidth: 2, r: 4 }}
                      filter="url(#glow-amber)"
                      animationDuration={1400}
                      animationBegin={400}
                    />
                  </>
                )}
                
                {visibleLines.heavy && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="heavy"
                      fill="url(#heavyGradient)"
                      stroke="none"
                      animationDuration={1400}
                      animationBegin={600}
                    />
                    <Line
                      type="monotone"
                      dataKey="heavy"
                      stroke="#5B9BE0"
                      strokeWidth={2.5}
                      dot={{ fill: '#FFFFFF', stroke: '#5B9BE0', strokeWidth: 2, r: 4 }}
                      filter="url(#glow-blue)"
                      animationDuration={1400}
                      animationBegin={600}
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </motion.div>

      {/* Orders by Hour */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="dashboard-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '250px',
          minWidth: 0,
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #E3EFF0', flexShrink: 0 }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#132326', margin: 0 }}>
            Orders by Hour
          </h3>
        </div>
        <div style={{ flex: 1, minHeight: 0, padding: '8px 8px 16px 0' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ordersByHour}>
              <defs>
                <linearGradient id="bar-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2B9AA8" />
                  <stop offset="100%" stopColor="#BFE3E7" />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="hour"
                stroke="#5A6F73"
                style={{ fontSize: '10px', fontFamily: 'Inter' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(h) => h % 2 === 0 ? `${h}:00` : ''}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E3EFF0',
                  borderRadius: '4px',
                  fontSize: '11px',
                }}
                formatter={(value) => [`${value} orders`, '']}
              />
              <Bar 
                dataKey="count" 
                radius={[3, 3, 0, 0]} 
                animationDuration={800} 
                animationBegin={30} 
                barSize={8}
                minPointSize={2}
              >
                {ordersByHour.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.hour === currentHour ? '#0F5C66' : entry.count === 0 ? '#E3EFF0' : 'url(#bar-gradient)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Ring Progress Cards */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(10px, 2vw, 12px)',
          minWidth: 0,
        }}
      >
        {[
          { 
            label: 'Orders Completed', 
            percent: ringData.ordersCompleted, 
            color: 'teal', 
            count: ringData.ordersCompletedCount, 
            subtitle: 'completed today' 
          },
          { 
            label: 'Pickups On Time', 
            percent: ringData.pickupsOnTime, 
            color: 'emerald', 
            count: ringData.pickupsOnTimeCount, 
            subtitle: 'on-time rate' 
          },
          { 
            label: 'Payments Collected', 
            percent: ringData.paymentsCollected, 
            color: 'amber', 
            count: ringData.paymentsCollectedCount, 
            subtitle: 'paid orders' 
          },
        ].map((item, idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '4px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              height: '92px',
            }}
          >
            <RingProgress percent={item.percent} color={item.color} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{ 
                fontSize: '12px', 
                fontWeight: 600, 
                color: item.color === 'teal' ? '#0F5C66' : item.color === 'emerald' ? '#1E7E62' : '#C58B2A', 
                margin: '0 0 2px 0',
                lineHeight: 1.2,
              }}>
                {item.label}
              </h4>
              <p style={{ fontSize: '11px', color: '#5A6F73', margin: '0 0 4px 0', lineHeight: 1.2 }}>
                {item.subtitle}
              </p>
              <p style={{ fontSize: '15px', fontWeight: 600, color: '#132326', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                <AnimatedNumber value={item.count} duration={1200} delay={500 + idx * 150} />
              </p>
            </div>
          </div>
        ))}
      </motion.div>
    </div>

      {/* Actions Row - Fluid responsive grid */}
      <div className="actions-row-grid">
      {/* Order Aging */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="dashboard-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #E3EFF0', flexShrink: 0 }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#132326', margin: 0 }}>
            Order Aging
          </h3>
        </div>
        <div style={{ flex: 1, padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: 0 }}>
          {orderAging.map((bucket, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: '#132326' }}>{bucket.label}</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#132326', fontVariantNumeric: 'tabular-nums' }}>
                  <AnimatedNumber value={bucket.count} duration={1000} delay={700 + idx * 60} />
                </span>
              </div>
              <div style={{ height: '6px', backgroundColor: '#EEF3F4', borderRadius: '3px', overflow: 'hidden' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${bucket.percent}%` }}
                  transition={shouldReduceMotion ? {} : { duration: 1, delay: 0.7 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    height: '100%',
                    background: idx === 3 
                      ? 'linear-gradient(90deg, #C58B2A 0%, #E26D5C 100%)'
                      : idx === 2
                      ? 'linear-gradient(90deg, #0F5C66 0%, #7FB0E8 100%)'
                      : 'linear-gradient(90deg, #0F5C66 0%, #2B9AA8 100%)',
                    borderRadius: '3px',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Needs Attention */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="dashboard-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
        }}
      >
        <div style={{ 
          padding: '12px 16px', 
          borderBottom: '1px solid #E3EFF0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#132326', margin: 0 }}>
            Needs Attention
          </h3>
          <button
            onClick={() => go('orders')}
            style={{
              fontSize: '11px',
              fontWeight: 500,
              color: '#0F5C66',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            View all →
          </button>
        </div>
        <div style={{ 
          flex: 1, 
          padding: '12px 16px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '8px',
          minHeight: 0,
          overflowY: 'auto',
        }}
        className="custom-scrollbar"
        >
          {needsAttention.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#5A6F73', fontSize: '12px' }}>
              <CheckCircle size={24} style={{ marginBottom: '8px', opacity: 0.4 }} />
              No orders need attention
            </div>
          ) : (
            needsAttention.map((order, idx) => (
              <motion.button
                key={order.id}
                initial={shouldReduceMotion ? false : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.8 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelected(order)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  height: '40px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E3EFF0',
                  borderRadius: '4px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 150ms',
                  flexShrink: 0,
                }}
                whileHover={{ backgroundColor: '#F1F8F9' }}
              >
                <span style={{ fontSize: '12px', fontWeight: 500, color: '#0F5C66', fontVariantNumeric: 'tabular-nums' }}>
                  #{order.id}
                </span>
                <span style={{ fontSize: '11px', color: '#5A6F73', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {order.customer} · {order.service}
                </span>
                <StatusTag status={order.status} />
                {order.status === 'Pending Approval' && (
                  <span style={{ fontSize: '11px', color: '#B42318', whiteSpace: 'nowrap' }}>
                    2h overdue
                  </span>
                )}
              </motion.button>
            ))
          )}
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(10px, 2vw, 12px)',
          minWidth: 0,
        }}
      >
        {[
          { 
            icon: Plus, 
            title: 'New Walk-in Order', 
            description: 'Create a counter order', 
            onClick: openWalkIn,
            gradient: 'linear-gradient(135deg, #0F5C66 0%, #2B9AA8 100%)',
          },
          { 
            icon: QrCode, 
            title: 'Scan Pickup QR', 
            description: 'Validate and release', 
            onClick: () => go('pickup'),
            gradient: 'linear-gradient(135deg, #1E7E62 0%, #4CC9A0 100%)',
          },
          { 
            icon: Calendar, 
            title: 'Today\'s Schedule', 
            description: 'View all pickups due', 
            onClick: () => go('orders'),
            gradient: 'linear-gradient(135deg, #2F6FB5 0%, #7FB0E8 100%)',
          },
        ].map((action, idx) => {
          const Icon = action.icon;
          return (
            <motion.button
              key={idx}
              onClick={action.onClick}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E3EFF0',
                borderRadius: '4px',
                padding: '10px 12px',
                height: '56px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 150ms',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#0F5C66';
                const arrow = e.currentTarget.querySelector('.arrow');
                if (arrow) arrow.style.transform = 'translateX(4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#E3EFF0';
                const arrow = e.currentTarget.querySelector('.arrow');
                if (arrow) arrow.style.transform = 'translateX(0)';
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  background: action.gradient,
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={16} strokeWidth={1.5} style={{ color: '#FFFFFF' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontWeight: 500, color: '#132326', lineHeight: 1.2, marginBottom: '2px' }}>
                  {action.title}
                </div>
                <div style={{ fontSize: '11px', color: '#5A6F73', lineHeight: 1.2 }}>
                  {action.description}
                </div>
              </div>
              <ArrowRight className="arrow" size={14} strokeWidth={1.5} style={{ color: '#5A6F73', transition: 'transform 150ms', flexShrink: 0 }} />
            </motion.button>
          );
        })}
      </motion.div>
      </div>
    </div>

    {/* Recent Orders Table - Below the grid, scrollable */}
    <div style={{ padding: '0 16px 24px 16px', backgroundColor: '#EEF3F4', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 1, ease: [0.22, 1, 0.36, 1] }}
        style={{ 
          backgroundColor: '#FFFFFF', 
          borderRadius: 0,
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #E3EFF0' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#132326', margin: 0 }}>
            Recent Orders
          </h3>
        </div>
        <div 
          style={{ 
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
          className="recent-orders-scroll st-table-wrap"
        >
          <table className="st-table" style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse', fontFamily: 'Inter, system-ui, sans-serif' }}>
            <thead style={{ backgroundColor: '#2B7F8A' }}>
              <tr>
                <th style={{ 
                  padding: '8px 10px',
                  textAlign: 'left', 
                  fontSize: '12px', 
                  fontWeight: 600, 
                  color: '#FFFFFF', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.02em',
                  position: 'sticky',
                  left: 0,
                  backgroundColor: '#2B7F8A',
                  zIndex: 1,
                  whiteSpace: 'nowrap',
                }}>
                  Order ID
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#FFFFFF', backgroundColor: '#2B7F8A', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                  Customer
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#FFFFFF', backgroundColor: '#2B7F8A', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                  Service
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#FFFFFF', backgroundColor: '#2B7F8A', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                  Weight
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#FFFFFF', backgroundColor: '#2B7F8A', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                  Total
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#FFFFFF', backgroundColor: '#2B7F8A', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order, idx) => (
                <motion.tr
                  key={order.id}
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 1 + idx * 0.05 }}
                  onClick={() => setSelected(order)}
                  style={{
                    borderBottom: '1px solid #E3EFF0',
                    cursor: 'pointer',
                    transition: 'background-color 150ms',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#F1F8F9';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <td style={{ 
                    padding: '8px 10px',
                    position: 'sticky',
                    left: 0,
                    backgroundColor: 'inherit',
                    zIndex: 1,
                    whiteSpace: 'nowrap',
                  }}>
                    <span style={{ color: '#0F5C66', fontWeight: 500, fontSize: '13px', fontVariantNumeric: 'tabular-nums' }}>
                      #{order.id}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', fontSize: '13px', color: '#132326', whiteSpace: 'nowrap' }}>
                    {order.customer}
                  </td>
                  <td style={{ padding: '8px 10px', fontSize: '13px', color: '#132326', whiteSpace: 'nowrap' }}>
                    {order.service}
                  </td>
                  <td style={{ padding: '8px 10px', fontSize: '13px', color: '#132326', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {order.weight ? `${Number(order.weight).toFixed(1)} kg` : '—'}
                  </td>
                  <td style={{ padding: '8px 10px', fontSize: '13px', color: '#132326', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    ₱{Number(order.total).toFixed(2)}
                  </td>
                  <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                    <StatusTag status={order.status} showDot />
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
    </>
  );
}
