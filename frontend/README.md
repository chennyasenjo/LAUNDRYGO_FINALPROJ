# LaundryGo Frontend — Design System Documentation

**Version**: 2.0 (Restyled)  
**Status**: ✅ Implemented  
**Build**: ✅ Successful

---

## 🎯 Quick Links

| Document | Purpose | Audience |
|----------|---------|----------|
| **[QUICK_START.md](./QUICK_START.md)** | Get started in 5 minutes | 👨‍💻 Developers (start here) |
| **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)** | Complete design reference | 👨‍💻 Developers, 👩‍🎨 Designers |
| **[BEFORE_AFTER.md](./BEFORE_AFTER.md)** | Visual before/after comparison | 👀 Everyone |
| **[RESTYLE_SUMMARY.md](./RESTYLE_SUMMARY.md)** | Implementation details | 👨‍💻 Developers, 🧑‍💼 PM |
| **[VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md)** | Manual testing checklist | 🧪 QA, 👨‍💻 Developers |
| **[../RESTYLE_COMPLETE.md](../RESTYLE_COMPLETE.md)** | Executive summary | 🧑‍💼 PM, 👀 Everyone |

---

## 🚀 Getting Started

### 1. For Developers (First Time)

Start with **[QUICK_START.md](./QUICK_START.md)** to:
- Learn how to use shared components
- See code examples
- Understand design tokens
- Create your first page

**Time**: 5-10 minutes

### 2. For Deep Understanding

Read **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)** to:
- Understand design principles
- Learn component APIs
- See all design tokens
- Follow usage guidelines

**Time**: 20-30 minutes

### 3. For Visual Comparison

Check **[BEFORE_AFTER.md](./BEFORE_AFTER.md)** to:
- See before/after screenshots (conceptual)
- Understand visual changes
- Compare old vs new code
- Grasp philosophy shift

**Time**: 10 minutes

### 4. For Implementation Details

Read **[RESTYLE_SUMMARY.md](./RESTYLE_SUMMARY.md)** to:
- See all file changes
- Understand migration path
- Check breaking changes
- Review new features

**Time**: 15-20 minutes

### 5. For Testing

Use **[VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md)** to:
- Run manual tests
- Verify design system compliance
- Check accessibility
- Test responsive behavior

**Time**: 30-60 minutes

---

## 📂 Project Structure

```
frontend/
├── src/
│   ├── theme/
│   │   └── tokens.js                      # ⭐ All design tokens (START HERE)
│   │
│   ├── components/
│   │   ├── shared/                        # ⭐ Shared components (USE THESE)
│   │   │   ├── Logo.jsx                   # Unified logo (28px)
│   │   │   ├── LogoutButton.jsx           # Ghost logout button
│   │   │   ├── Sidebar.jsx                # 220px navigation
│   │   │   ├── Navbar.jsx                 # 48px top nav
│   │   │   ├── Button.jsx                 # Primary/Secondary/Ghost
│   │   │   ├── Card.jsx                   # Flat content container
│   │   │   ├── StatusTag.jsx              # Square status tags
│   │   │   ├── KPICard.jsx                # Animated metrics
│   │   │   ├── Table.jsx                  # Slim data table
│   │   │   └── index.js                   # Export all
│   │   │
│   │   ├── AdminLayout.jsx                # Admin portal layout
│   │   ├── StaffLayout.jsx                # Staff portal layout
│   │   └── CustomerLayout.jsx             # Customer portal layout
│   │
│   ├── pages/
│   │   ├── LandingPageNew.jsx             # ⭐ Example: Landing page
│   │   └── admin/
│   │       └── DashboardNew.jsx           # ⭐ Example: Admin dashboard
│   │
│   ├── styles/
│   │   └── design-system.css              # Base styles, CSS variables
│   │
│   └── main.jsx                            # Entry point (imports design-system.css)
│
├── QUICK_START.md                          # ⭐ Start here (developers)
├── DESIGN_SYSTEM.md                        # Complete design reference
├── BEFORE_AFTER.md                         # Visual comparison
├── RESTYLE_SUMMARY.md                      # Implementation details
├── VALIDATION_CHECKLIST.md                 # Testing checklist
├── README.md                               # This file (index)
│
├── tailwind.config.js                      # Enforces border-radius: 0
├── package.json                            # Dependencies
└── vite.config.js                          # Build config

Legend:
⭐ Start here / Most important
```

---

## 🎨 Design System Overview

### Core Principles

1. **Square corners everywhere** — Border radius is 0 (strict requirement)
2. **Information-dense** — Slim padding, compact components
3. **Minimal color palette** — Teal accent only, muted grays
4. **Typography hierarchy** — Base 13px, Inter font only, max 3 weights
5. **Restrained motion** — 150ms transitions, purposeful animations
6. **Flat design** — No gradients, no glassmorphism, no heavy shadows

### Key Specifications

- **Colors**: Single teal accent (#0F5C66), muted grays, transparent status colors
- **Typography**: Base 13px, Inter font, weights 400/500/600 (no bold in nav/tables)
- **Shape**: Border radius 0 everywhere (cards, buttons, inputs, nav, all elements)
- **Layout**: Sidebar 220px, top bar 48px, logo 28px, nav items 32px, table rows 40px
- **Shadows**: Maximum `0 1px 2px rgba(0,0,0,0.04)`, most elements have none
- **Motion**: 150ms ease for hover/focus, 800ms ease-out for animations

### Breaking Changes

- ⚠️ **Border radius is now 0 everywhere** (most visible change)
- ⚠️ **Typography smaller** (13px base, was 14px)
- ⚠️ **No bold (700+)** in nav, tables, or cards
- ⚠️ **Single teal accent** (removed saturated colors)
- ⚠️ **Sidebar narrower** (220px, was 240px)
- ⚠️ **Components enforced** (must use shared Logo, Sidebar, etc.)

---

## 🧩 Shared Components

All new pages must use these components:

| Component | Import | Usage |
|-----------|--------|-------|
| Logo | `import { Logo } from '../components/shared';` | `<Logo variant="teal" />` |
| Sidebar | `import { Sidebar } from '../components/shared';` | `<Sidebar navGroups={...} />` |
| Navbar | `import { Navbar } from '../components/shared';` | `<Navbar navItems={...} />` |
| LogoutButton | `import { LogoutButton } from '../components/shared';` | `<LogoutButton fullWidth />` |
| Button | `import { Button } from '../components/shared';` | `<Button variant="primary">` |
| Card | `import { Card } from '../components/shared';` | `<Card title="...">` |
| StatusTag | `import { StatusTag } from '../components/shared';` | `<StatusTag status="..." />` |
| KPICard | `import { KPICard } from '../components/shared';` | `<KPICard label="..." />` |
| Table | `import { Table } from '../components/shared';` | `<Table columns={...} />` |

**Or import all at once**:
```jsx
import { Logo, Button, Card, Table, StatusTag } from '../components/shared';
```

---

## 🎓 Learning Path

### Beginner (New to design system)
1. Read [QUICK_START.md](./QUICK_START.md) (5 min)
2. Check [BEFORE_AFTER.md](./BEFORE_AFTER.md) (10 min)
3. Try creating a simple page using shared components
4. Reference [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) as needed

### Intermediate (Migrating existing pages)
1. Read [RESTYLE_SUMMARY.md](./RESTYLE_SUMMARY.md) "Migration Path" section
2. Review example pages: `LandingPageNew.jsx`, `DashboardNew.jsx`
3. Check [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for component APIs
4. Migrate one page at a time
5. Use [VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md) to verify

### Advanced (Creating new components)
1. Read [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) completely
2. Study existing components in `/src/components/shared/`
3. Import design tokens from `/src/theme/tokens.js`
4. Follow established patterns
5. Update documentation

---

## 📋 Common Tasks

### Create a New Page

```jsx
import AdminLayout from '../components/AdminLayout';
import { Card, Button } from '../components/shared';

export default function MyPage() {
  return (
    <AdminLayout>
      <div style={{ padding: '24px' }}>
        <Card title="Content">
          <p>Your content here</p>
          <Button variant="primary">Save</Button>
        </Card>
      </div>
    </AdminLayout>
  );
}
```

**See**: [QUICK_START.md](./QUICK_START.md) for more examples

### Use Design Tokens

```jsx
import { colors, typography, spacing } from '../theme/tokens';

<div style={{ 
  color: colors.primary,
  fontSize: typography.size.base,
  padding: `${spacing.cardPadding}px`
}}>
```

**See**: `/src/theme/tokens.js` for all available tokens

### Migrate an Existing Page

1. Import layout wrapper (`AdminLayout`, `CustomerLayout`, `StaffLayout`)
2. Import shared components (`Logo`, `Button`, `Card`, etc.)
3. Import design tokens (`colors`, `typography`, `spacing`, `layout`)
4. Replace custom components with shared versions
5. Remove border-radius, gradients, shadows
6. Use design tokens instead of hardcoded values
7. Test and verify

**See**: [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) "Migration Path" section

### Verify Design System Compliance

```bash
# Find violations
cd frontend
grep -r "rounded" src/
grep -r "gradient" src/
grep -r "font-bold" src/

# Run build
npm run build

# Run dev server
npm run dev
```

**See**: [VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md) for complete checklist

---

## 🛠️ Development Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

---

## 🧪 Testing

### Manual Testing
Use [VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md) to verify:
- Visual design (square corners, colors, typography)
- Component consistency (logo, sidebar, logout)
- Hover states, focus states
- Responsive behavior
- Accessibility

### Automated Checks
```bash
# Find border-radius violations
grep -r "rounded" src/
grep -r "border-radius" src/

# Find color violations
grep -r "#4fc7da" src/
grep -r "#1b8a9f" src/

# Find typography violations
grep -r "font-bold" src/
grep -r "text-lg" src/
```

---

## 📚 Documentation Index

| Document | Lines | Purpose |
|----------|-------|---------|
| [QUICK_START.md](./QUICK_START.md) | ~600 | Quick start guide for developers |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | ~900 | Complete design system reference |
| [BEFORE_AFTER.md](./BEFORE_AFTER.md) | ~800 | Visual before/after comparison |
| [RESTYLE_SUMMARY.md](./RESTYLE_SUMMARY.md) | ~700 | Implementation summary |
| [VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md) | ~600 | Manual testing checklist |
| [README.md](./README.md) | ~400 | This file (index) |
| **Total** | **~4000** | Complete documentation |

---

## 🎯 Key Takeaways

1. **Square corners everywhere** — Border radius is 0 (strict, most visible change)
2. **Use shared components** — Logo, Sidebar, Button, Card, Table, etc.
3. **Import design tokens** — Never hardcode colors, spacing, typography
4. **Information-dense** — Slim padding, compact layouts
5. **Restrained motion** — 150ms transitions, purposeful animations
6. **Text + color** — Never rely on color alone (always include text label)

---

## 🆘 Need Help?

### For Code Questions
1. Check [QUICK_START.md](./QUICK_START.md) for examples
2. Check [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for component APIs
3. Check `/src/theme/tokens.js` for design values
4. Check `/src/components/shared/` for implementations

### For Design Questions
1. Check [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for specifications
2. Check [BEFORE_AFTER.md](./BEFORE_AFTER.md) for visual reference
3. Check example pages: `LandingPageNew.jsx`, `DashboardNew.jsx`

### For Migration Questions
1. Check [RESTYLE_SUMMARY.md](./RESTYLE_SUMMARY.md) "Migration Path"
2. Check [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) "Migration Path"
3. Review example pages for patterns

### For Testing Questions
1. Check [VALIDATION_CHECKLIST.md](./VALIDATION_CHECKLIST.md)
2. Run automated checks (grep commands)
3. Test in browser DevTools

---

## 🏆 Success Criteria

A page is complete when:

- ✅ Uses shared layout component (`AdminLayout`, `CustomerLayout`, `StaffLayout`)
- ✅ Uses shared `<Logo />` (never re-drawn)
- ✅ Uses shared components (`Button`, `Card`, `Table`, etc.)
- ✅ Imports design tokens (no hardcoded values)
- ✅ All corners are square (border-radius: 0)
- ✅ No nav text above 14px
- ✅ No bold (700+) in nav, tables, cards
- ✅ Status uses text + color (`<StatusTag />`)
- ✅ Numbers use tabular-nums
- ✅ Hover/focus states work
- ✅ Responsive on mobile
- ✅ Accessible (focus rings, ARIA labels)
- ✅ Passes automated checks (no grep violations)

---

## 📞 Support

For questions or issues:
1. Read the documentation (links above)
2. Check example code in `/src/pages/`
3. Check component implementations in `/src/components/shared/`
4. Check design tokens in `/src/theme/tokens.js`

**Remember**: Consistency through shared components. Never deviate from the design system without updating core components and documentation.

---

**Last Updated**: January 2025  
**Version**: 2.0 (Restyled)  
**Build**: ✅ Successful  
**Status**: ✅ Ready for migration
