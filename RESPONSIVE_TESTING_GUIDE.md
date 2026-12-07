# LaundryGo Staff Portal - Responsive Testing Guide

## Quick Testing Instructions

### Using Browser DevTools

#### Chrome DevTools
1. Open Chrome and navigate to the staff portal
2. Press `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
3. Click the **Device Toolbar** icon (or press `Ctrl+Shift+M` / `Cmd+Shift+M`)
4. Test these device presets:
   - iPhone SE (375x667)
   - iPhone 12 Pro (390x844)
   - iPad (768x1024)
   - iPad Pro (1024x1366)
   - Responsive mode (custom sizes)

#### Firefox DevTools
1. Open Firefox and navigate to the staff portal
2. Press `F12` or `Ctrl+Shift+I` / `Cmd+Option+I`
3. Click the **Responsive Design Mode** icon (or press `Ctrl+Shift+M` / `Cmd+Option+M`)
4. Test various device sizes from the dropdown

### Test Cases by Page

#### 1. Dashboard
- [ ] **Mobile (< 480px)**
  - Metrics display in 1 column
  - Charts stack vertically
  - Bottom nav shows 5 tabs
  - Quick action buttons are full-width
  - Recent orders table scrolls horizontally

- [ ] **Tablet (768px)**
  - Metrics display in 2 columns
  - Charts stack vertically
  - Bottom nav hidden, sidebar visible
  - Action buttons in row layout

- [ ] **Desktop (> 1024px)**
  - Metrics display in 4 columns
  - Charts in 2-column grid
  - Sidebar navigation visible
  - Full dashboard layout

#### 2. Orders/Queue
- [ ] **Mobile**
  - Filter chips scroll horizontally
  - Queue cards in 1 column
  - Search is full-width
  - Dropdowns stack vertically
  - Card actions are full-width

- [ ] **Tablet**
  - Queue cards in 2 columns
  - Filter chips in 2 rows if needed
  - Search and dropdowns in grid

- [ ] **Desktop**
  - Queue cards in 3 columns
  - All filters visible
  - Sidebar navigation

#### 3. Order Details Dialog
- [ ] **Mobile**
  - Dialog takes 95% viewport width
  - Order stepper shows 4 steps per row
  - Actions and summary stack vertically
  - Form fields are full-width
  - Close button in top-right corner

- [ ] **Tablet**
  - Dialog centered with max-width
  - Order stepper shows all 8 steps
  - Actions and summary side-by-side

- [ ] **Desktop**
  - Full 1240px width dialog
  - 2-column layout maintained
  - Optimal spacing

#### 4. Customers
- [ ] **Mobile**
  - Overview cards in 2 columns (3rd full-width)
  - Customer table shows: Name, # orders, View
  - Hidden columns: Phone, Active, Date, Loyalty
  - Mobile metadata inline in name cell
  - Filter chips scroll horizontally

- [ ] **Tablet**
  - Overview cards in 3 columns
  - Table shows all columns with container queries
  - Filter chips wrap

- [ ] **Desktop**
  - Full table with all columns
  - Customer cards if using card view

#### 5. Pickup/Scan
- [ ] **Mobile**
  - Scanner and lists stack vertically
  - Camera box reduced height (280px)
  - Action buttons full-width
  - Ready orders list below scanner

- [ ] **Tablet & Desktop**
  - Side-by-side layout maintained
  - Full camera preview

#### 6. Notifications
- [ ] **Mobile**
  - Filter tabs stack vertically
  - Notification cards full-width
  - Detail dialog full-screen

- [ ] **Tablet & Desktop**
  - Horizontal tab layout
  - Optimal card width

#### 7. Profile
- [ ] **Mobile**
  - Profile card at top
  - Navigation in 2 columns or stacked
  - Form fields full-width
  - Action buttons stack vertically

- [ ] **Tablet & Desktop**
  - Side-by-side layout
  - Sidebar navigation

#### 8. Services
- [ ] **Mobile**
  - Service cards in 1 column
  - Full-width add-on cards

- [ ] **Tablet & Desktop**
  - Multi-column grid layouts

### Navigation Testing

#### Desktop (> 768px)
- [ ] Left sidebar visible with:
  - LaundryGo branding
  - 7 navigation items
  - Badge on Orders (if pending)
  - Badge on Notifications (if unread)
  - Log out button at bottom
- [ ] Active page highlighted in teal
- [ ] Smooth hover effects

#### Mobile (≤ 768px)
- [ ] Left sidebar hidden
- [ ] Bottom navigation visible with:
  - 5 primary tabs (Dashboard, Orders, Services, Scan, Customers)
  - More menu (shows Notifications, Profile)
  - Badges on Orders and Notifications
  - Active tab highlighted in teal
- [ ] Fixed to bottom with safe area insets
- [ ] Touch-friendly button sizes (54px min-height)

### Touch & Interaction Testing

#### Touch Targets
- [ ] All buttons are minimum 44x44px on touch devices
- [ ] Adequate spacing between interactive elements
- [ ] No accidental clicks on adjacent buttons

#### Scrolling
- [ ] Smooth momentum scrolling on iOS
- [ ] Horizontal scroll works where needed (tables, filters)
- [ ] No horizontal body scroll
- [ ] Vertical scroll works smoothly

#### Forms
- [ ] Input fields don't cause iOS zoom (16px font minimum)
- [ ] Select dropdowns work on mobile
- [ ] Date/number pickers work correctly
- [ ] Form validation displays properly

### Orientation Testing

#### Portrait
- [ ] All pages render correctly
- [ ] Bottom nav fits properly
- [ ] No content cutoff

#### Landscape
- [ ] Layouts adjust appropriately
- [ ] Metrics may show 3 columns
- [ ] Navigation still accessible
- [ ] No vertical scroll issues

### Cross-Browser Testing

#### Chrome (Mobile & Desktop)
- [ ] All pages render correctly
- [ ] Animations smooth
- [ ] Touch events work

#### Safari (Mobile & Desktop)
- [ ] iOS safe area insets respected
- [ ] Webkit-specific styles work
- [ ] Touch scrolling momentum

#### Firefox (Mobile & Desktop)
- [ ] Flexbox layouts correct
- [ ] Grid layouts correct
- [ ] Media queries apply

#### Edge
- [ ] Chromium-based features work
- [ ] No specific Edge issues

### Performance Testing

- [ ] Page load times acceptable on mobile network
- [ ] No layout shifts during load (CLS)
- [ ] Smooth animations (60fps)
- [ ] No memory leaks during navigation
- [ ] Touch interactions responsive (<100ms)

### Accessibility Testing

- [ ] Touch targets meet WCAG 2.1 (minimum 44x44px)
- [ ] Focus indicators visible
- [ ] Keyboard navigation works
- [ ] Screen reader announcements appropriate
- [ ] Color contrast ratios maintained

### Edge Cases

#### Very Small Screens (< 320px)
- [ ] Content doesn't break
- [ ] Text remains readable
- [ ] Images scale properly

#### Very Large Screens (> 1920px)
- [ ] Content doesn't stretch excessively
- [ ] Max-width containers applied
- [ ] Proper centering

#### Slow Networks
- [ ] Loading states display
- [ ] Progressive enhancement
- [ ] Graceful degradation

#### High DPI Screens
- [ ] Icons and graphics sharp
- [ ] Text crisp and clear
- [ ] Borders render correctly

## Common Issues to Check

### Layout Issues
- ❌ Horizontal scroll on body
- ❌ Content overflow outside containers
- ❌ Fixed elements covering content
- ❌ Overlapping elements

### Typography Issues
- ❌ Text too small to read
- ❌ Text wrapping awkwardly
- ❌ Line height too tight
- ❌ Font sizes inconsistent

### Navigation Issues
- ❌ Bottom nav covering content
- ❌ Sidebar visible on mobile
- ❌ Navigation badges misaligned
- ❌ Active state not showing

### Form Issues
- ❌ Inputs causing zoom on iOS
- ❌ Buttons too small to tap
- ❌ Error messages hidden
- ❌ Select dropdowns not working

### Image Issues
- ❌ Images not scaling
- ❌ Images stretched or squished
- ❌ Broken image placeholders

## Testing Checklist Summary

### Critical Tests (Must Pass)
- ✅ Mobile navigation appears on small screens
- ✅ Desktop sidebar appears on large screens
- ✅ All pages accessible via navigation
- ✅ Forms work on all screen sizes
- ✅ Dialogs/modals fit on screen
- ✅ Tables scroll horizontally when needed
- ✅ Touch targets are minimum 44px
- ✅ No horizontal body scroll

### Nice-to-Have Tests
- ✅ Smooth animations
- ✅ Dark mode works
- ✅ Print styles applied
- ✅ Landscape orientation optimized
- ✅ High DPI screens optimized

## Quick Test Sizes

Test at these exact widths to catch breakpoint issues:
- **320px** - Minimum supported width
- **375px** - iPhone SE, common small phone
- **390px** - iPhone 12/13/14 Pro
- **480px** - Small phone breakpoint
- **768px** - Tablet breakpoint (critical!)
- **1024px** - Tablet landscape / small laptop
- **1280px** - Desktop
- **1920px** - Large desktop

## Automated Testing (Optional)

```bash
# Visual regression testing with Percy or similar
npm run test:visual

# Responsive screenshot testing
npm run test:responsive

# Lighthouse CI for mobile performance
npm run lighthouse:mobile
```

## Sign-Off Checklist

Before marking as complete:
- [ ] Tested on real iPhone
- [ ] Tested on real Android device
- [ ] Tested on real iPad
- [ ] Tested on Chrome desktop
- [ ] Tested on Firefox desktop
- [ ] Tested on Safari desktop
- [ ] Tested all 8 main pages
- [ ] Tested all dialogs/modals
- [ ] Tested forms and validation
- [ ] Tested navigation on all screen sizes
- [ ] No console errors
- [ ] No layout breaks
- [ ] All features working

## Support

If you find any responsive issues:
1. Note the device/browser
2. Note the screen size
3. Note the page and specific component
4. Take a screenshot
5. Document the expected vs actual behavior
6. Report to the development team
