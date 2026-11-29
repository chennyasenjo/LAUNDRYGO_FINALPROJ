# LaundryGo UI Restyle - Validation Checklist

## Build Status

✅ **Build successful** — All new components and pages compile without errors
✅ **Dependencies installed** — React, Tailwind, Recharts, Lucide React all compatible
✅ **CSS imported** — Design system CSS loaded in main.jsx
✅ **Tailwind configured** — Border radius scale overridden to enforce 0 everywhere

## Manual Testing Required

To validate the restyle, run the development server and test the following:

### 1. Start Development Server

```bash
cd frontend
npm run dev
```

The server should start on http://localhost:5173

### 2. Visual Verification

#### Landing Page (/)
- [ ] Logo appears at 28px height, square tile
- [ ] All corners are square (no border-radius)
- [ ] Hero section: value prop left, scheduler card right
- [ ] Service cards show pricing with square corners
- [ ] Footer uses dark background (#092A30) with light logo
- [ ] No gradients, no heavy shadows visible
- [ ] Inter font loads correctly

#### Customer Dashboard (/dashboard)
After logging in as customer:
- [ ] Sidebar is 220px wide, fixed left
- [ ] Sidebar nav items are 32px high, 13px text, weight 500
- [ ] Active nav item has #E8F3F4 background and 2px left border
- [ ] Logo is 28px high in sidebar
- [ ] Logout button is ghost style (not red)
- [ ] Mobile: bottom nav appears (lg: hidden)
- [ ] All corners are square

#### Admin Dashboard (/admin/dashboard)
After logging in as admin/owner:
- [ ] Sidebar shows "ADMIN" role badge (square, 10px text)
- [ ] KPI cards show animated count-up from 0
- [ ] KPI cards have square delta chips (no rounded corners)
- [ ] Line chart has thin 2px stroke, no vertical gridlines
- [ ] Table rows are 40px high with 1px borders
- [ ] Table hover shows #F3F8F8 background + 2px left inset border
- [ ] Status tags are square with text + color
- [ ] All section labels are 11px uppercase
- [ ] No nav text above 14px

#### Staff View (/staff/dashboard)
After logging in as staff:
- [ ] Sidebar shows "STAFF" role badge
- [ ] Same visual consistency as admin portal
- [ ] All shared components render identically

### 3. Component Testing

#### Logo Component
- [ ] Appears at 28px height everywhere
- [ ] Square tile (no rounded corners)
- [ ] Teal variant (#0F5C66) on light backgrounds
- [ ] Light variant (white) on dark backgrounds
- [ ] Links to correct home route per portal
- [ ] Never duplicated or re-drawn per page

#### Sidebar Component
- [ ] Width: 220px (never wider)
- [ ] Nav items: 32px high, square corners
- [ ] Active item: #E8F3F4 bg, #0F5C66 text, 2px left border
- [ ] Section labels: 11px, weight 500, #8A9BA0, uppercase
- [ ] Notification badge: square 16px, #0F5C66 bg, white text
- [ ] Logout button: pinned at bottom, 1px divider above
- [ ] All text ≤ 14px

#### Button Component
- [ ] Primary: solid #0F5C66, white text, square
- [ ] Secondary: white with 1px border, square
- [ ] Ghost: transparent, hover to #E8F3F4, square
- [ ] No border-radius on any variant
- [ ] Hover transitions smoothly (150ms)

#### Card Component
- [ ] White background, 1px border #DCE6E8
- [ ] 16px padding, square corners
- [ ] Title row: 14px weight 500
- [ ] Clickable cards: border changes to #0F5C66 on hover
- [ ] No shadows (or max 0 1px 2px rgba(0,0,0,0.04))

#### StatusTag Component
- [ ] Square corners (no border-radius)
- [ ] Text + color together (never color alone)
- [ ] Pending: #C58B2A on #FBF3E2
- [ ] Completed: #1E7E62 on #E6F4EE
- [ ] Cancelled: #B42318 on #FDECEA
- [ ] Optional 6px square dot

#### KPICard Component
- [ ] Numbers animate from 0 to target (600-800ms)
- [ ] Delta chip is square (not rounded)
- [ ] Tabular numbers for metrics
- [ ] Sparkline (if present) has square container

#### Table Component
- [ ] Rows: 40px high, 1px bottom border
- [ ] Header: 12px weight 500, light bg #F9FAFB, square
- [ ] Hover: #F3F8F8 bg, 2px #0F5C66 left inset border
- [ ] Text: left-aligned, Numbers: right-aligned
- [ ] All corners square (cells, header, container)

### 4. Typography Verification

Using browser DevTools, inspect various elements:

- [ ] Base text: 13px, weight 400, Inter font
- [ ] Nav items: 13px, weight 500
- [ ] Labels: 12px, weight 500
- [ ] Headings: 14px, weight 600 (max in nav/cards)
- [ ] Section labels: 11px, weight 500, uppercase
- [ ] KPI numbers: 24px, weight 600
- [ ] No bold (700+) in nav, tables, or cards
- [ ] All data uses tabular-nums

### 5. Color Palette Verification

Check that only approved colors are used:

#### Primary Colors
- [ ] Primary: #0F5C66 (buttons, links, active states)
- [ ] Primary Dark: #092A30 (dark nav/hero)
- [ ] Primary Tint: #E8F3F4 (hover, selected)

#### Backgrounds
- [ ] Page: #F8FAFA
- [ ] Card: #FFFFFF
- [ ] Border: #DCE6E8

#### Text
- [ ] Text: #132326
- [ ] Text Muted: #5A6F73
- [ ] Text Faint: #8A9BA0

#### Status (verify text + color)
- [ ] Pending: #C58B2A on #FBF3E2
- [ ] Completed: #1E7E62 on #E6F4EE
- [ ] Cancelled: #B42318 on #FDECEA
- [ ] Draft: #5A6F73 on #F1F4F5

#### Removed Colors
- [ ] No saturated cyan (#4fc7da, etc.)
- [ ] No bright orange
- [ ] No off-palette colors

### 6. Shape & Border Verification

**Critical**: Check that border-radius is 0 everywhere

Using DevTools, inspect:
- [ ] Cards: border-radius: 0
- [ ] Buttons: border-radius: 0
- [ ] Inputs: border-radius: 0
- [ ] Nav items: border-radius: 0
- [ ] Tables: border-radius: 0
- [ ] Badges: border-radius: 0
- [ ] Dropdowns: border-radius: 0
- [ ] Modals: border-radius: 0
- [ ] Logo tile: square (not rounded)
- [ ] User avatar: square (not circle)

Search for violations:
```bash
# In browser DevTools Console
document.querySelectorAll('*').forEach(el => {
  const br = window.getComputedStyle(el).borderRadius;
  if (br !== '0px') console.log(el, br);
});
```

### 7. Shadow & Effect Verification

- [ ] No heavy shadows (max: 0 1px 2px rgba(0,0,0,0.04))
- [ ] No gradients (linear-gradient, radial-gradient)
- [ ] No glassmorphism (backdrop-filter)
- [ ] No glow effects
- [ ] No emoji icons

### 8. Motion & Animation

- [ ] Hover transitions: 150ms ease
- [ ] KPI count-up: 600-800ms ease-out
- [ ] Chart draw-in: 800ms ease-out
- [ ] No scale/lift on hover
- [ ] No bouncing animations
- [ ] Respects prefers-reduced-motion

Test reduced motion:
1. Enable in OS/browser settings
2. Reload page
3. Verify animations are minimal/disabled

### 9. Hover States

#### Nav Items
- [ ] Hover: background #E8F3F4, text/icon #0F5C66
- [ ] Transition: 150ms ease
- [ ] No scale, no movement

#### Table Rows
- [ ] Hover: background #F3F8F8
- [ ] Left inset border: 2px #0F5C66
- [ ] No lift, no shadow

#### Buttons
- [ ] Primary: brightness(1.1)
- [ ] Secondary: background #E8F3F4, border #0F5C66
- [ ] Ghost: background #E8F3F4, text #0F5C66

#### Cards (clickable only)
- [ ] Border: #DCE6E8 → #0F5C66
- [ ] No movement, no shadow
- [ ] Reserve border space (no layout shift)

### 10. Focus States

Tab through interactive elements:

- [ ] Outline: 2px solid #0F5C66
- [ ] Offset: 2px
- [ ] Square (not rounded)
- [ ] Visible on all interactive elements
- [ ] Keyboard navigation works

### 11. Responsive Behavior

#### Desktop (≥1024px)
- [ ] Sidebar visible, 220px width
- [ ] Main content offset by 220px
- [ ] No mobile nav visible

#### Tablet (768px - 1023px)
- [ ] Sidebar hidden or collapsed
- [ ] Main content full width
- [ ] Mobile nav appears (customer portal)

#### Mobile (<768px)
- [ ] Sidebar hidden
- [ ] Mobile bottom nav visible (64px high)
- [ ] All touch targets ≥32px
- [ ] Square corners on mobile nav items

### 12. Consistency Checks

#### Logo
- [ ] Same component everywhere
- [ ] Same size (28px) everywhere
- [ ] Same position (left-aligned, 16px padding)
- [ ] Never duplicated or inline SVG

#### Logout Button
- [ ] Same component everywhere
- [ ] Ghost style (not red)
- [ ] 32px high, 13px text
- [ ] In sidebar: full width, bottom-pinned

#### Sidebar
- [ ] Same width (220px) across portals
- [ ] Same item height (32px)
- [ ] Same text size (13px weight 500)
- [ ] Different: nav groups only

#### Navbar
- [ ] Same height (48px) everywhere
- [ ] Same link style (13px weight 500)
- [ ] Same active indicator (2px bottom border)

### 13. Accessibility Testing

- [ ] Keyboard navigation: all elements reachable
- [ ] Screen reader: ARIA labels present
- [ ] Color contrast: WCAG AA compliant
- [ ] Focus indicators: visible and clear
- [ ] Semantic HTML: proper heading hierarchy
- [ ] Interactive elements: proper role/aria attributes

Use browser DevTools accessibility panel to verify.

### 14. Cross-Browser Testing

Test in:
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest, macOS/iOS)

Check:
- Inter font loads
- CSS custom properties work
- Border-radius: 0 enforced
- Flexbox/Grid layouts
- Transitions/animations

### 15. Performance Testing

- [ ] Initial load: <3s on fast 3G
- [ ] Inter font: loads within 1s
- [ ] No layout shift (CLS < 0.1)
- [ ] No jank on scroll
- [ ] Chart animations smooth (60fps)

Use Lighthouse in DevTools to measure.

## Known Issues to Verify

### Inter Font Loading
- **Issue**: Font may flash to system font before loading
- **Fix**: Add `font-display: swap` to @font-face
- **Verify**: Font loads within 1s, no FOIT (Flash of Invisible Text)

### Border Radius Override
- **Issue**: Third-party components may have border-radius
- **Fix**: Global CSS `* { border-radius: 0 !important; }`
- **Verify**: Check dropdowns, modals, tooltips

### Tailwind Conflicts
- **Issue**: Tailwind utility classes may override design system
- **Fix**: Use inline styles or design tokens
- **Verify**: No `rounded-*` classes in production HTML

### Chart Styling
- **Issue**: Recharts default styles may conflict
- **Fix**: Override with design system values
- **Verify**: Charts use correct colors, square corners, thin lines

## Automated Checks

Run these commands to find violations:

```bash
cd frontend

# Find border-radius violations
grep -r "rounded" src/
grep -r "border-radius" src/

# Find gradient violations
grep -r "gradient" src/

# Find shadow violations
grep -r "shadow-lg" src/
grep -r "shadow-xl" src/

# Find typography violations
grep -r "text-base" src/
grep -r "text-lg" src/
grep -r "font-bold" src/

# Find color violations
grep -r "#4fc7da" src/
grep -r "#1b8a9f" src/
```

## Sign-Off Checklist

Before marking complete:

- [ ] All shared components render correctly
- [ ] All example pages work (Landing, Admin Dashboard)
- [ ] Border radius is 0 everywhere (strict)
- [ ] Logo is 28px high everywhere
- [ ] No nav text above 14px
- [ ] No bold (700+) in nav/tables/cards
- [ ] Status colors include text labels
- [ ] Numbers use tabular-nums
- [ ] Design tokens used (no hardcoded values)
- [ ] Build succeeds without errors
- [ ] No console errors in browser
- [ ] Hover states work correctly
- [ ] Focus states visible
- [ ] Responsive on mobile
- [ ] Accessibility validated
- [ ] Documentation complete (DESIGN_SYSTEM.md, RESTYLE_SUMMARY.md)

## Next Steps

After validation:

1. **Migrate remaining pages**
   - Customer pages: Services, Booking, Orders, Profile
   - Admin pages: Queue, Payments, Users, Settings
   - Staff pages: Dashboard, Orders, Pickup, Customers
   - Auth pages: Login, Register
   - Error pages: 404, 500

2. **Additional components**
   - Input, Select, Textarea
   - Modal, Dropdown
   - Toast notifications
   - Empty states
   - Skeleton loaders
   - Pagination
   - Tabs

3. **Refinements**
   - Dark mode support
   - More chart examples
   - Form validation styles
   - Loading states
   - Error states

4. **Performance optimization**
   - Code splitting
   - Self-host Inter font
   - Lazy load charts
   - Optimize images
   - Bundle size reduction

5. **Testing**
   - Unit tests for components
   - Integration tests for pages
   - E2E tests for critical flows
   - Accessibility audit
   - Performance audit

## Support

For issues or questions:
1. Check `/frontend/DESIGN_SYSTEM.md` for guidelines
2. Check `/frontend/RESTYLE_SUMMARY.md` for implementation details
3. Check `/src/theme/tokens.js` for design values
4. Check component implementations in `/src/components/shared/`
5. Check example pages: `LandingPageNew.jsx`, `DashboardNew.jsx`

**Remember**: Consistency through shared components. Never deviate from the design system.
