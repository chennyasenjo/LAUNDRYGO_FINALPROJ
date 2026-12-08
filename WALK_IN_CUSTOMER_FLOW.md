# 👥 WALK-IN CUSTOMER FLOW - LaundryGo System

## 📋 OVERVIEW

Ang **Walk-In Customer Flow** kay para sa mga customers nga WALA online account pero gusto mag-pa-laundry sa shop. Ang STAFF ang mag-create sa ilang order manually.

---

## 🎯 KEY CONCEPT

**Walk-In vs Online Customer:**

| Type | Description | Account | Who Creates Order |
|------|-------------|---------|-------------------|
| **Online Customer** | May account, naka-login | ✅ Yes | Customer mismo (via website/app) |
| **Walk-In Customer** | Walay account, nag-adto sa shop | ❌ No | Staff member (via Staff Portal) |

---

## 🔄 COMPLETE WALK-IN FLOW

### **STEP 1: Customer Arrives at Shop** 🚶
```
Customer walks into LaundryGo shop
   ↓
Customer brings laundry items
   ↓
Customer approaches counter
```

---

### **STEP 2: Staff Opens Walk-In Booking Form** 💻
```
Staff logs into Staff Portal
   ↓
Staff clicks "New Walk-In Order" button
   ↓
Walk-in booking dialog opens
```

**Location:** `frontend/src/pages/staff/WalkInBooking.jsx`

**UI Elements:**
- 📋 Dialog/Modal form
- 🏷️ Title: "New walk-in" (Counter Order)
- ❌ Close button

---

### **STEP 3: Staff Collects Customer Information** 📝

Staff asks customer and fills out form:

#### **A. Customer Details**
```
┌─────────────────────────────────────┐
│ Customer name: [Juan Dela Cruz     ]│
│ Phone:        [09123456789        ]│
└─────────────────────────────────────┘
```

**Validation:**
- **Name:** Letters and spaces only, max 120 characters
- **Phone:** Must be 11 digits starting with `09` (09XXXXXXXXX)

**Code:**
```javascript
const NAME_RE = /^\p{L}+(?:\s+\p{L}+)*$/u;
const PHONE_RE = /^09\d{9}$/;
```

---

#### **B. Service Selection** 🧺
```
┌─────────────────────────────────────┐
│ Service:  [Wash, Dry & Fold ▼    ]│
│ Price:    [₱30.00 / kg            ]│
└─────────────────────────────────────┘
```

**Available Services:**
- Wash, Dry & Fold (₱30/kg)
- Heavy Laundry (₱40/kg)
- Wash, Dry & Press (₱50/kg)
- Press/Ironing Only (₱45/kg)
- Delicates & Handwash (₱55/kg)
- Comforters & Curtains (₱70/kg)

**Features:**
- Dropdown shows only **ACTIVE** services
- Price automatically shows when service is selected
- Price is per kilogram

---

#### **C. Weight Input** ⚖️
```
┌─────────────────────────────────────┐
│ Weight (kg): [5.5                 ]│
└─────────────────────────────────────┘
```

**Validation:**
- **Minimum:** 0.5 kg (default) or service-specific minimum
- **Maximum:** 50 kg (default)
- **Format:** Decimal allowed (e.g., 5.5 kg)

**Example:**
```
Service: Wash, Dry & Fold
Minimum: 3 kg
Weight entered: 5.5 kg ✅

If weight < 3 kg → ERROR ❌
```

---

#### **D. Payment Method** 💰
```
┌─────────────────────────────────────┐
│ Payment: [Cash ▼                  ]│
│ Options: Cash / GCash              │
└─────────────────────────────────────┘
```

**Options:**
- **Cash** - Bayad sa counter or upon pickup
- **GCash** - Customer will send via GCash

---

#### **E. Notes (Optional)** 📄
```
┌─────────────────────────────────────┐
│ Notes: [Separate whites from colors]│
│        [Handle with care           ]│
│        Max 200 characters          │
└─────────────────────────────────────┘
```

---

#### **F. Estimated Total** 💵
```
┌─────────────────────────────────────┐
│ Estimated total:        ₱165.00    │
│                                     │
│ Final total is recalculated         │
│ after weighing.                     │
└─────────────────────────────────────┘
```

**Calculation:**
```
Estimated Total = Weight × Price Per Kg
Example: 5.5 kg × ₱30/kg = ₱165.00
```

**Important:** This is ESTIMATED only! Final total is computed after accurate weighing.

---

### **STEP 4: Staff Creates the Order** ✅

Staff clicks **"Create order"** button:

```
Form validation runs
   ↓
If valid → Send to backend
   ↓
Backend creates order record
   ↓
Order assigned status: "received"
   ↓
Order code generated: LG-20261208-ABC123
   ↓
Order appears in Staff Queue
```

**Backend Endpoint:**
```
POST /api/staff/orders/walk-in
```

**Request Body:**
```json
{
  "customerName": "Juan Dela Cruz",
  "customerPhone": "09123456789",
  "serviceCode": "wash-dry-fold",
  "estimatedWeightKg": 5.5,
  "preferredPaymentMethod": "Cash",
  "notes": "Separate whites from colors"
}
```

**Backend Logic:**
1. Validates all inputs
2. Checks if service is active
3. Verifies weight within limits
4. Creates Order record in database
5. Sets initial status to "received"
6. Generates unique order code
7. Records creation timestamp
8. Saves estimated total
9. Returns success response

**Database Record Created:**
```sql
INSERT INTO Orders (
  OrderCode,
  CustomerNameSnapshot,
  CustomerPhoneSnapshot,
  ServiceId,
  EstimatedWeightKg,
  EstimatedTotal,
  PreferredPaymentMethod,
  Source,
  OrderStatusId,
  RequestedAt,
  CreatedByUserId,
  CreatedAt,
  UpdatedAt
) VALUES (
  'LG-20261208-ABC123',
  'Juan Dela Cruz',
  '09123456789',
  1, -- Wash, Dry & Fold service ID
  5.5,
  165.00,
  'Cash',
  'walk_in',
  1, -- "received" status ID
  '2026-12-08 10:30:00',
  123, -- Staff user ID
  '2026-12-08 10:30:00',
  '2026-12-08 10:30:00'
);
```

---

### **STEP 5: Order Processing Begins** 🔄

The order now follows the standard processing flow:

```
┌─────────────────────────────────────────────────┐
│                                                 │
│  received → washing → drying → folding →        │
│  ready_for_pickup → released                    │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 📊 ORDER LIFECYCLE

### **Status 1: RECEIVED** ✅
```
Order created by staff
Customer's laundry received at counter
Waiting for staff to accept and start processing
```

**Staff Actions:**
- Accept order → Move to weighing
- Reject order (if needed)

---

### **Status 2: WEIGHING/PAID** ⚖️💰
```
Staff weighs the actual laundry
Records actual weight
System recalculates final total
Customer pays (Cash or GCash)
Payment confirmed
```

**Example:**
```
Estimated: 5.5 kg → ₱165.00
Actual:    6.0 kg → ₱180.00 (final total)
```

**Staff Actions:**
- Record actual weight: `POST /api/staff/orders/{orderCode}/weight`
- Confirm payment: `POST /api/staff/orders/{orderCode}/confirm-payment`

---

### **Status 3: WASHING** 🧺
```
Laundry is being washed
Staff marks when washing starts
```

**Staff Action:**
- Advance to washing: `POST /api/staff/orders/{orderCode}/advance`

---

### **Status 4: DRYING** 🌬️
```
Laundry is being dried
```

**Staff Action:**
- Advance to drying

---

### **Status 5: FOLDING** 📦
```
Laundry is being folded/ironed
Preparing for customer pickup
```

**Staff Action:**
- Advance to folding

---

### **Status 6: READY FOR PICKUP** 🎉
```
Order is ready!
Customer can come pick up
Pickup QR code available
```

**Customer receives:**
- SMS/Email notification (if phone/email provided)
- Pickup QR code (if they have account)

**For Walk-In:**
- Staff calls customer via phone
- Customer comes to shop
- Staff manually releases order

---

### **Status 7: RELEASED** ✅
```
Customer picked up the laundry
Order completed
Transaction closed
```

**Staff Actions:**
- For walk-in: Manually mark as released
- For online customers: Scan pickup QR code

---

## 🆚 WALK-IN vs ONLINE CUSTOMER COMPARISON

| Feature | Walk-In Customer | Online Customer |
|---------|------------------|-----------------|
| **Account** | ❌ No account | ✅ Has account |
| **Order Creation** | Staff creates | Customer creates |
| **Order Form** | Staff Portal | Customer Portal |
| **Payment** | At shop (Cash/GCash) | Pre-pay online or at shop |
| **Notification** | Phone call | SMS + Email + App |
| **Pickup QR** | ❌ Manual release | ✅ QR code scan |
| **Order Tracking** | ❌ No tracking | ✅ Real-time tracking |
| **History** | ❌ No history | ✅ Full order history |

---

## 🔑 KEY ADVANTAGES OF WALK-IN FLOW

### **For Customers:**
1. ✅ No need to create account
2. ✅ Quick and easy
3. ✅ Just walk in with laundry
4. ✅ No app installation needed

### **For Shop:**
1. ✅ Serve walk-in customers immediately
2. ✅ Capture more business (not everyone wants online account)
3. ✅ Staff has full control
4. ✅ Can assist customers in person

### **For Staff:**
1. ✅ One interface for all orders (walk-in + online)
2. ✅ Easy order creation form
3. ✅ Validation helps prevent errors
4. ✅ All orders visible in queue

---

## 💡 BUSINESS RULES

### **Minimum Order Weight:**
```
Default: 0.5 kg
Service-specific: May override (e.g., 3 kg for Wash, Dry & Fold)

Rule: Use the HIGHER of the two
Example:
  Default: 0.5 kg
  Service: 3 kg
  → Minimum = 3 kg ✅
```

### **Maximum Order Weight:**
```
Default: 50 kg
Cannot be exceeded
```

### **Pricing:**
```
Estimated Total = Weight × Price Per Kg
Final Total = Actual Weight × Price Per Kg

Important: Final total may differ!
```

### **Payment Methods:**
```
Walk-In can use:
- Cash (most common)
- GCash (customer sends payment)

Note: Walk-in customers CANNOT use Promo Codes
(Promo codes only for online customers)
```

---

## 🎨 USER INTERFACE

### **Walk-In Booking Dialog:**
```
┌─────────────────────────────────────────────────┐
│  COUNTER ORDER                              [X] │
│  New walk-in                                    │
├─────────────────────────────────────────────────┤
│                                                 │
│  Customer name:    [                         ] │
│  Phone:            [09                       ] │
│                                                 │
│  Service:          [Choose service ▼         ] │
│  Price / Rate:     [₱30.00 / kg             ] │
│                                                 │
│  Weight (kg):      [                         ] │
│  Preferred payment:[Cash ▼                   ] │
│                                                 │
│  Notes:            [                         ] │
│                    [                         ] │
│                    [                         ] │
│                                                 │
│  ┌─────────────────────────────────────────┐  │
│  │ Estimated total              ₱165.00    │  │
│  │ Final total is recalculated after       │  │
│  │ weighing.                                │  │
│  └─────────────────────────────────────────┘  │
│                                                 │
│  [Cancel]              [Create order]          │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 🛠️ TECHNICAL DETAILS

### **Frontend Component:**
```
File: frontend/src/pages/staff/WalkInBooking.jsx
Type: Modal Dialog
State Management: useState hooks
Validation: Real-time + on submit
```

### **Backend Endpoint:**
```
POST /api/staff/orders/walk-in
Auth: Requires staff role
File: backend/LaundryGo.Api/Endpoints/StaffOrderEndpoints.cs
```

### **Database Tables Affected:**
1. **Orders** - Main order record
2. **OrderStatusHistories** - Status change log
3. **Services** - Service details (read only)
4. **Users** - Staff user info (created by)

---

## 🐛 COMMON ERRORS & SOLUTIONS

### **Error 1: "Enter a customer name up to 120 characters"**
**Cause:** Name is empty or too long  
**Solution:** Enter valid name (letters and spaces only)

### **Error 2: "Enter an 11-digit number starting with 09"**
**Cause:** Phone number format invalid  
**Solution:** Use format `09XXXXXXXXX` (exactly 11 digits)

### **Error 3: "Weight must be between X and Y kg"**
**Cause:** Weight below minimum or above maximum  
**Solution:** 
- Check service minimum weight
- Use default minimum (0.5 kg) or service-specific
- Do not exceed 50 kg

### **Error 4: "Choose an available laundry service"**
**Cause:** Selected service is inactive  
**Solution:** Admin must activate service first

---

## ✅ COMPLETE FLOW SUMMARY

```
1. Customer walks into shop
2. Staff opens Walk-In Booking form
3. Staff enters customer details:
   - Name (required)
   - Phone (required, 09XXXXXXXXX)
   - Service (required, must be active)
   - Weight (required, within limits)
   - Payment method (Cash or GCash)
   - Notes (optional)
4. System shows estimated total
5. Staff creates order
6. Backend validates and saves order
7. Order appears in Staff Queue with status "received"
8. Staff accepts order
9. Staff weighs laundry and records actual weight
10. Customer pays (Cash or GCash)
11. Staff confirms payment
12. Order progresses through statuses:
    washing → drying → folding → ready_for_pickup
13. Customer returns to shop
14. Staff releases order manually
15. Order marked as "released"
16. Transaction complete! ✅
```

---

## 🎯 KEY TAKEAWAYS

1. **Walk-In = No Account Required**
2. **Staff Creates Order** (not customer)
3. **Phone Number Required** (for contact)
4. **Weight Limits** (minimum & maximum)
5. **Estimated vs Final Total** (may differ after weighing)
6. **Status Tracking** (same as online orders)
7. **Manual Release** (no QR scan for walk-ins)

---

**Purpose:** Serve customers nga WALA online presence pero gusto mag-pa-laundry! 🧺✨
