# LaundryGo Design System

Professional, enterprise-grade, calm aesthetic. Flat, structured, slim, information-dense.

## Overview

This design system provides a consistent visual language across all LaundryGo portals (customer, admin, staff). The system prioritizes clarity, density, and professionalism over decorative elements.

## Core Principles

1. **Square corners everywhere** — Border radius is 0 for all elements (strict requirement)
2. **Information-dense** — Slim padding, compact components, efficient use of space
3. **Minimal color palette** — Teal accent only, muted grays, transparent status colors
4. **Typography hierarchy** — Base 13px, Inter font only, max 3 weights (400/500/600)
5. **Restrained motion** — 150ms transitions, purposeful animations only
6. **Flat design** — No gradients, no glassmorphism, no heavy shadows

## Design Tokens

All design values are centralized in `/src/theme/tokens.js`. Never hardcode values in components.

### Colors

#### Primary Palette
- **Primary**: `#0F5C66` — primary buttons, active nav, links
- **Primary Dark**: `#092A30` — dark nav/hero backgrounds
- **Primary Tint**: `#E8F3F4` — hover states, selected items
- **Page Background**: `#F8FAFA` — main workspace background
- **Card Background**: `#FFFFFF` — card and panel surfaces
- **Border**: `#DCE6E8` — 1px borders everywhere

#### Text Hierarchy
- **Text**: `#132326` — primary text
- **Text Muted**: `#5A6F73` — labels, secondary text
- **Text Faint**: `#8A9BA0` — section labels, disabled text

#### Status Colors
Always use text + color together (never color alone):
- **Pending / In Progress**: `#C58B2A` on `#FBF3E2`
- **Completed / Delivered**: `#1E7E62` on `#E6F4EE`
- **Cancelled / Error**: `#B42318` on `#FDECEA`
- **Draft / Inactive**: `#5A6F73` on `#F1F4F5`

**Remove**: Saturated cyan, bright orange, any off-palette colors.

### Typography

#### Font Family
- **Inter only** — `'Inter', system-ui, -apple-system, sans-serif`
- Import from Google Fonts: weights 400, 500, 600

#### Font Sizes
- **Base**: 13px — body text, nav items
- **Label**: 12px — form labels, table headers
- **Heading**: 14px — card titles, nothing larger in nav
- **Section**: 11px — uppercase section labels
- **KPI**: 24px — large metric numbers

#### Font Weights
- **Normal**: 400 — body text
- **Medium**: 500 — nav items, buttons, labels
- **Semibold**: 600 — headings, KPI numbers

**Never use**: 700+ (bold), anywhere in nav, tables, or cards.

#### Letter Spacing
- **Tight**: `-0.01em` — headings
- **Section**: `0.02em` max — section labels

#### Special
- **Tabular nums** — for all numbers in tables, KPIs, prices, order IDs

### Shape

#### Border Radius
**Strict requirement**: Border radius is **0 everywhere**.

Override Tailwind scale in `tailwind.config.js`:
```js
borderRadius: {
  'none': '0',
  'DEFAULT': '0',
  // ... all values set to 0
}
```

Add global CSS rule:
```css
* { border-radius: 0 !important; }
```

This applies to: cards, tables, inputs, buttons, dropdowns, tooltips, modals, tabs, tags, badges, navigation items, logo tile, skeleton loaders, chart containers, user avatar.

#### Borders
- **Default**: 1px solid `#DCE6E8`
- **Focus**: 2px solid `#0F5C66` with 2px offset
- **Active nav**: 2px left border `#0F5C66`

### Shadows

Minimal or none. Maximum: `0 1px 2px rgba(0, 0, 0, 0.04)`

### Layout

#### Sidebar
- **Width**: 220px fixed (never wider)
- **Padding**: 12px
- **Item height**: 32px
- **Item padding**: 12px horizontal
- **Item gap**: 2px between items
- **Section margin**: 16px top, 4px bottom

#### Top Bar
- **Height**: 48px

#### Logo
- **Height**: 28px (width auto, maintains aspect ratio)
- **Padding**: 16px left
- **Logo tile**: square

#### Tables
- **Row height**: 40px
- **Header height**: 40px

## Components

### Logo (`<Logo />`)

**Single component** used everywhere. Never re-draw or inline.

```jsx
import { Logo } from '../components/shared';

<Logo variant="teal" to="/dashboard" />
<Logo variant="light" to="/" /> // for dark backgrounds
```

**Identical across all portals**: customer, admin, staff, auth, landing, error pages.
Same size (28px height), same position (left-aligned, 16px padding).

### LogoutButton (`<LogoutButton />`)

**Single component** used everywhere. Never re-create per page.

```jsx
import { LogoutButton } from '../components/shared';

<LogoutButton fullWidth onLogout={handleLogout} />
<LogoutButton variant="dark" /> // for dark surfaces
```

**Style**: Ghost (no background), 32px high, 13px text weight 500, 16px icon, color `#5A6F73`.
**Hover**: background `#E8F3F4`, text/icon `#0F5C66`, border 1px `#DCE6E8`.

### Sidebar (`<Sidebar />`)

Unified sidebar for all portals. Pass nav groups as props.

```jsx
import { Sidebar } from '../components/shared';

<Sidebar 
  navGroups={NAV_GROUPS}
  role="ADMIN"
  unreadCount={3}
  variant="light"
  onLogout={handleLogout}
/>
```

**Nav items**: 
- 32px high, 12px padding, 2px gap
- 13px text, weight 500, color `#5A6F73`
- Icons: 16px, 1.5px stroke, 10px gap before label
- Active: background `#E8F3F4`, text `#0F5C66`, 2px left border

**Section labels**: 11px, weight 500, color `#8A9BA0`, uppercase, letter-spacing 0.02em max.

**Notification badge**: square 16px, `#0F5C66` background, white 11px text.

### Navbar (`<Navbar />`)

Shared navbar for every portal.

```jsx
import { Navbar } from '../components/shared';

<Navbar 
  navItems={[{ to: '/about', label: 'About' }]}
  showSearch
  showNotifications
  showUserMenu
  unreadCount={2}
  userName="John Doe"
  variant="light"
  onLogout={handleLogout}
/>
```

**Height**: 48px. **Link font**: 13px, weight 500, color `#5A6F73`.
**Active link**: color `#0F5C66`, 2px bottom border.

### Button (`<Button />`)

```jsx
import { Button } from '../components/shared';

<Button variant="primary">Save</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="ghost">View All</Button>
```

**Variants**:
- **Primary**: solid `#0F5C66`, white text
- **Secondary**: white with border, text color
- **Ghost**: no border, no background, hover to tint

**Sizes**: sm (28px), default (32px), lg (40px). All square corners.

### Card (`<Card />`)

```jsx
import { Card } from '../components/shared';

<Card title="Revenue" action={<Button variant="ghost">View</Button>}>
  {children}
</Card>
```

**Style**: Flat white, 1px border `#DCE6E8`, 16px padding, square corners.
**Title row**: 14px weight 500, optional action on right.

### StatusTag (`<StatusTag />`)

```jsx
import { StatusTag } from '../components/shared';

<StatusTag status="Pending Approval" showDot />
<StatusTag status="Completed" />
```

Square tag with text + color (never color alone). Optional 6px square dot.

### KPICard (`<KPICard />`)

```jsx
import { KPICard } from '../components/shared';

<KPICard
  label="Total Revenue"
  value={45280}
  prefix="₱"
  delta={12.5}
  sparklineData={[...]}
/>
```

**Features**:
- Small muted label (12px)
- Large number (24px, weight 600) that counts up from 0 (600-800ms ease-out)
- Optional square delta chip (+4.2% green / -1.1% red)
- Optional tiny sparkline

### Table (`<Table />`)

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
```

**Style**: 
- Slim rows (40px), 1px bottom border, no zebra stripes
- Header: 12px weight 500, muted gray, light background `#F9FAFB`
- Hover: background `#F3F8F8`, 2px left inset border `#0F5C66`
- Left-align text, right-align numbers (use `numeric: true`)

## Charts (Recharts)

```jsx
<LineChart data={data}>
  <CartesianGrid 
    strokeDasharray="3 3" 
    stroke="#DCE6E8"
    vertical={false}
  />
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

**Style**:
- Line: 2px thin, `#0F5C66`
- Area: 8% opacity at most
- Grid: horizontal only, light dashed, muted color
- Animation: draw in over ~800ms on load
- Tooltip: white, 1px border, square
- Bar charts: square tops (no rounded caps)

## Motion & Animation

### Transitions
- **Hover/focus**: 150ms ease
- **Dropdowns**: 200ms ease
- **Page content**: fade in with 4px upward slide
- **Card stagger**: 40ms delay per card

### KPI Count-Up
Numbers animate from 0 to target value over 600-800ms with ease-out cubic.

### Chart Draw-In
Lines/bars draw in left to right over ~800ms.

### Respect Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  * { transition-duration: 0.01ms !important; }
}
```

## Accessibility

- **Focus rings**: 2px solid `#0F5C66`, 2px offset, square
- **Color + text**: Never rely on color alone (use text labels with status)
- **Tabular nums**: For all data (order IDs, prices, weights, KPIs)
- **ARIA labels**: For icons, badges, interactive elements
- **Semantic HTML**: Use proper heading hierarchy, `<nav>`, `<main>`, `<button>`

## Hover States

**Nav items & ghost buttons**: 
- Background: `#E8F3F4`
- Text/icon: `#0F5C66`

**Table rows**:
- Background: `#F3F8F8`
- Left inset border: 2px `#0F5C66`

**Clickable cards**:
- Border: `#DCE6E8` → `#0F5C66` (no movement, reserve space with transparent border)

**No scale, no lift, no glow, no shadows, no bouncing.**

## Usage Guidelines

### DO
✅ Use shared components (`Logo`, `Sidebar`, `Navbar`, `LogoutButton`)  
✅ Import design tokens from `/src/theme/tokens.js`  
✅ Keep corners square (border-radius: 0 everywhere)  
✅ Use tabular-nums for all data  
✅ Left-align text, right-align numbers  
✅ Use status colors with text labels  
✅ Keep nav text ≤ 14px, weight ≤ 500  

### DON'T
❌ Re-draw logo, duplicate sidebar, or inline logout markup  
❌ Use rounded corners, pills, circles (strict requirement)  
❌ Use gradients, glassmorphism, heavy shadows, emoji icons  
❌ Use bold (700+) in nav, tables, or cards  
❌ Use color alone for status (always include text)  
❌ Override design tokens at the page level  
❌ Add saturated colors outside the palette  

## File Structure

```
frontend/src/
├── theme/
│   └── tokens.js          # All design tokens
├── components/
│   └── shared/
│       ├── Logo.jsx
│       ├── LogoutButton.jsx
│       ├── Sidebar.jsx
│       ├── Navbar.jsx
│       ├── Button.jsx
│       ├── Card.jsx
│       ├── StatusTag.jsx
│       ├── KPICard.jsx
│       ├── Table.jsx
│       └── index.js       # Export all
├── styles/
│   └── design-system.css  # Base styles, CSS variables
└── pages/
    ├── LandingPageNew.jsx
    ├── admin/
    │   └── DashboardNew.jsx
    └── ...
```

## Verification Checklist

Before completing a page:

- [ ] Uses shared `<Logo />` (never re-drawn)
- [ ] Uses shared `<Sidebar />` or `<Navbar />`
- [ ] Uses shared `<LogoutButton />` (never duplicated)
- [ ] All corners are square (border-radius: 0)
- [ ] No nav text above 14px
- [ ] No bold (700+) in nav, tables, cards
- [ ] No gradients, glassmorphism, or heavy shadows
- [ ] Status colors include text labels (not color alone)
- [ ] Numbers use tabular-nums
- [ ] Design tokens imported from `/src/theme/tokens.js`
- [ ] No hardcoded colors, sizes, or spacing

## Search & Remove

Before final commit, search for and remove/neutralize:

```bash
# Search for violations
grep -r "rounded" src/
grep -r "border-radius" src/
grep -r "gradient" src/
grep -r "shadow-lg" src/
grep -r "text-base" src/ # should be text-sm (13px)
grep -r "text-lg" src/   # max 14px in nav
grep -r "font-bold" src/
grep -r "font-semibold" src/ # only in headings/KPIs
grep -r "uppercase" src/ # only section labels
```

## Migration Path

For existing pages:

1. Wrap with `<AdminLayout>`, `<CustomerLayout>`, or `<StaffLayout>`
2. Replace custom nav/logo/logout with shared components
3. Replace cards with `<Card />`
4. Replace status badges with `<StatusTag />`
5. Replace tables with `<Table />`
6. Remove all border-radius, gradients, shadows
7. Import colors/spacing from `tokens.js`
8. Set nav text to 13px weight 500
9. Use tabular-nums for data
10. Test focus states and reduced motion

## Support

For questions or design decisions, refer to:
- `/src/theme/tokens.js` — source of truth for all values
- `/src/components/shared/` — component implementations
- This document — usage guidelines

Consistency is enforced through shared components. Never deviate from the design system without updating this document and all shared components.
