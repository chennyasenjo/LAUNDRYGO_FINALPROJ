# LaundryGo Staff Portal - Responsive Visual Reference

## Navigation Changes

### Desktop (> 768px)
```
┌────────────────────────────────────────────────────────────────┐
│  ┌─────────┐                                                   │
│  │ SIDEBAR │  ┌─────────────────────────────────────────────┐ │
│  │ 240px   │  │        MAIN CONTENT AREA                    │ │
│  │         │  │                                             │ │
│  │  🏠     │  │  ╔════════════════════════════════════════╗ │ │
│  │Dashboard│  │  ║   STAFF WORKSPACE · Live updates       ║ │ │
│  │         │  │  ║   Dashboard                             ║ │ │
│  │  📦 [2] │  │  ║   Overview of today's operations        ║ │ │
│  │Orders   │  │  ║   [Quick Scan] [New Order] [🔔] [👤]   ║ │ │
│  │         │  │  ╚════════════════════════════════════════╝ │ │
│  │  🎯     │  │                                             │ │
│  │Services │  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐      │ │
│  │         │  │  │Today │ │Active│ │Ready │ │ Pay  │      │ │
│  │  📱     │  │  │  12  │ │  8   │ │  3   │ │  2   │      │ │
│  │Scan     │  │  └──────┘ └──────┘ └──────┘ └──────┘      │ │
│  │         │  │                                             │ │
│  │  👥     │  │  ╔════════════════╗ ╔═══════════════╗      │ │
│  │Customer │  │  ║   Chart Area   ║ ║  Chart Area   ║      │ │
│  │         │  │  ║                ║ ║               ║      │ │
│  │  🔔     │  │  ╚════════════════╝ ╚═══════════════╝      │ │
│  │Notif.   │  │                                             │ │
│  │         │  │  [Recent Orders Table...]                   │ │
│  │  👤     │  │                                             │ │
│  │Profile  │  │                                             │ │
│  │         │  │                                             │ │
│  │  ⚠️     │  │                                             │ │
│  │Log Out  │  │                                             │ │
│  └─────────┘  └─────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

### Mobile (≤ 768px)
```
┌───────────────────────────────────┐
│  ╔═══════════════════════════════╗│
│  ║ STAFF WORKSPACE · Live updates║│
│  ║ Dashboard                     ║│
│  ║ Today's operations            ║│
│  ║ [     New Order     ] [🔔][👤]║│
│  ║ [   Quick Scan      ]         ║│
│  ╚═══════════════════════════════╝│
│                                   │
│  ┌────────────┐ ┌────────────┐   │
│  │   Today    │ │   Active   │   │
│  │     12     │ │      8     │   │
│  └────────────┘ └────────────┘   │
│  ┌────────────┐ ┌────────────┐   │
│  │   Ready    │ │  Awaiting  │   │
│  │      3     │ │      2     │   │
│  └────────────┘ └────────────┘   │
│                                   │
│  ╔════════════════════════════╗  │
│  ║      Chart (Stacked)       ║  │
│  ║                            ║  │
│  ╚════════════════════════════╝  │
│                                   │
│  ╔════════════════════════════╗  │
│  ║      Chart (Stacked)       ║  │
│  ║                            ║  │
│  ╚════════════════════════════╝  │
│                                   │
│  [Recent Orders - Scroll→]        │
│                                   │
│ ┌─────────────────────────────┐  │
│ │  🏠    📦₂   🎯    📱    👥  │  │
│ │ Dash Orders Svcs Scan Cust  │  │
│ └─────────────────────────────┘  │
└───────────────────────────────────┘
```

## Queue Page

### Desktop
```
┌──────────────────────────────────────────────────────────────┐
│  Orders                                                       │
│  5 orders in total. Select an order to manage it.            │
│  [All 5] [Pending 2] [Accepted 1] [Processing 0] [Ready 2]  │
│  [Search...] [All payments ▾] [Newest first ▾]              │
│                                                               │
│  ┌────────┐  ┌────────┐  ┌────────┐                         │
│  │Order 1 │  │Order 2 │  │Order 3 │                         │
│  │#LG-123 │  │#LG-124 │  │#LG-125 │                         │
│  │        │  │        │  │        │                         │
│  │Customer│  │Customer│  │Customer│                         │
│  │Service │  │Service │  │Service │                         │
│  │₱150.00 │  │₱200.00 │  │₱180.00 │                         │
│  │[Action]│  │[Action]│  │[Action]│                         │
│  └────────┘  └────────┘  └────────┘                         │
└──────────────────────────────────────────────────────────────┘
```

### Mobile
```
┌──────────────────────────────────┐
│  Orders                          │
│  5 orders total                  │
│                                  │
│  < [All] [Pending] [Accept] >   │
│                                  │
│  [      Search...            ]   │
│  [   All payments ▾          ]   │
│  [   Newest first ▾          ]   │
│                                  │
│  ┌──────────────────────────┐   │
│  │ Order #LG-123            │   │
│  │ [Ready] · 2h ago         │   │
│  │                          │   │
│  │ 👤 John Doe              │   │
│  │    0912-345-6789         │   │
│  │                          │   │
│  │ 🎽 Wash & Fold           │   │
│  │    3.5 kg                │   │
│  │                          │   │
│  │ [████████░░░░]           │   │
│  │                          │   │
│  │ ₱150.00  Paid            │   │
│  │          [Scan to release]│   │
│  └──────────────────────────┘   │
│                                  │
│  ┌──────────────────────────┐   │
│  │ Order #LG-124            │   │
│  │ [Pending] · 1h ago       │   │
│  │ ...                      │   │
│  └──────────────────────────┘   │
│                                  │
│ ┌────────────────────────────┐  │
│ │ 🏠  📦₂  🎯  📱  👥  ⋯    │  │
│ └────────────────────────────┘  │
└──────────────────────────────────┘
```

## Order Details Dialog

### Desktop
```
┌─────────────────────────────────────────────────────────────────┐
│  ORDER DETAILS · Order #LG-123                              [✕] │
│  John Doe · Wash & Fold                                         │
│  [Ready] [Paid] [3.5 kg final]                     ₱150.00     │
├─────────────────────────────────────────────────────────────────┤
│  [○──○──●──○──○──○──○──○]                                      │
│   Received → Weighed → Paid → ... → Released                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌────────────────────┐  ┌───────────────────────────────┐    │
│  │ Change Status      │  │ Order & Pricing Summary        │    │
│  │                    │  │                                │    │
│  │ Current: Ready     │  │ Service: Wash & Fold           │    │
│  │ Next: Release      │  │ Rate: ₱50/kg                   │    │
│  │                    │  │ Weight: 3.5 kg (final)         │    │
│  │ [Scan to release]  │  │ Total: ₱150.00                 │    │
│  │                    │  │                                │    │
│  ├────────────────────┤  ├───────────────────────────────┤    │
│  │ Final Weight       │  │ Customer & Timeline            │    │
│  │ 3.5 kg (locked)    │  │                                │    │
│  │                    │  │ 👤 John Doe                    │    │
│  ├────────────────────┤  │ 📱 0912-345-6789               │    │
│  │ Payment            │  │ 📅 Booked: 2 hours ago         │    │
│  │ Paid · ₱150.00     │  │ 🕐 Received: 1 hour ago        │    │
│  │ GCash · Ref:123    │  │                                │    │
│  └────────────────────┘  └───────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### Mobile
```
┌──────────────────────────────────┐
│  ORDER DETAILS               [✕] │
│  Order #LG-123                   │
│  John Doe · Wash & Fold          │
│  [Ready] [Paid] [3.5 kg]         │
│            ~₱150.00              │
├──────────────────────────────────┤
│  [○──○──●──○]                    │
│  [○──○──○──○]                    │
│  Received → ... → Released       │
├──────────────────────────────────┤
│  ▼ Change Status                 │
│  Current: Ready for Pickup       │
│  Next: Release (Scan QR)         │
│                                  │
│  [   Scan to Release   ]         │
│                                  │
│  ▼ Final Weight                  │
│  3.5 kg (locked)                 │
│                                  │
│  ▼ Payment                       │
│  Status: Paid                    │
│  Amount: ₱150.00                 │
│  Method: GCash                   │
│  Ref: 123456789                  │
│                                  │
│  ▼ Order Summary                 │
│  Service: Wash & Fold            │
│  Rate: ₱50/kg                    │
│  Weight: 3.5 kg                  │
│  Total: ₱150.00                  │
│                                  │
│  ▼ Customer Info                 │
│  Name: John Doe                  │
│  Phone: 0912-345-6789            │
│  Booked: 2 hours ago             │
│  Received: 1 hour ago            │
│                                  │
└──────────────────────────────────┘
```

## Customers Page

### Desktop Table
```
┌────────────────────────────────────────────────────────────────────┐
│  Customer │ Phone          │ # │ Active │ Last Order │ Loyalty │   │
├────────────────────────────────────────────────────────────────────┤
│  👤 John  │ 0912-345-6789  │12 │   2    │ Jan 15     │ ████░░  │[View]│
│    Doe    │                │   │        │            │  8/10   │   │
│           │ [Active]       │   │        │            │         │   │
├────────────────────────────────────────────────────────────────────┤
│  👤 Jane  │ 0923-456-7890  │ 5 │   0    │ Dec 20     │ ███░░░  │[View]│
│    Smith  │                │   │        │            │  5/10   │   │
│           │ [Returning]    │   │        │            │         │   │
└────────────────────────────────────────────────────────────────────┘
```

### Mobile Table (Condensed)
```
┌──────────────────────────────────┐
│  Customer          │  #  │ View  │
├──────────────────────────────────┤
│  👤 John Doe       │ 12  │[View] │
│     0912-345-6789  │ Jan │       │
│     [Active]       │ 2·8 │       │
├──────────────────────────────────┤
│  👤 Jane Smith     │  5  │[View] │
│     0923-456-7890  │ Dec │       │
│     [Returning]    │ 0·5 │       │
└──────────────────────────────────┘

Legend: "2·8" = 2 active orders · 8/10 loyalty
```

## Pickup/Scan Page

### Desktop
```
┌─────────────────────────────────────────────────────────────┐
│  ┌────────────────────┐  ┌───────────────────────────────┐ │
│  │ Verify Pickup QR   │  │ Ready for Pickup              │ │
│  │                    │  │ 3 orders                      │ │
│  │  ┌──────────────┐  │  │                               │ │
│  │  │  [CAMERA]    │  │  │  ┌─────────────────────────┐  │ │
│  │  │  [QR VIEW]   │  │  │  │ #LG-123 · John Doe      │  │ │
│  │  │              │  │  │  │ Wash & Fold · 3.5 kg    │  │ │
│  │  │  Scan code   │  │  │  │ ₱150.00 · Paid          │  │ │
│  │  │              │  │  │  │ Scan QR to release      │  │ │
│  │  └──────────────┘  │  │  └─────────────────────────┘  │ │
│  │                    │  │                               │ │
│  │  [Use Camera]      │  │  ┌─────────────────────────┐  │ │
│  │  [Decode Image]    │  │  │ #LG-124 · Jane Smith    │  │ │
│  │                    │  │  │ ...                     │  │ │
│  │  Token: [______]   │  │  └─────────────────────────┘  │ │
│  │  [Verify Token]    │  │                               │ │
│  └────────────────────┘  │  Recent Scans                 │ │
│                          │  ● #LG-100 · 2:30 PM         │ │
│                          │  ● #LG-099 · 1:15 PM         │ │
│                          └───────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Mobile (Stacked)
```
┌──────────────────────────────────┐
│  Scan                            │
│  3 orders ready for pickup       │
│                                  │
│  Verify Pickup QR                │
│                                  │
│  ┌────────────────────────────┐  │
│  │      [CAMERA VIEW]         │  │
│  │                            │  │
│  │   Position QR in frame     │  │
│  │                            │  │
│  └────────────────────────────┘  │
│                                  │
│  [      Use Camera      ]        │
│  [    Decode QR Image   ]        │
│                                  │
│  Secure Token                    │
│  [                        ]      │
│  [    Verify Token    ]          │
│                                  │
│  ▼ Ready for Pickup (3)          │
│  ┌────────────────────────────┐  │
│  │ #LG-123                    │  │
│  │ John Doe · Wash & Fold     │  │
│  │ 3.5 kg · ₱150.00 · Paid    │  │
│  │ Scan customer QR           │  │
│  └────────────────────────────┘  │
│                                  │
│  ▼ Recent Scans (2)              │
│  ● #LG-100 · 2:30 PM            │  │
│  ● #LG-099 · 1:15 PM            │  │
│                                  │
│ ┌────────────────────────────┐  │
│ │ 🏠  📦₂  🎯  📱  👥  ⋯    │  │
│ └────────────────────────────┘  │
└──────────────────────────────────┘
```

## Profile Page

### Desktop
```
┌─────────────────────────────────────────────────────────────┐
│  ┌───────────┐  ┌────────────────────────────────────────┐ │
│  │ SIDEBAR   │  │ PROFILE CONTENT                        │ │
│  │           │  │                                        │ │
│  │  ┌─────┐  │  │  My Profile                           │ │
│  │  │ 👤  │  │  │                                        │ │
│  │  └─────┘  │  │  Full Name                            │ │
│  │  John Doe │  │  [John Doe                        ]   │ │
│  │  Staff    │  │                                        │ │
│  │  [Signed] │  │  Phone                                │ │
│  │           │  │  [0912-345-6789               ]       │ │
│  │  Profile  │  │                                        │ │
│  │  Password │  │  Work Email (locked)                  │ │
│  │  Help     │  │  [john@laundrygo.com          ]       │ │
│  │  Terms    │  │                                        │ │
│  │           │  │  [Save Changes] [Cancel]              │ │
│  │  Log Out  │  │                                        │ │
│  └───────────┘  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Mobile (Stacked)
```
┌──────────────────────────────────┐
│  Profile                         │
│                                  │
│  ┌────────────────────────────┐  │
│  │       👤                   │  │
│  │     John Doe               │  │
│  │     Counter Staff          │  │
│  │     [● Signed in]          │  │
│  └────────────────────────────┘  │
│                                  │
│  Navigation                      │
│  ┌──────────┐ ┌──────────┐      │
│  │👤Profile │ │🔒Password│      │
│  └──────────┘ └──────────┘      │
│  ┌──────────┐ ┌──────────┐      │
│  │❓ Help   │ │📋 Terms  │      │
│  └──────────┘ └──────────┘      │
│                                  │
│  My Profile                      │
│                                  │
│  Full Name                       │
│  [John Doe               ]       │
│                                  │
│  Phone                           │
│  [0912-345-6789          ]       │
│                                  │
│  Work Email (locked)             │
│  [john@laundrygo.com     ]       │
│                                  │
│  [      Save Changes      ]      │
│  [        Cancel          ]      │
│                                  │
│  [        Log Out         ]      │
│                                  │
│ ┌────────────────────────────┐  │
│ │ 🏠  📦₂  🎯  📱  👥  ⋯    │  │
│ └────────────────────────────┘  │
└──────────────────────────────────┘
```

## Color Reference

### Status Colors (Maintained)
```
┌────────────┬───────────┬─────────────┐
│   Status   │ Background│  Text Color │
├────────────┼───────────┼─────────────┤
│ Pending    │ #FFF4D6   │ #8C5C00     │
│ Received   │ #E0F2FE   │ #075985     │
│ Paid       │ #D1FAE5   │ #065F46     │
│ Processing │ #CFF0F7   │ #0E4F6B     │
│ Ready      │ #CCFBF1   │ #115E59     │
│ Released   │ #E6F5F4   │ #133434     │
│ Rejected   │ #FEE2E2   │ #991B1B     │
└────────────┴───────────┴─────────────┘
```

### Theme Colors (Maintained)
```
Primary Teal:   #0F766E  ███████
Teal Light:     #16797E  ███████
Teal Soft:      #E6F6F7  ███████
Background:     #F8FAFC  ███████
Surface:        #FFFFFF  ███████
Border:         #E2E8F0  ███████
Text Primary:   #0F172A  ███████
Text Muted:     #64748B  ███████
```

## Touch Targets

### Minimum Sizes
```
Desktop:  36x36px minimum
Tablet:   40x40px minimum
Mobile:   44x44px minimum (WCAG 2.1 compliant)

Example Button:
┌──────────────┐
│              │  44px height on mobile
│   Tap Area   │  Adequate padding
│              │  
└──────────────┘
  Full width
```

## Responsive Images

### Service Cards
```
Desktop:   120x120px
Tablet:    100x100px
Mobile:     80x80px

[Responsive scaling maintained aspect ratio]
```

---

## Summary of Visual Changes

### What Changed
✅ Layout adapts to screen size
✅ Navigation switches between sidebar and bottom bar
✅ Grid columns adjust (4→2→1)
✅ Tables show/hide columns
✅ Buttons resize and stack
✅ Dialogs become full-screen on mobile

### What Stayed the Same
✅ All colors (teal, white, gray)
✅ All fonts (Inter family)
✅ All icons (Lucide icons)
✅ All status badges
✅ All functionality
✅ All data displayed
✅ All form validations
✅ All API calls

---

**Visual Reference Complete** - See actual implementation in browser DevTools for live responsive behavior.
