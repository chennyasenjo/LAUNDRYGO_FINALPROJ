# Table Styling Changes - Staff Portal

## Summary
Updated the shared `<Table />` component with new frame styling using soft teal colors, and created a new `<TableButton />` component for rounded buttons inside tables. All buttons inside tables now have rounded corners (border-radius: 6px).

## Changes Made

### 1. Table Component (`src/components/shared/Table.jsx`)

#### Frame Styling
- **Border**: 1px solid #8CC3C9 (soft teal) on all four sides
- **Top Border**: 2px solid #2B7F8A (mid teal) for stronger top edge
- **Border Radius**: 0 (square corners)
- **Overflow**: hidden to prevent white gaps at corners
- **Box Sizing**: border-box

#### Header Row FIX ✅
- **Background**: #2B7F8A (mid teal) applied to:
  - The scroll container (to fill gaps when table is narrow)
  - The `<tr>` element
  - Each `<th>` cell (explicit background)
- **Text Color**: #FFFFFF (white)
- **Font**: 12px, weight 500
- **Height**: 40px
- **Coverage**: Full width from left border to right border with no white gaps
- **Column Alignment**: Header has one cell for every body column (renders empty string if no header text)
- **Table Layout**: minWidth 100%, tableLayout auto for consistent column widths

#### Body Rows
- **Height**: 40px
- **Dividers**: 1px solid #E3EFF0 (very light, so frame is prominent)
- **Hover**: Background #F1F8F9 with 2px #2B7F8A left inset highlight
- **Selected**: Background #E3F1F3
- **No zebra stripes**

#### Toolbar (optional)
- **Background**: #F1F8F9
- **Bottom Divider**: 1px solid #D3E7EA
- **Padding**: 12px 16px

#### Additional Features
- Added `selectedId` prop to highlight selected rows
- Added optional `toolbar` prop for toolbar content
- Improved overflow handling with separate scrollable container

### 2. TableButton Component (`src/components/shared/Table.jsx`)

#### Purpose
Rounded buttons specifically for use inside table rows (Actions column).

#### Variants

**Primary**
- Background: #2B7F8A
- Text: #FFFFFF
- Hover: #1F6F7A

**Secondary**
- Background: #FFFFFF
- Border: 1px solid #8CC3C9
- Text: #1F6F7A
- Hover: Background #F1F8F9

**Ghost (icon-only)**
- Background: transparent
- Text: #1F6F7A
- Hover: Background #E3F1F3

#### Specifications
- **Height**: 28px
- **Padding**: 12px horizontal (0 for icon-only)
- **Width**: Auto (28px square for icon-only)
- **Border Radius**: 6px ✅ (only buttons inside tables are rounded)
- **Font**: 12px, weight 500
- **Icon Size**: 14px with 6px gap if text present
- **Focus Ring**: 2px solid #2B7F8A with 2px offset, 6px radius
- **No shadow**

#### Usage Example
```jsx
import { Table, TableButton } from '../../components/shared';
import { Eye, Edit } from 'lucide-react';

const columns = [
  // ... other columns
  {
    key: 'actions',
    header: 'Actions',
    align: 'right',
    render: (_, row) => (
      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
        <TableButton 
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            handleView(row);
          }}
          icon={<Eye size={14} strokeWidth={1.5} />}
        >
          View
        </TableButton>
        <TableButton 
          variant="primary"
          onClick={(e) => {
            e.stopPropagation();
            handleEdit(row);
          }}
        >
          Edit
        </TableButton>
      </div>
    ),
  },
];
```

### 3. Updated Export (`src/components/shared/index.js`)
- Added `TableButton` to named exports: `export { default as Table, TableButton } from './Table';`

### 4. Example Updates

#### PickupNew.jsx (`src/pages/staff/PickupNew.jsx`) ✅
- Replaced `Button` component with `TableButton`
- Changed "Mark as Picked Up" button to use TableButton with rounded corners
- Added `align: 'right'` to Actions column
- Removed Card wrapper around Table (Table has its own frame)
- Proper event handling with `e.stopPropagation()`

#### QueueNew.jsx (`src/pages/staff/QueueNew.jsx`) ✅
- Removed Card wrapper around Table (Table has its own frame)
- Added Actions column with TableButton examples
- Demonstrates primary (Accept/Release) and secondary (View) button variants
- Proper event handling with `e.stopPropagation()` to prevent row click

#### DashboardNew.jsx (`src/pages/staff/DashboardNew.jsx`)
- Simplified Recent Orders section
- Removed extra container around Table
- Table now stands alone with its own frame

## Color Palette

| Element | Color | Usage |
|---------|-------|-------|
| Soft Teal | #8CC3C9 | Table frame border (1px) |
| Mid Teal | #2B7F8A | Table header background, top border (2px), buttons, hover highlights |
| Dark Teal | #1F6F7A | Button hover state |
| Light Teal | #F1F8F9 | Toolbar background, row hover, secondary button hover |
| Very Light Teal | #E3F1F3 | Selected row background, ghost button hover |
| Lightest Teal | #E3EFF0 | Row dividers |
| Toolbar Divider | #D3E7EA | Toolbar bottom border |

## Design Rules

### What's Square (border-radius: 0)
- Table frame
- Table cards
- Toolbar inputs
- Status tags
- KPI cards
- Other cards

### What's Rounded (border-radius: 6px) ✅
- **ALL buttons inside tables** (TableButton component)
- Icon-only action buttons in tables
- Example: "Mark as Picked Up", "View", "Accept", "Release"

### Border Hierarchy
1. **Table Frame**: Most prominent with soft teal border and stronger mid teal top
2. **Header**: Mid teal background fills full width (no white gaps at right edge)
3. **Row Dividers**: Very light, almost invisible (#E3EFF0)
4. **Hover Highlights**: 2px mid teal left inset

## Files Modified

1. `src/components/shared/Table.jsx` - Main table component and TableButton
2. `src/components/shared/index.js` - Export configuration
3. `src/pages/staff/PickupNew.jsx` - Updated "Mark as Picked Up" button to use TableButton ✅
4. `src/pages/staff/QueueNew.jsx` - Example usage with TableButton
5. `src/pages/staff/DashboardNew.jsx` - Simplified table usage

## Verification

Build completed successfully with no errors:
```
✓ built in 3.46s
dist/index.html                     0.47 kB
dist/assets/index-CBfZGFpS.css    248.85 kB
dist/assets/index-DOedIaB5.js   1,310.13 kB
```

## Summary of Fixes

✅ **Header color reaches right edge** - Added background to scroll container and explicit backgrounds to th cells  
✅ **All table buttons are rounded** - PickupNew.jsx now uses TableButton component with 6px border-radius  
✅ **Consistent button styling** - All action buttons in tables use the same TableButton component

## Next Steps

To apply these changes to remaining staff tables:

1. **Orders Page** (`Queue.jsx`) - Update to use new Table with Actions column using TableButton
2. **Pickup Page** (`Pickup.jsx`) - Replace any inline buttons with TableButton
3. **Customers Page** (`Customers.jsx`) - Add Actions column with TableButton if needed
4. **Dashboard** (`Dashboard.jsx`) - Update Recent Orders and Needs Attention sections

For each page:
- Remove any Card wrapper around Table (Table has its own frame)
- Replace Button with TableButton for all action buttons in table rows
- Ensure header has one cell for every body column
- Use `e.stopPropagation()` in button click handlers if table rows are clickable
- Add `align: 'right'` to Actions column for right-aligned buttons
