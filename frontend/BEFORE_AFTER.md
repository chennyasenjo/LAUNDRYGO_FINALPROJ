# LaundryGo UI Restyle — Before & After Comparison

Visual comparison of key design changes.

---

## 🎨 Color Palette

### Before
```
Primary Colors:
- Teal 50: #DFF4F8
- Teal 100: #C4EBF1
- Teal 200: #9FE0EB
- Teal 300: #6DD0DF
- Teal 400: #3BB9CC
- Teal 500: #1E9FB4 ⭐ Primary
- Teal 600: #178CA0
- Teal 700: #126D7E
- Teal 800: #0E5460
- Teal 900: #0A3B42

Multiple accent colors, gradients, saturated cyan/orange
```

### After
```
Primary Colors:
- Primary: #0F5C66 ⭐ Only accent color
- Primary Dark: #092A30 (dark nav/hero)
- Primary Tint: #E8F3F4 (hover/selected)

Backgrounds:
- Page: #F8FAFA
- Card: #FFFFFF
- Border: #DCE6E8

Text:
- Text: #132326
- Text Muted: #5A6F73
- Text Faint: #8A9BA0

Status (always with text):
- Pending: #C58B2A on #FBF3E2
- Completed: #1E7E62 on #E6F4EE
- Cancelled: #B42318 on #FDECEA
- Draft: #5A6F73 on #F1F4F5

❌ Removed: Saturated cyan, bright orange, gradients
```

**Impact**: More professional, less colorful, single teal accent only.

---

## 📐 Shape & Corners

### Before
```css
/* Various border-radius values */
.card { border-radius: 0.75rem; }      /* 12px */
.button { border-radius: 0.5rem; }     /* 8px */
.badge { border-radius: 9999px; }      /* pill */
.avatar { border-radius: 50%; }        /* circle */
.nav-item { border-radius: 0.75rem; }  /* 12px */
```

### After
```css
/* Border radius is 0 everywhere (strict) */
* { border-radius: 0 !important; }

.card { border-radius: 0; }
.button { border-radius: 0; }
.badge { border-radius: 0; }           /* square */
.avatar { border-radius: 0; }          /* square */
.nav-item { border-radius: 0; }        /* square */
.logo-tile { border-radius: 0; }       /* square */
```

**Impact**: All elements now have sharp, square corners. Separation via borders and spacing.

---

## 🔤 Typography

### Before
```css
Font Family: Inter + fallback
Base Size: 14px
Weights: 400, 500, 600, 700, 800

Nav items: 14px, font-bold (700)
Table headers: 12px, font-semibold (600)
Card titles: 18px, font-extrabold (800)
Body text: 14px, font-normal (400)
Labels: 12px, font-semibold (600)
```

### After
```css
Font Family: Inter only (strict)
Base Size: 13px
Weights: 400, 500, 600 (max 3)

Nav items: 13px, weight 500 (not bold)
Table headers: 12px, weight 500
Card titles: 14px, weight 600
Body text: 13px, weight 400
Labels: 12px, weight 500
Section labels: 11px, weight 500, uppercase
KPI numbers: 24px, weight 600
```

**Impact**: Smaller, lighter text. No bold (700+) in nav, tables, or cards. Max 14px in navigation.

---

## 📏 Layout & Spacing

### Before
```css
Sidebar: 240px width
Nav items: 48px height, 16px padding
Card padding: 24px
Table rows: 48px height
Logo: Various sizes (30-40px)
Logout: Red button with icon
```

### After
```css
Sidebar: 220px width (fixed, never wider)
Nav items: 32px height, 12px padding
Card padding: 16px
Table rows: 40px height
Logo: 28px height (fixed everywhere)
Logout: Ghost button (not red)
```

**Impact**: More compact, information-dense. Consistent measurements across all portals.

---

## 🏗️ Component Architecture

### Before
```jsx
// Custom components per page
<div className="logo">
  <svg>...</svg> {/* Re-drawn each time */}
</div>

// Custom sidebar per portal
<aside className="sidebar customer-sidebar">
  {/* Custom markup */}
</aside>

// Custom logout per page
<button className="logout-btn text-red-600">
  Logout
</button>
```

### After
```jsx
// Shared components enforced
import { Logo, Sidebar, LogoutButton } from '../components/shared';

<Logo variant="teal" to="/dashboard" />

<Sidebar 
  navGroups={NAV_GROUPS}
  role="CUSTOMER"
  unreadCount={3}
/>

<LogoutButton fullWidth />
```

**Impact**: Consistency enforced through shared components. Same logo, sidebar, logout everywhere.

---

## 🎴 Cards

### Before
```jsx
<div className="bg-white rounded-xl shadow-lg p-6">
  <h3 className="text-lg font-bold mb-4">Title</h3>
  <p>Content</p>
</div>
```

### After
```jsx
import { Card } from '../components/shared';

<Card title="Title">
  <p>Content</p>
</Card>

// Renders as:
<div style={{
  backgroundColor: '#FFFFFF',
  border: '1px solid #DCE6E8',
  borderRadius: 0,
  padding: '16px',
}}>
  <div style={{ fontSize: '14px', fontWeight: 500 }}>Title</div>
  <div style={{ padding: '16px' }}>
    <p>Content</p>
  </div>
</div>
```

**Impact**: Flatter, slimmer, square. 1px border instead of shadow.

---

## 🔘 Buttons

### Before
```jsx
<button className="bg-teal-500 hover:bg-teal-600 text-white font-bold py-3 px-6 rounded-lg shadow-md">
  Save
</button>

<button className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-full">
  <LogOut /> Logout
</button>
```

### After
```jsx
import { Button } from '../components/shared';

<Button variant="primary">Save</Button>
// Square, 32px high, #0F5C66 background, weight 500

<Button variant="secondary">Cancel</Button>
// Square, white with 1px border

<Button variant="ghost">View All</Button>
// Transparent, hover to #E8F3F4

<LogoutButton />
// Ghost style, not red
```

**Impact**: Square corners, no shadows, consistent sizing. Logout is ghost (not red).

---

## 🏷️ Status Tags

### Before
```jsx
<span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-yellow-200 text-yellow-800">
  <span className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></span>
  Pending
</span>
```

### After
```jsx
import { StatusTag } from '../components/shared';

<StatusTag status="Pending Approval" showDot />

// Renders as:
<div style={{
  backgroundColor: '#FBF3E2',
  color: '#C58B2A',
  borderRadius: 0,
  padding: '4px 8px',
}}>
  <div style={{ width: '6px', height: '6px', backgroundColor: '#C58B2A' }} />
  <span>Pending Approval</span>
</div>
```

**Impact**: Square corners, square dot, text + color together (never color alone).

---

## 📊 Tables

### Before
```jsx
<table className="min-w-full divide-y divide-gray-200">
  <thead className="bg-gray-50">
    <tr>
      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider rounded-tl-lg">
        Order ID
      </th>
      {/* ... */}
    </tr>
  </thead>
  <tbody className="bg-white divide-y divide-gray-200">
    <tr className="hover:bg-gray-50">
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        ORD-1234
      </td>
      {/* ... */}
    </tr>
  </tbody>
</table>
```

### After
```jsx
import { Table } from '../components/shared';

<Table 
  columns={[
    { key: 'id', header: 'Order ID', render: (id) => <Link>{id}</Link> },
    { key: 'amount', header: 'Amount', align: 'right', numeric: true },
  ]}
  data={orders}
  onRowClick={(row) => navigate(`/orders/${row.id}`)}
/>

// Renders:
// - Rows: 40px high (was 64px)
// - Header: 12px weight 500 (was bold)
// - Square corners (was rounded)
// - Hover: #F3F8F8 bg + 2px left inset border #0F5C66
```

**Impact**: Slimmer rows, square corners, left-align text, right-align numbers, 2px hover indicator.

---

## 📈 Charts

### Before
```jsx
<LineChart>
  <Line 
    type="monotone"
    dataKey="revenue"
    stroke="#1E9FB4"
    strokeWidth={3}
    dot={{ r: 4 }}
    fill="url(#gradient)"
  />
</LineChart>
```

### After
```jsx
<LineChart>
  <Line 
    type="monotone"
    dataKey="revenue"
    stroke="#0F5C66"
    strokeWidth={2}
    dot={false}
    animationDuration={800}
    animationEasing="ease-out"
  />
</LineChart>
```

**Impact**: Thinner line (2px), no dots, no gradient fill, draws in over 800ms.

---

## 🔢 KPI Cards

### Before
```jsx
<div className="bg-gradient-to-br from-teal-400 to-teal-600 rounded-2xl p-6 shadow-xl">
  <div className="text-white text-sm font-semibold mb-2">Total Revenue</div>
  <div className="text-white text-4xl font-extrabold">₱45,280</div>
  <div className="text-teal-100 text-xs mt-2">+12.5% vs last week</div>
</div>
```

### After
```jsx
import { KPICard } from '../components/shared';

<KPICard
  label="Total Revenue"
  value={45280}
  prefix="₱"
  delta={12.5}
/>

// Renders:
// - White background, 1px border #DCE6E8
// - Square corners (no border-radius)
// - Label: 12px muted (#5A6F73)
// - Value: 24px weight 600, animates from 0
// - Delta: square chip (+12.5% green)
// - No gradient, no heavy shadow
```

**Impact**: Flat white card, square delta chip, animated count-up, no gradient.

---

## 🧭 Navigation

### Before
```jsx
<aside className="w-60 bg-white border-r border-gray-200">
  <div className="p-6">
    {/* Logo with gradient */}
    <div className="flex items-center gap-3 mb-8">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600">
        {/* Icon */}
      </div>
      <span className="text-lg font-extrabold text-teal-600">LaundryGo</span>
    </div>
    
    {/* Nav items */}
    <nav>
      <button className="rounded-xl px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50">
        <Home className="w-5 h-5" />
        <span>Home</span>
      </button>
    </nav>
    
    {/* Logout */}
    <button className="rounded-xl px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50">
      <LogOut className="w-5 h-5" />
      <span>Logout</span>
    </button>
  </div>
</aside>
```

### After
```jsx
import { Sidebar } from '../components/shared';

<Sidebar 
  navGroups={[
    {
      label: 'Menu',
      items: [
        { to: '/dashboard', label: 'Home', icon: Home },
        // ...
      ],
    },
  ]}
  unreadCount={3}
/>

// Renders:
// - Width: 220px (was 240px)
// - Logo: 28px square tile, no gradient
// - Nav items: 32px high, square, 13px weight 500
// - Active: #E8F3F4 bg, 2px left border #0F5C66
// - Logout: ghost style (not red), bottom-pinned
```

**Impact**: Narrower (220px), square items, lighter text (weight 500), ghost logout (not red).

---

## 🏠 Landing Page

### Before
```jsx
<section className="relative">
  <div className="absolute inset-0 bg-gradient-to-br from-teal-500 via-teal-600 to-blue-700" />
  <img src="hero.jpg" className="w-full h-screen object-cover opacity-50 rounded-3xl" />
  <div className="relative z-10 text-center py-32">
    <h1 className="text-6xl font-extrabold text-white drop-shadow-2xl">
      Welcome to LaundryGo
    </h1>
    <p className="text-2xl text-white mt-6">
      Your laundry, our priority
    </p>
  </div>
</section>
```

### After
```jsx
<section style={{ backgroundColor: '#F8FAFA' }}>
  <div className="max-w-7xl mx-auto px-4 py-16">
    <div className="grid md:grid-cols-2 gap-8">
      {/* Left: Value Proposition */}
      <div>
        <h1 style={{ fontSize: '32px', fontWeight: 600 }}>
          Professional Laundry Service
        </h1>
        <p style={{ fontSize: '16px', color: '#5A6F73' }}>
          Quality laundry care with transparent pricing.
        </p>
        {/* Features with icons */}
      </div>
      
      {/* Right: Pickup Scheduler Card */}
      <Card title="Schedule Pickup">
        {/* Address, service, date/time */}
      </Card>
    </div>
  </div>
</section>
```

**Impact**: Clean flat hero (no banner image), value prop left, scheduler right, no gradients.

---

## 📱 Mobile Navigation

### Before
```jsx
<nav className="fixed bottom-0 bg-white border-t shadow-lg rounded-t-3xl">
  <div className="flex justify-around h-16">
    <button className="flex flex-col items-center rounded-lg px-3 py-2">
      <Home className="w-5 h-5" />
      <span className="text-xs font-semibold">Home</span>
    </button>
  </div>
</nav>
```

### After
```jsx
<nav style={{ 
  position: 'fixed',
  bottom: 0,
  borderTop: '1px solid #DCE6E8',
  backgroundColor: '#FFFFFF',
  borderRadius: 0,
}}>
  <div style={{ display: 'flex', justifyContent: 'space-around', height: '64px' }}>
    <a style={{ /* square, no rounded */ }}>
      <Home size={20} strokeWidth={1.5} />
      <span style={{ fontSize: '10px', fontWeight: 500 }}>Home</span>
    </a>
  </div>
</nav>
```

**Impact**: Square items (no rounded), 64px height, 1px top border (no heavy shadow).

---

## Summary of Changes

| Aspect | Before | After |
|--------|--------|-------|
| **Border Radius** | Various (8-12px, pills, circles) | **0 everywhere** ✅ |
| **Colors** | Multiple accents, gradients | Single teal (#0F5C66) |
| **Typography** | 14px base, bold (700+) | 13px base, max 600 |
| **Sidebar** | 240px, rounded items | 220px, square items |
| **Logo** | Various sizes, gradients | 28px fixed, square tile |
| **Logout** | Red button | Ghost (not red) |
| **Cards** | 24px padding, shadows | 16px padding, 1px border |
| **Tables** | 48px rows, rounded | 40px rows, square |
| **Status** | Pills, color-only | Square tags, text + color |
| **Shadows** | Heavy (shadow-lg, shadow-xl) | Minimal (0 1px 2px) |
| **Motion** | Bouncy, scale on hover | Restrained, 150ms ease |

---

## Philosophy Shift

### Before
**Playful, colorful, friendly**
- Multiple accent colors (cyan, teal, orange)
- Rounded corners, pills, circles
- Heavy shadows, gradients
- Generous spacing, large text
- Bouncy animations

### After
**Professional, enterprise-grade, calm**
- Single teal accent (#0F5C66)
- Sharp corners everywhere (strict)
- Flat design, 1px borders
- Compact spacing, slim text
- Restrained transitions

**Similar to**: Linear, Stripe Dashboard, Vercel, Supabase, Figma

---

## Visual Checklist

When comparing before/after in the browser:

- [ ] All corners are square (no border-radius)
- [ ] Logo is 28px height everywhere
- [ ] Sidebar is 220px width
- [ ] Nav items are 32px high, 13px text, weight 500
- [ ] No text above 14px in nav
- [ ] No bold (700+) in nav, tables, cards
- [ ] Status tags are square with text + color
- [ ] Tables have 40px rows, square corners
- [ ] Cards have 1px border, no heavy shadows
- [ ] Buttons are square, no shadows
- [ ] KPI cards have square delta chips
- [ ] Logout is ghost style (not red)
- [ ] Only teal accent (#0F5C66), no off-palette colors

---

**Key Takeaway**: The restyle shifts from playful/colorful to professional/calm, with **square corners everywhere** as the most visible change.
