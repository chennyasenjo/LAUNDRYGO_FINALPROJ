# Admin Portal Styling Progress

## Objective
Make the ADMIN portal match the STAFF portal in: sidebar, top bar (navbar), logo, fonts and sizes, colors, and table colors. Staff portal is the source of truth.

## ✅ Completed Changes

### 1. AdminLayout Component (`src/components/AdminLayout.jsx`)
- **Background**: Changed from #F8FAFA to #E9F0F1 (matches staff)
- **Top Bar Accent**: Added 2px #0F5C66 line on the very top edge
- **Sidebar Variant**: Changed from 'light' to 'dark' (#092A30 background)
- **Role Tag**: Changed from "ADMIN" pill to "Admin Portal" text below logo
- **Section Labels**: Changed to uppercase (OVERVIEW, OPERATIONS, MANAGEMENT, CONFIGURATION)

### 2. Shared Sidebar Component (`src/components/shared/Sidebar.jsx`)
- **Role Tag Placement**: Moved from separate pill to text below logo
  - Font: 11px weight 500
  - Color: #8FA9AE (iconColor) on dark sidebar
  - Position: 4px margin-top, aligned with logo text
- **Active Item**: 
  - Background: #0F5C66
  - Text: #FFFFFF
  - Left Border: 2px solid #7FD1D9 (cyan accent)
- **Hover State**: rgba(255,255,255,0.06) background, white text
- **Notification Badge**: 
  - Square 16px
  - Background: #7FD1D9 (cyan)
  - Text: #092A30 (dark)
- **Section Labels**: 
  - Color: #6F8A90 on dark sidebar
  - 11px weight 500, uppercase
- **Icons**: #8FA9AE color, 16px size, 1.5px stroke

## 🔄 In Progress / To Do

### 3. AdminUI.jsx Custom Sidebar (NEEDS REPLACEMENT)
Current state: AdminUI.jsx has its own `SidebarNav` and `LogoMark` components that need to be REMOVED.

**Actions needed:**
- [ ] Remove custom `SidebarNav` function from AdminUI.jsx
- [ ] Remove custom `LogoMark` function
- [ ] Remove custom `MobileNav` function
- [ ] Update `AdminPage` component to use AdminLayout wrapper instead of custom sidebar
- [ ] Remove all CSS classes: `.ad-sidebar`, `.ad-sidebar-logo`, `.ad-nav-group`, `.ad-nav-label`, `.ad-nav-item`, `.ad-nav-badge`, `.ad-sidebar-footer`, `.ad-sidebar-logout`

### 4. Admin CSS Files (NEEDS CLEANUP)
Files to check and update:
- [ ] `src/styles/admin.css` - Remove sidebar, navbar, logo, table styles
- [ ] `src/styles/admin-improved.css` - Remove sidebar, navbar, logo, table styles

Search for and remove:
- [ ] `.ad-sidebar*` classes
- [ ] `.ad-nav*` classes  
- [ ] Any rounded corners (`border-radius` > 0 except TableButton)
- [ ] Shadows (`box-shadow`)
- [ ] Gradients (`linear-gradient`)
- [ ] Font sizes larger than 18px
- [ ] Font weights above 600
- [ ] Saturated colors (replace with staff tokens)

### 5. Admin Tables (NEEDS UPDATE)
All admin tables should use the shared `<Table />` component from `src/components/shared/Table.jsx`.

**Current state:** Need to check if admin pages use custom table markup.

**Required:**
- [ ] Frame: 1px #8CC3C9 border on all sides, 2px #2B7F8A top
- [ ] Header: #2B7F8A background fills full width
- [ ] White 12px weight 500 text, 40px high
- [ ] Row height: 40px (staff), consider keeping 44px for admin if already set
- [ ] Row dividers: 1px #E3EFF0
- [ ] Hover: #F1F8F9 with 2px #2B7F8A left inset
- [ ] Buttons inside tables: Use `<TableButton />` (6px radius, 28px high)

**Files to check:**
- [ ] Dashboard.jsx
- [ ] Notifications.jsx
- [ ] OrderManage.jsx (Order Queue)
- [ ] Payments.jsx
- [ ] UserManagement.jsx (Users)
- [ ] ServicesPrices.jsx
- [ ] Reports.jsx
- [ ] AuditLog.jsx

### 6. Fonts and Sizes (NEEDS VERIFICATION)
Ensure all admin pages use staff typography:
- [ ] Inter only
- [ ] Base: 13px
- [ ] Labels: 12px
- [ ] Page title: 18px weight 600
- [ ] Card titles: 14px weight 500
- [ ] Max weight: 600
- [ ] tabular-nums for numbers

### 7. Colors (NEEDS UPDATE)
Replace admin-specific colors with staff tokens:
- [ ] Page background: #E9F0F1 ✅ (done in AdminLayout)
- [ ] Cards: #FFFFFF
- [ ] Text: #132326
- [ ] Muted: #5A6F73
- [ ] Primary: #0F5C66
- [ ] Mid teal: #2B7F8A
- [ ] Soft teal: #8CC3C9

**Remove:**
- [ ] Saturated cyan
- [ ] Bright orange
- [ ] Mint-tinted backgrounds

### 8. Status Tags (NEEDS VERIFICATION)
Ensure all admin pages use the shared `<StatusTag />` component:
- [ ] Square (border-radius: 0)
- [ ] Optional 6px square dot
- [ ] Text + color together
- [ ] Pending: #C58B2A on #FBF3E2
- [ ] In Progress: #0F5C66 on #E8F3F4
- [ ] Completed: #1E7E62 on #E6F4EE
- [ ] Cancelled: #B42318 on #FDECEA

## Exact Values from Staff Portal (Source of Truth)

### Sidebar
```
Width: 220px
Background: #092A30 (dark variant)
Text: #C9D8DB
Section labels: 11px weight 500 #6F8A90
Icons: #8FA9AE, 16px, 1.5px stroke
Nav items: 32px high, 13px weight 500, 2px gap, 12px padding
Hover: rgba(255,255,255,0.06) background, white text
Active: #0F5C66 background, white text, 2px #7FD1D9 left border
Badge: square 16px, #7FD1D9 background, #092A30 text
Dividers: 1px rgba(255,255,255,0.10)
```

### Logo
```
Height: 28px
Variant: light (white) on dark sidebar
Position: 16px left padding
Square tile (border-radius: 0)
Role tag: 11px #8FA9AE, below logo, same alignment
```

### Top Bar
```
Height: 48px
Background: white
Border: 1px #DCE6E8 bottom + 2px #0F5C66 top accent
Search: 32px high, #F3F8F8 background, 1px #DCE6E8 border
Bell: 6px square #0F5C66 unread mark
```

### Typography
```
Font: Inter only
Base: 13px
Labels: 12px
Page title: 18px weight 600
Card titles: 14px weight 500
Max weight: 600
tabular-nums for numbers
```

### Colors
```
Page background: #E9F0F1
Cards: #FFFFFF
Text: #132326
Muted: #5A6F73
Faint: #8A9BA0
Primary: #0F5C66
Mid teal: #2B7F8A
Soft teal: #8CC3C9
Dark bg: #092A30
Dark text: #C9D8DB
Icon color (dark): #8FA9AE
Section color (dark): #6F8A90
```

### Table Colors
```
Frame border: 1px #8CC3C9, 2px #2B7F8A top
Header background: #2B7F8A
Header text: #FFFFFF, 12px weight 500
Row dividers: 1px #E3EFF0
Hover background: #F1F8F9
Hover left border: 2px #2B7F8A inset
Selected background: #E3F1F3
Toolbar/footer background: #F1F8F9
Toolbar divider: 1px #D3E7EA
```

## Build Status
✅ Build successful (4.19s)
- No errors
- Sidebar and AdminLayout changes applied
- Ready for next phase

## Next Steps
1. Replace AdminUI.jsx custom sidebar with AdminLayout
2. Clean up admin CSS files (remove custom sidebar/navbar styles)
3. Update all admin table components to use shared Table
4. Verify fonts and sizes across all admin pages
5. Replace admin-specific colors with staff tokens
6. Ensure StatusTag is used consistently
7. Test side-by-side with staff portal
