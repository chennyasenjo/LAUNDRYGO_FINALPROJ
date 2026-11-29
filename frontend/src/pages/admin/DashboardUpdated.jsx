import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileDown,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import { 
  PageHeader, 
  SummaryCards, 
  Table, 
  TableButton, 
  StatusTag 
} from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Admin Dashboard (Restyled)
 * 
 * Uses shared PageHeader, SummaryCards, and DataTable components.
 * Professional, enterprise-grade design with flat teal palette.
 * Charts use 2px line, 8% area, monotone curve, draws in over 800ms.
 */

// Sample data
const SAMPLE_KPI = [
  { 
    id: 'revenue', 
    label: 'Revenue Today', 
    value: 15280, 
    prefix: '₱', 
    decimals: 2,
    delta: 12.5,
  },
  { 
    id: 'orders', 
    label: 'Orders Today', 
    value: 23, 
    delta: -2.1,
  },
  { 
    id: 'customers', 
    label: 'Active Customers', 
    value: 127,
    delta: 8.3,
  },
  { 
    id: 'pending', 
    label: 'Pending Payments', 
    value: 8,
    delta: null,
  },
];

const SAMPLE_CHART_DATA = [
  { day: 'Mon', revenue: 3200 },
  { day: 'Tue', revenue: 4100 },
  { day: 'Wed', revenue: 3800 },
  { day: 'Thu', revenue: 5200 },
  { day: 'Fri', revenue: 6100 },
  { day: 'Sat', revenue: 7200 },
  { day: 'Sun', revenue: 4500 },
];

const SAMPLE_NEEDS_ATTENTION = [
  {
    id: 'ORD-1236',
    title: 'Order pending approval',
    description: 'Ana Reyes • Wash & Press • ₱157',
    time: '2h ago',
    status: 'Pending',
  },
  {
    id: 'PAY-891',
    title: 'Payment overdue',
    description: 'Carlos Mendoza • ORD-1221 • ₱320',
    time: '5h ago',
    status: 'Overdue',
  },
  {
    id: 'ORD-1198',
    title: 'Ready for pickup',
    description: 'Lisa Garcia • Wash & Fold • ₱182',
    time: '8h ago',
    status: 'Completed',
  },
];

const SAMPLE_RECENT_ORDERS = [
  {
    id: 'ORD-1234',
    customer: 'Maria Santos',
    service: 'Wash & Fold',
    weight: 5.2,
    total: 182,
    status: 'Washing',
    staff: 'Juan D.',
    created: '2024-01-15 09:30',
  },
  {
    id: 'ORD-1235',
    customer: 'John Cruz',
    service: 'Wash & Press',
    weight: 3.5,
    total: 157,
    status: 'Completed',
    staff: 'Maria L.',
    created: '2024-01-15 08:15',
  },
  {
    id: 'ORD-1236',
    customer: 'Ana Reyes',
    service: 'Heavy Laundry',
    weight: 8.0,
    total: 320,
    status: 'Pending',
    staff: '—',
    created: '2024-01-15 10:00',
  },
  {
    id: 'ORD-1237',
    customer: 'Carlos Mendoza',
    service: 'Wash & Fold',
    weight: 4.0,
    total: 140,
    status: 'Drying',
    staff: 'Juan D.',
    created: '2024-01-14 16:45',
  },
  {
    id: 'ORD-1238',
    customer: 'Lisa Garcia',
    service: 'Wash & Press',
    weight: 2.8,
    total: 126,
    status: 'Delivered',
    staff: 'Maria L.',
    created: '2024-01-14 14:20',
  },
];

export default function DashboardUpdated() {
  const [revenueData, setRevenueData] = useState([]);
  
  useEffect(() => {
    // Simulate data loading with animation
    setTimeout(() => {
      setRevenueData(SAMPLE_CHART_DATA);
    }, 100);
  }, []);
  
  const tableColumns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (id) => (
        <Link 
          to={`/admin/orders/${id}`}
          style={{ 
            color: colors.primary,
            fontWeight: typography.weight.medium,
            fontVariantNumeric: 'tabular-nums',
            textDecoration: 'none',
          }}
        >
          {id}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
    },
    {
      key: 'service',
      header: 'Service',
    },
    {
      key: 'weight',
      header: 'Weight',
      align: 'right',
      numeric: true,
      render: (weight) => `${weight.toFixed(1)} kg`,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      numeric: true,
      render: (total) => `₱${total.toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => <StatusTag status={status} showDot />,
    },
    {
      key: 'staff',
      header: 'Staff',
      render: (staff) => (
        <span style={{ fontSize: typography.size.base, color: colors.textMuted }}>
          {staff}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Created',
      render: (created) => (
        <span style={{ fontSize: typography.size.label, color: colors.textMuted }}>
          {created}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
          <TableButton variant="secondary" onClick={() => console.log('View', row.id)}>
            View
          </TableButton>
        </div>
      ),
    },
  ];
  
  return (
    <AdminLayout unreadCount={3}>
      {/* Simple page header like staff - NO PageHeader component */}
      <div style={{ padding: '16px 24px 24px 24px' }}>
        {/* Page Header - same as staff */}
        <div style={{ marginBottom: '16px' }}>
          <h1 
            style={{
              fontSize: '18px',
              fontWeight: typography.weight.semibold,
              letterSpacing: typography.letterSpacing.tight,
              color: colors.text,
              marginBottom: '0px',
            }}
          >
            Dashboard
          </h1>
          <p style={{ fontSize: '12px', color: '#5A6F73', marginTop: '0px' }}>
            Overview of your laundry operations
          </p>
        </div>
        
        {/* KPI Cards with 2px top border - same as staff */}
        <div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
        >
          {SAMPLE_KPI.map((kpi, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: colors.cardBg,
                border: `1px solid ${colors.border}`,
                borderTop: '2px solid #0F5C66',
                padding: `${spacing.cardPadding}px`,
                borderRadius: 0,
              }}
            >
              <div style={{ fontSize: typography.size.label, fontWeight: typography.weight.normal, color: colors.textMuted, marginBottom: '8px' }}>
                {kpi.label}
              </div>
              <div style={{ fontSize: typography.size.kpi, fontWeight: typography.weight.semibold, color: colors.text }}>
                {kpi.prefix}{kpi.value.toLocaleString('en-US', { minimumFractionDigits: kpi.decimals || 0, maximumFractionDigits: kpi.decimals || 0 })}{kpi.suffix}
              </div>
              {kpi.delta != null && (
                <div style={{ fontSize: typography.size.label, color: kpi.delta >= 0 ? '#1E7E62' : '#B42318', marginTop: '4px' }}>
                  {kpi.delta >= 0 ? '+' : ''}{kpi.delta}%
                </div>
              )}
            </div>
          ))}
        </div>
        <div 
          className="grid grid-cols-1 lg:grid-cols-3"
          style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
        >
          {/* Revenue Chart - 2 columns */}
          <div className="lg:col-span-2">
            <div
              style={{
                backgroundColor: colors.cardBg,
                border: `1px solid ${colors.primarySoft}`,
                borderTop: `2px solid ${colors.primaryMid}`,
                borderRadius: 0,
                overflow: 'hidden',
              }}
            >
              {/* Card Header */}
              <div
                style={{
                  padding: '16px',
                  borderBottom: `1px solid ${colors.borderInner}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <h3
                  style={{
                    fontSize: typography.size.heading,
                    fontWeight: typography.weight.medium,
                    color: colors.text,
                  }}
                >
                  Revenue This Week
                </h3>
              </div>
              
              {/* Chart */}
              <div style={{ padding: '16px', height: '280px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={revenueData}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={colors.primary} stopOpacity={0.08} />
                        <stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid 
                      strokeDasharray="4 4" 
                      stroke={colors.borderInner}
                      vertical={false}
                      opacity={0.5}
                    />
                    <XAxis 
                      dataKey="day"
                      stroke={colors.textMuted}
                      style={{ 
                        fontSize: typography.size.label,
                        fontFamily: typography.fontFamily,
                      }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke={colors.textMuted}
                      style={{ 
                        fontSize: typography.size.label,
                        fontFamily: typography.fontFamily,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: colors.cardBg,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 0,
                        fontSize: typography.size.label,
                        padding: '8px 12px',
                      }}
                      formatter={(value) => [`₱${value.toFixed(2)}`, 'Revenue']}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      fill="url(#revenueGradient)"
                      stroke="none"
                      animationDuration={800}
                      animationEasing="ease-out"
                    />
                    <Line 
                      type="monotone"
                      dataKey="revenue"
                      stroke={colors.primary}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: colors.primary }}
                      animationDuration={800}
                      animationEasing="ease-out"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          
          {/* Needs Attention - 1 column */}
          <div>
            <div
              style={{
                backgroundColor: colors.cardBg,
                border: `1px solid ${colors.border}`,
                borderRadius: 0,
                overflow: 'hidden',
              }}
            >
              {/* Card Header */}
              <div
                style={{
                  padding: '16px',
                  borderBottom: `1px solid ${colors.borderInner}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} strokeWidth={1.5} style={{ color: colors.textMuted }} />
                <h3
                  style={{
                    fontSize: typography.size.heading,
                    fontWeight: typography.weight.medium,
                    color: colors.text,
                  }}
                >
                  Needs Attention
                </h3>
              </div>
              
              {/* List */}
              <div>
                {SAMPLE_NEEDS_ATTENTION.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '12px 16px',
                      borderBottom: idx < SAMPLE_NEEDS_ATTENTION.length - 1 ? `1px solid ${colors.borderInner}` : 'none',
                      transition: 'background-color 150ms ease',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = colors.hover.tableRowBg;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <div
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                        }}
                      >
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        {item.time}
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: typography.size.label,
                        color: colors.textMuted,
                        marginBottom: '6px',
                      }}
                    >
                      {item.description}
                    </div>
                    <StatusTag status={item.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Recent Orders Table */}
        <div>
          <div
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: 0,
              overflow: 'hidden',
            }}
          >
            {/* Card Header */}
            <div
              style={{
                padding: '16px',
                borderBottom: `1px solid ${colors.borderInner}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3
                style={{
                  fontSize: typography.size.heading,
                  fontWeight: typography.weight.medium,
                  color: colors.text,
                }}
              >
                Recent Orders
              </h3>
              <Link
                to="/admin/orders"
                style={{
                  fontSize: typography.size.base,
                  fontWeight: typography.weight.medium,
                  color: colors.primary,
                  textDecoration: 'none',
                }}
              >
                View All →
              </Link>
            </div>
            
            {/* Table */}
            <div>
              <Table 
                columns={tableColumns}
                data={SAMPLE_RECENT_ORDERS}
                onRowClick={(row) => console.log('Navigate to', `/admin/orders/${row.id}`)}
              />
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
