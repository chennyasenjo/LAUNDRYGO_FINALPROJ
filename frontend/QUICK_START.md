# LaundryGo Design System - Quick Start Guide

Get up and running with the new design system in 5 minutes.

## Installation

Already installed! Dependencies are ready:
- ✅ React 19.3.1
- ✅ Tailwind CSS 3.4.19
- ✅ Recharts 3.11.2
- ✅ Lucide React 1.83.0

## Basic Usage

### 1. Import Shared Components

```jsx
import { 
  Logo, 
  Button, 
  Card, 
  StatusTag, 
  Table 
} from '../components/shared';
```

### 2. Use Layout Wrappers

```jsx
// Customer page
import CustomerLayout from '../components/CustomerLayout';

export default function MyPage() {
  return (
    <CustomerLayout>
      <div style={{ padding: '24px' }}>
        {/* Your content */}
      </div>
    </CustomerLayout>
  );
}

// Admin page
import AdminLayout from '../components/AdminLayout';

export default function MyAdminPage() {
  return (
    <AdminLayout unreadCount={3}>
      {/* Your content */}
    </AdminLayout>
  );
}
```

### 3. Import Design Tokens

```jsx
import { colors, typography, spacing } from '../theme/tokens';

// Use in styles
<div style={{ 
  color: colors.primary,
  fontSize: typography.size.base,
  padding: `${spacing.cardPadding}px`
}}>
```

## Common Components

### Logo

```jsx
<Logo variant="teal" to="/dashboard" />
<Logo variant="light" to="/" /> // for dark backgrounds
```

### Buttons

```jsx
<Button variant="primary">Save</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="ghost">View All</Button>

// With icon
import { Plus } from 'lucide-react';
<Button variant="primary">
  <Plus size={16} strokeWidth={1.5} />
  New Order
</Button>
```

### Cards

```jsx
<Card title="Revenue" action={<Button variant="ghost">View</Button>}>
  <p>Card content here</p>
</Card>

// No padding (for tables)
<Card title="Orders" noPadding>
  <Table columns={columns} data={data} />
</Card>
```

### Status Tags

```jsx
<StatusTag status="Pending Approval" showDot />
<StatusTag status="Completed" />
<StatusTag status="Cancelled" />
```

### KPI Cards

```jsx
<KPICard
  label="Total Revenue"
  value={45280}
  prefix="₱"
  delta={12.5}
/>

<KPICard
  label="Active Orders"
  value={23}
  delta={-2.1}
/>
```

### Tables

```jsx
const columns = [
  { 
    key: 'id', 
    header: 'Order ID',
    render: (id) => <Link to={`/orders/${id}`}>{id}</Link>
  },
  { 
    key: 'amount', 
    header: 'Amount', 
    align: 'right',
    numeric: true,
    render: (amount) => `₱${amount.toFixed(2)}`
  },
  {
    key: 'status',
    header: 'Status',
    render: (status) => <StatusTag status={status} />
  },
];

<Table 
  columns={columns}
  data={orders}
  onRowClick={(row) => navigate(`/orders/${row.id}`)}
/>
```

## Styling Guidelines

### ✅ DO

```jsx
// Use design tokens
import { colors } from '../theme/tokens';
<div style={{ color: colors.primary }}>

// Use shared components
<Logo variant="teal" />
<Button variant="primary">Save</Button>

// Use tabular nums for data
<span style={{ fontVariantNumeric: 'tabular-nums' }}>
  {orderID}
</span>

// Square corners (enforced globally)
<div style={{ borderRadius: 0 }}>
```

### ❌ DON'T

```jsx
// Don't hardcode colors
<div style={{ color: '#1E9FB4' }}> ❌

// Don't re-draw logo
<svg>...</svg> ❌

// Don't use rounded corners
<div className="rounded-lg"> ❌

// Don't use bold in nav/tables
<span className="font-bold"> ❌

// Don't use color alone (add text)
<div className="bg-green-500" /> ❌
```

## Typography Quick Reference

```jsx
// Base text (13px, weight 400)
<p style={{ fontSize: '13px', fontWeight: 400 }}>

// Nav items (13px, weight 500)
<span style={{ fontSize: '13px', fontWeight: 500 }}>

// Labels (12px, weight 500)
<label style={{ fontSize: '12px', fontWeight: 500 }}>

// Headings (14px, weight 600)
<h3 style={{ fontSize: '14px', fontWeight: 600 }}>

// Section labels (11px, weight 500, uppercase)
<div style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase' }}>

// KPI numbers (24px, weight 600)
<div style={{ fontSize: '24px', fontWeight: 600 }}>
```

## Color Quick Reference

```jsx
import { colors } from '../theme/tokens';

// Primary
colors.primary           // #0F5C66
colors.primaryDark       // #092A30
colors.primaryTint       // #E8F3F4

// Backgrounds
colors.pageBg            // #F8FAFA
colors.cardBg            // #FFFFFF
colors.border            // #DCE6E8

// Text
colors.text              // #132326
colors.textMuted         // #5A6F73
colors.textFaint         // #8A9BA0

// Status (use StatusTag component instead)
colors.status.pending.text    // #C58B2A
colors.status.pending.bg      // #FBF3E2
colors.status.completed.text  // #1E7E62
colors.status.completed.bg    // #E6F4EE
```

## Layout Quick Reference

```jsx
import { layout } from '../theme/tokens';

layout.sidebarWidth      // 220
layout.topBarHeight      // 48
layout.logoHeight        // 28
layout.navItemHeight     // 32
layout.tableRowHeight    // 40
```

## Icons (Lucide React)

```jsx
import { Home, User, Settings } from 'lucide-react';

// Standard usage (16px, 1.5px stroke)
<Home size={16} strokeWidth={1.5} aria-hidden="true" />

// In buttons
<Button variant="primary">
  <Plus size={16} strokeWidth={1.5} />
  New Order
</Button>
```

## Charts (Recharts)

```jsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { colors, typography } from '../theme/tokens';

<ResponsiveContainer width="100%" height={240}>
  <LineChart data={data}>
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
        fontVariantNumeric: 'tabular-nums',
      }}
      tickLine={false}
      axisLine={false}
    />
    <Tooltip 
      contentStyle={{
        backgroundColor: colors.cardBg,
        border: `1px solid ${colors.border}`,
        borderRadius: 0,
      }}
    />
    <Line 
      type="monotone"
      dataKey="revenue"
      stroke={colors.primary}
      strokeWidth={2}
      dot={false}
      animationDuration={800}
    />
  </LineChart>
</ResponsiveContainer>
```

## Common Patterns

### Page Layout

```jsx
import AdminLayout from '../components/AdminLayout';
import { Card, Button, Table } from '../components/shared';
import { colors, typography, spacing } from '../theme/tokens';

export default function MyPage() {
  return (
    <AdminLayout unreadCount={3}>
      <div style={{ padding: '24px' }}>
        {/* Page Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{
            fontSize: '20px',
            fontWeight: typography.weight.semibold,
            color: colors.text,
            marginBottom: '4px',
          }}>
            Page Title
          </h1>
          <p style={{ fontSize: typography.size.base, color: colors.textMuted }}>
            Page description
          </p>
        </div>
        
        {/* Content Grid */}
        <div 
          className="grid grid-cols-1 lg:grid-cols-3"
          style={{ gap: `${spacing.cardGap}px` }}
        >
          <Card title="Card 1">Content</Card>
          <Card title="Card 2">Content</Card>
          <Card title="Card 3">Content</Card>
        </div>
      </div>
    </AdminLayout>
  );
}
```

### Form Inputs

```jsx
<div>
  <label 
    htmlFor="email"
    style={{
      display: 'block',
      fontSize: typography.size.label,
      fontWeight: typography.weight.medium,
      color: colors.textMuted,
      marginBottom: '4px',
    }}
  >
    Email Address
  </label>
  <input
    id="email"
    type="email"
    style={{
      width: '100%',
      padding: '8px 12px',
      fontSize: typography.size.base,
      border: `1px solid ${colors.border}`,
      borderRadius: 0,
    }}
  />
</div>
```

### Loading States

```jsx
// Skeleton loader
<div 
  style={{
    width: '100%',
    height: '40px',
    backgroundColor: colors.border,
    animation: 'pulse 2s infinite',
  }}
/>

// Or use a simple text
<div style={{ 
  color: colors.textMuted,
  fontSize: typography.size.base,
  textAlign: 'center',
  padding: '32px',
}}>
  Loading...
</div>
```

### Empty States

```jsx
<div style={{
  textAlign: 'center',
  padding: '48px 24px',
}}>
  <div style={{
    width: '48px',
    height: '48px',
    backgroundColor: colors.primaryTint,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  }}>
    <Package size={24} strokeWidth={1.5} style={{ color: colors.primary }} />
  </div>
  <h3 style={{
    fontSize: typography.size.heading,
    fontWeight: typography.weight.semibold,
    color: colors.text,
    marginBottom: '8px',
  }}>
    No orders yet
  </h3>
  <p style={{
    fontSize: typography.size.base,
    color: colors.textMuted,
    marginBottom: '16px',
  }}>
    Create your first order to get started
  </p>
  <Button variant="primary">Create Order</Button>
</div>
```

## Checklist for New Pages

Before completing a new page:

- [ ] Uses shared layout component (AdminLayout, CustomerLayout, StaffLayout)
- [ ] Uses shared Logo (never re-drawn)
- [ ] Uses shared components (Button, Card, Table, etc.)
- [ ] Imports design tokens (colors, typography, spacing)
- [ ] All corners are square (border-radius: 0)
- [ ] No nav text above 14px
- [ ] No bold (700+) in nav/tables/cards
- [ ] Status uses text + color (StatusTag component)
- [ ] Numbers use tabular-nums
- [ ] No hardcoded colors/spacing
- [ ] Hover states work correctly
- [ ] Focus states visible

## Need Help?

1. **Component API**: Check `/src/components/shared/*.jsx` for props and usage
2. **Design Values**: Check `/src/theme/tokens.js` for all values
3. **Guidelines**: Read `/frontend/DESIGN_SYSTEM.md` for complete reference
4. **Examples**: See `LandingPageNew.jsx` and `DashboardNew.jsx`

## Common Issues

### "My border-radius isn't 0"
- Check global CSS is imported in main.jsx
- Check Tailwind config has borderRadius override
- Remove any `rounded-*` classes

### "Colors don't match design"
- Import from `/src/theme/tokens.js`, don't hardcode
- Use `colors.primary`, not `#1E9FB4`

### "Logo looks different on different pages"
- Always use `<Logo />` component
- Never re-draw or inline SVG
- Same size (28px) everywhere

### "Nav text is too large"
- Max 14px in nav items
- Use 13px weight 500 for nav links
- Check typography.size.base (13px)

### "Table rows not hovering correctly"
- Use `<Table />` component with `onRowClick` prop
- Component handles hover states automatically

## Resources

- **Design System Docs**: `/frontend/DESIGN_SYSTEM.md`
- **Implementation Summary**: `/frontend/RESTYLE_SUMMARY.md`
- **Validation Checklist**: `/frontend/VALIDATION_CHECKLIST.md`
- **Design Tokens**: `/src/theme/tokens.js`
- **Shared Components**: `/src/components/shared/`

---

**Remember**: Consistency through shared components. Never deviate from the design system without updating the core components and documentation.
