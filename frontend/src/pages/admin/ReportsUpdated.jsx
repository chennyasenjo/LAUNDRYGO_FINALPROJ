import { useState } from 'react';
import { FileDown } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import PageHeader from '../../components/shared/PageHeader';
import SummaryCards from '../../components/shared/SummaryCards';
import { colors, typography } from '../../theme/tokens';

/**
 * Reports Page - Restyled Admin Portal
 * 
 * Full-width teal header with analytics dashboard,
 * date range selector, and two charts.
 */

// Sample revenue trend data
const REVENUE_DATA = [
  { date: 'Jan 8', revenue: 3200 },
  { date: 'Jan 9', revenue: 4100 },
  { date: 'Jan 10', revenue: 3800 },
  { date: 'Jan 11', revenue: 4500 },
  { date: 'Jan 12', revenue: 5200 },
  { date: 'Jan 13', revenue: 4800 },
  { date: 'Jan 14', revenue: 5500 },
  { date: 'Jan 15', revenue: 6200 },
];

// Sample orders by status data
const ORDERS_BY_STATUS = [
  { status: 'Pending', count: 23 },
  { status: 'Washing', count: 45 },
  { status: 'Drying', count: 32 },
  { status: 'Completed', count: 38 },
  { status: 'Delivered', count: 18 },
];

export default function ReportsUpdated() {
  const [dateRange, setDateRange] = useState('7');

  // Summary cards config
  const summaryCards = [
    { id: 'revenue', label: 'Revenue', value: '₱45,280' },
    { id: 'orders', label: 'Orders', value: 156 },
    { id: 'avg', label: 'Avg. Order Value', value: '₱290.26' },
    { id: 'growth', label: 'Growth', value: '+12.5%' },
  ];

  const accentColors = {
    revenue: '#1E7E62',
    orders: '#0F5C66',
    avg: '#2B7F8A',
    growth: '#8CC3C9',
  };

  const handleExport = () => {
    console.log('Exporting report...');
  };

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #D3E7EA',
            padding: '8px 12px',
            borderRadius: 0,
          }}
        >
          <p
            style={{
              fontSize: typography.size.label,
              fontWeight: typography.weight.medium,
              color: colors.text,
              marginBottom: '4px',
            }}
          >
            {label}
          </p>
          {payload.map((entry, index) => (
            <p
              key={index}
              style={{
                fontSize: typography.size.label,
                color: entry.color,
              }}
            >
              {entry.name}: {entry.name === 'Revenue' ? `₱${entry.value.toLocaleString()}` : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <AdminLayout unreadCount={3}>
      <PageHeader
        title="Reports"
        subtitle="Analytics and business insights"
        actionLabel="Export Report"
        actionIcon={FileDown}
        onAction={handleExport}
      />

      {/* Date Range Selector */}
      <div style={{ padding: '16px 24px 0' }}>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {['7', '30', '90'].map((days) => (
            <button
              key={days}
              onClick={() => setDateRange(days)}
              style={{
                width: '32px',
                height: '32px',
                backgroundColor: dateRange === days ? '#2B7F8A' : '#FFFFFF',
                color: dateRange === days ? '#FFFFFF' : colors.text,
                border: `1px solid ${dateRange === days ? '#2B7F8A' : '#D3E7EA'}`,
                borderRadius: 0,
                fontSize: typography.size.label,
                fontWeight: typography.weight.medium,
                cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={(e) => {
                if (dateRange !== days) {
                  e.currentTarget.style.backgroundColor = '#F1F8F9';
                }
              }}
              onMouseLeave={(e) => {
                if (dateRange !== days) {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                }
              }}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      <SummaryCards
        cards={summaryCards}
        activeCard={null}
        onCardClick={() => {}}
        accentColors={accentColors}
      />

      {/* Charts Grid */}
      <div
        style={{
          padding: '0 24px 24px',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '24px',
        }}
      >
        {/* Revenue Trend Chart */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            padding: '20px',
          }}
        >
          <h3
            style={{
              fontSize: typography.size.base,
              fontWeight: typography.weight.semibold,
              color: colors.text,
              marginBottom: '16px',
            }}
          >
            Revenue Trend
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={REVENUE_DATA}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2B7F8A" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2B7F8A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3EFF0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: colors.textMuted }}
                tickLine={{ stroke: '#E3EFF0' }}
                axisLine={{ stroke: '#E3EFF0' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: colors.textMuted }}
                tickLine={{ stroke: '#E3EFF0' }}
                axisLine={{ stroke: '#E3EFF0' }}
                tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#2B7F8A"
                strokeWidth={2}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Orders by Status Chart */}
        <div
          style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 0,
            padding: '20px',
          }}
        >
          <h3
            style={{
              fontSize: typography.size.base,
              fontWeight: typography.weight.semibold,
              color: colors.text,
              marginBottom: '16px',
            }}
          >
            Orders by Status
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={ORDERS_BY_STATUS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3EFF0" />
              <XAxis
                dataKey="status"
                tick={{ fontSize: 11, fill: colors.textMuted }}
                tickLine={{ stroke: '#E3EFF0' }}
                axisLine={{ stroke: '#E3EFF0' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: colors.textMuted }}
                tickLine={{ stroke: '#E3EFF0' }}
                axisLine={{ stroke: '#E3EFF0' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="count"
                name="Orders"
                fill="#2B7F8A"
                radius={0}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </AdminLayout>
  );
}
