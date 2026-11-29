import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Users, 
  Package, 
  DollarSign,
  Clock,
  ChevronRight 
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import { KPICard, Card, Table, StatusTag, Button } from '../../components/shared';
import { colors, typography, spacing } from '../../theme/tokens';

/**
 * Admin Dashboard (New Design)
 * 
 * Slim sidebar, #F8FAFA workspace, flat KPI cards with 1px borders,
 * tabular order queue with quick-action status toggles.
 * 
 * Charts: thin 2px line, light area fill, minimal gridlines
 * Animation: line draws in over ~800ms on load
 */

// Sample data
const SAMPLE_KPI = {
  totalRevenue: 45280,
  revenueDelta: 12.5,
  activeOrders: 23,
  ordersDelta: -2.1,
  completedToday: 15,
  completedDelta: 8.3,
  avgTurnaround: 26,
  turnaroundDelta: -5.2,
};

const SAMPLE_CHART_DATA = [
  { day: 'Mon', revenue: 3200 },
  { day: 'Tue', revenue: 4100 },
  { day: 'Wed', revenue: 3800 },
  { day: 'Thu', revenue: 5200 },
  { day: 'Fri', revenue: 6100 },
  { day: 'Sat', revenue: 7200 },
  { day: 'Sun', revenue: 4500 },
];

const SAMPLE_RECENT_ORDERS = [
  {
    id: 'ORD-1234',
    customer: 'Maria Santos',
    service: 'Wash & Fold',
    weight: 5.2,
    amount: 182,
    status: 'Washing',
    created: '2024-01-15 09:30',
  },
  {
    id: 'ORD-1235',
    customer: 'John Cruz',
    service: 'Wash & Press',
    weight: 3.5,
    amount: 157,
    status: 'Ready for Pickup',
    created: '2024-01-15 08:15',
  },
  {
    id: 'ORD-1236',
    customer: 'Ana Reyes',
    service: 'Heavy Laundry',
    weight: 8.0,
    amount: 320,
    status: 'Pending Approval',
    created: '2024-01-15 10:00',
  },
  {
    id: 'ORD-1237',
    customer: 'Carlos Mendoza',
    service: 'Wash & Fold',
    weight: 4.0,
    amount: 140,
    status: 'Drying',
    created: '2024-01-14 16:45',
  },
  {
    id: 'ORD-1238',
    customer: 'Lisa Garcia',
    service: 'Wash & Press',
    weight: 2.8,
    amount: 126,
    status: 'Completed',
    created: '2024-01-14 14:20',
  },
];

export default function DashboardNew() {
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
      key: 'amount',
      header: 'Amount',
      align: 'right',
      numeric: true,
      render: (amount) => `₱${amount.toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => <StatusTag status={status} showDot />,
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
  ];
  
  return (
    <AdminLayout unreadCount={3}>
      <div style={{ padding: '24px' }}>
        {/* Page Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 
            style={{
              fontSize: '20px',
              fontWeight: typography.weight.semibold,
              letterSpacing: typography.letterSpacing.tight,
              color: colors.text,
              marginBottom: '4px',
            }}
          >
            Dashboard
          </h1>
          <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
            Overview of your laundry operations
          </p>
        </div>
        
        {/* KPI Cards */}
        <div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          style={{ gap: `${spacing.cardGap}px`, marginBottom: '24px' }}
        >
          <KPICard
            label="Total Revenue"
            value={SAMPLE_KPI.totalRevenue}
            prefix="₱"
            delta={SAMPLE_KPI.revenueDelta}
          />
          <KPICard
            label="Active Orders"
            value={SAMPLE_KPI.activeOrders}
            delta={SAMPLE_KPI.ordersDelta}
          />
          <KPICard
            label="Completed Today"
            value={SAMPLE_KPI.completedToday}
            delta={SAMPLE_KPI.completedDelta}
          />
          <KPICard
            label="Avg Turnaround"
            value={SAMPLE_KPI.avgTurnaround}
            suffix=" hrs"
            delta={SAMPLE_KPI.turnaroundDelta}
          />
        </div>
        
        {/* Charts & Tables Grid */}
        <div 
          className="grid grid-cols-1 lg:grid-cols-3"
          style={{ gap: `${spacing.cardGap}px` }}
        >
          {/* Revenue Chart - 2 columns */}
          <div className="lg:col-span-2">
            <Card 
              title="Revenue (Last 7 Days)"
              action={
                <Link to="/admin/reports">
                  <Button variant="ghost" size="sm">
                    View Reports
                    <ChevronRight size={16} strokeWidth={1.5} />
                  </Button>
                </Link>
              }
            >
              <div style={{ height: '240px', marginTop: '16px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueData}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={colors.border}
                      vertical={false}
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
                      }}
                      formatter={(value) => [`₱${value.toFixed(2)}`, 'Revenue']}
                    />
                    <Line 
                      type="monotone"
                      dataKey="revenue"
                      stroke={colors.primary}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      animationDuration={800}
                      animationEasing="ease-out"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
          
          {/* Quick Stats - 1 column */}
          <div>
            <Card title="Quick Stats">
              <div className="space-y-4" style={{ marginTop: '16px' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      style={{
                        width: '32px',
                        height: '32px',
                        backgroundColor: colors.primaryTint,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <TrendingUp 
                        size={16} 
                        strokeWidth={1.5}
                        style={{ color: colors.primary }}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <div 
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                        }}
                      >
                        Revenue Growth
                      </div>
                      <div 
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        vs last week
                      </div>
                    </div>
                  </div>
                  <div 
                    style={{
                      fontSize: '16px',
                      fontWeight: typography.weight.semibold,
                      color: colors.status.completed.text,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    +12.5%
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      style={{
                        width: '32px',
                        height: '32px',
                        backgroundColor: colors.primaryTint,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Users 
                        size={16} 
                        strokeWidth={1.5}
                        style={{ color: colors.primary }}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <div 
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                        }}
                      >
                        Active Customers
                      </div>
                      <div 
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        this month
                      </div>
                    </div>
                  </div>
                  <div 
                    style={{
                      fontSize: '16px',
                      fontWeight: typography.weight.semibold,
                      color: colors.text,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    127
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      style={{
                        width: '32px',
                        height: '32px',
                        backgroundColor: colors.primaryTint,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Clock 
                        size={16} 
                        strokeWidth={1.5}
                        style={{ color: colors.primary }}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <div 
                        style={{
                          fontSize: typography.size.base,
                          fontWeight: typography.weight.medium,
                          color: colors.text,
                        }}
                      >
                        Avg Turnaround
                      </div>
                      <div 
                        style={{
                          fontSize: typography.size.label,
                          color: colors.textMuted,
                        }}
                      >
                        this week
                      </div>
                    </div>
                  </div>
                  <div 
                    style={{
                      fontSize: '16px',
                      fontWeight: typography.weight.semibold,
                      color: colors.text,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    26 hrs
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
        
        {/* Recent Orders Table */}
        <div style={{ marginTop: '24px' }}>
          <Card 
            title="Recent Orders"
            action={
              <Link to="/admin/orders">
                <Button variant="ghost" size="sm">
                  View All
                  <ChevronRight size={16} strokeWidth={1.5} />
                </Button>
              </Link>
            }
          >
            <div style={{ marginTop: '16px' }}>
              <Table 
                columns={tableColumns}
                data={SAMPLE_RECENT_ORDERS}
                onRowClick={(row) => console.log('Navigate to', `/admin/orders/${row.id}`)}
              />
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
