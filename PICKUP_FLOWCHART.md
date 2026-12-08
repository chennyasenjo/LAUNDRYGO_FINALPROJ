# 📊 PICKUP FLOWCHART - Online vs Walk-In

## 🔄 COMPLETE PICKUP COMPARISON

```
                    ORDER READY FOR PICKUP
                            │
                ┌───────────┴───────────┐
                │                       │
         ONLINE CUSTOMER         WALK-IN CUSTOMER
         (has account)           (no account)
                │                       │
                │                       │
        ┌───────▼───────┐       ┌──────▼──────┐
        │ Receives QR   │       │ No QR code  │
        │ via Email/SMS │       │ No email    │
        └───────┬───────┘       └──────┬──────┘
                │                       │
                │                       │
        ┌───────▼────────┐      ┌──────▼─────────┐
        │ Customer comes │      │ Customer comes │
        │ to shop with   │      │ to shop        │
        │ QR code        │      │ (remembers     │
        │                │      │  phone/name)   │
        └───────┬────────┘      └──────┬─────────┘
                │                       │
                │                       │
      ┌─────────▼─────────┐    ┌────────▼────────┐
      │ STAFF: Opens      │    │ STAFF: Opens    │
      │ "Pickup" page     │    │ "Staff Queue"   │
      │                   │    │                 │
      │ 📱 Scans QR code │    │ 🔍 Searches by: │
      │ with camera       │    │  - Name         │
      │                   │    │  - Phone        │
      │                   │    │  - Order Code   │
      └─────────┬─────────┘    └────────┬────────┘
                │                       │
                │                       │
       ┌────────▼────────┐     ┌────────▼────────┐
       │ System verifies:│     │ Staff finds     │
       │ ✅ Token valid  │     │ order manually  │
       │ ✅ Order paid   │     │                 │
       │ ✅ Order ready  │     │ Clicks "View"   │
       └────────┬────────┘     └────────┬────────┘
                │                       │
                │                       │
        ┌───────▼────────┐      ┌──────▼─────────┐
        │ Shows order    │      │ Order details  │
        │ details        │      │ screen shows:  │
        │                │      │ ✅ Paid        │
        │ [Confirm       │      │ ✅ Ready       │
        │  Release]      │      │                │
        │                │      │ [Release       │
        │                │      │  Order]        │
        └───────┬────────┘      └──────┬─────────┘
                │                       │
                └───────────┬───────────┘
                            │
                    ┌───────▼───────┐
                    │ Staff clicks  │
                    │ release button│
                    └───────┬───────┘
                            │
                    ┌───────▼────────┐
                    │ Order status   │
                    │ → "released"   │
                    │                │
                    │ ReleasedAt set │
                    └───────┬────────┘
                            │
                    ┌───────▼────────┐
                    │ Customer gets  │
                    │ laundry        │
                    │                │
                    │ DONE! ✅       │
                    └────────────────┘
```

---

## 🎯 KEY DIFFERENCES

### **1. ENTRY POINT**

| Customer Type | Staff Uses | Why? |
|---------------|------------|------|
| **Online** | Pickup page (QR scanner) | Fast QR verification |
| **Walk-In** | Staff Queue | Manual search needed |

---

### **2. VERIFICATION METHOD**

#### **Online Customer (QR Scan):**
```
┌─────────────────────────────────────┐
│  📱 Pickup Page                     │
├─────────────────────────────────────┤
│  [🎥 Camera shows QR]               │
│                                     │
│  BEEP! 🔊                          │
│                                     │
│  ✅ Token: abc123xyz                │
│  ✅ Order: LG-20261208-ABC123       │
│  ✅ Customer: Maria Santos          │
│  ✅ Status: Paid & Ready            │
│                                     │
│  [Confirm Release] ← Click          │
└─────────────────────────────────────┘

Time: ~5 seconds ⚡
```

#### **Walk-In Customer (Manual):**
```
┌─────────────────────────────────────┐
│  📋 Staff Queue                     │
├─────────────────────────────────────┤
│  Search: [Juan Dela Cruz______] 🔍 │
│                                     │
│  ┌───────────────────────────────┐ │
│  │ LG-20261208-ABC123            │ │
│  │ Juan Dela Cruz                │ │
│  │ 09123456789                   │ │
│  │ Status: Ready for pickup      │ │
│  │ [View] ← Click                │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│  📄 Order Details                   │
├─────────────────────────────────────┤
│  Order Code: LG-20261208-ABC123     │
│  Customer: Juan Dela Cruz           │
│  Phone: 09123456789                 │
│  Service: Wash, Dry & Fold          │
│  Weight: 6.0 kg                     │
│  Total: ₱180.00                     │
│  Payment: Paid ✅                   │
│  Status: Ready for pickup           │
│                                     │
│  [Release Order] ← Click            │
└─────────────────────────────────────┘

Time: ~30 seconds 🕐
```

---

## 🔐 SECURITY COMPARISON

### **Online (QR Code):**
```
Security Features:
✅ Token expires after 7 days
✅ One-time use only
✅ Cannot be reused
✅ Cryptographically signed
✅ Validated against database
✅ Linked to specific order

Attack Prevention:
❌ Cannot guess token (32 random bytes)
❌ Cannot forge token (encrypted)
❌ Cannot reuse token (marked as used)
```

### **Walk-In (Manual):**
```
Security Features:
✅ Staff verifies customer identity
✅ Staff checks order details
✅ Staff confirms payment status
✅ Staff validates pickup time

Vulnerabilities:
⚠️ Relies on staff diligence
⚠️ No automated validation
⚠️ Could release to wrong person
⚠️ Requires trust in staff

Mitigation:
✅ Show customer photo (if uploaded)
✅ Verify phone number
✅ Ask security questions
✅ Check government ID
```

---

## 📱 TECHNICAL IMPLEMENTATION

### **Database Schema:**

```sql
-- Orders table
CREATE TABLE Orders (
    OrderId INT PRIMARY KEY,
    OrderCode NVARCHAR(50),
    CustomerUserId BIGINT NULL,  -- ← NULL for walk-in!
    CustomerNameSnapshot NVARCHAR(120),
    CustomerPhoneSnapshot NVARCHAR(32),
    -- ... other fields
);

-- PickupTokens table (for QR codes)
CREATE TABLE PickupTokens (
    PickupTokenId INT PRIMARY KEY,
    OrderId INT FOREIGN KEY REFERENCES Orders,
    TokenHash NVARCHAR(100),
    ProtectedToken NVARCHAR(500),
    UsedAt DATETIMEOFFSET NULL,
    RevokedAt DATETIMEOFFSET NULL,
    ExpiresAt DATETIMEOFFSET,
    -- ... other fields
);
```

### **QR Token Generation:**

```csharp
// When order reaches "ready_for_pickup"
var rawToken = WebEncoders.Base64UrlEncode(
    RandomNumberGenerator.GetBytes(32)
);

var pickupToken = new PickupToken {
    OrderId = order.OrderId,
    TokenHash = SHA256(rawToken),
    ProtectedToken = AES_Encrypt(rawToken),
    ExpiresAt = DateTime.UtcNow.AddDays(7),
    UsedAt = null,
    RevokedAt = null
};

db.PickupTokens.Add(pickupToken);
```

### **QR Scan Verification:**

```csharp
// POST /api/staff/pickup/verify
var tokenHash = SHA256(scannedToken);

var token = db.PickupTokens
    .Include(t => t.Order)
    .Where(t => t.TokenHash == tokenHash)
    .Where(t => t.UsedAt == null)      // Not used
    .Where(t => t.RevokedAt == null)   // Not revoked
    .Where(t => t.ExpiresAt > now)     // Not expired
    .SingleOrDefault();

if (token == null) 
    return "Invalid QR code";

if (token.Order.Status != "ready_for_pickup")
    return "Order not ready";

if (!token.Order.IsPaid)
    return "Order not paid";

return "Verified! Ready to release.";
```

### **Manual Release (Walk-In):**

```csharp
// Staff searches in Queue, then clicks Release
// No token verification needed!

var order = db.Orders
    .Where(o => o.OrderCode == orderCode)
    .SingleOrDefault();

if (order.Status != "ready_for_pickup")
    return "Order not ready";

if (!order.IsPaid)
    return "Order not paid";

// No QR token check!
order.Status = "released";
order.ReleasedAt = DateTime.UtcNow;

db.SaveChanges();
return "Released!";
```

---

## 💡 WHY TWO METHODS?

### **Reason 1: Customer Types**
```
Online customers (60-80%):
- Tech-savvy
- Has smartphone
- Has email
- Prefers automation
→ QR code perfect! ✅

Walk-in customers (20-40%):
- May not have smartphone
- May not have email
- Prefers personal service
→ Manual release needed! ✅
```

### **Reason 2: Fallback**
```
What if...
❌ Customer lost QR code?
❌ Customer's phone died?
❌ QR code expired?
❌ Email not received?

→ Manual release saves the day! ✅
```

### **Reason 3: Business Flexibility**
```
Shop can serve:
✅ Tech customers (QR scan)
✅ Traditional customers (walk-in)
✅ Emergency cases (lost QR)
✅ All scenarios covered!
```

---

## 🎯 STAFF TRAINING GUIDE

### **For Online Customers:**
```
1. Customer shows QR on phone
2. Open "Pickup" page
3. Click "Scan QR Code"
4. Point camera at QR
5. Wait for BEEP
6. Verify customer name on screen
7. Click "Confirm Release"
8. Hand over laundry
9. Done! ✅
```

### **For Walk-In Customers:**
```
1. Customer says "I'm here to pick up"
2. Ask: "Order code or name?"
3. Open "Staff Queue"
4. Search by name/phone/code
5. Click order → "View Details"
6. Verify customer:
   - Check phone number
   - Ask security question
   - Check ID if needed
7. Click "Release Order"
8. Hand over laundry
9. Done! ✅
```

---

## ✅ FINAL SUMMARY

| Aspect | Online (QR) | Walk-In (Manual) |
|--------|-------------|------------------|
| **Speed** | ⚡ 5 sec | 🕐 30 sec |
| **Security** | 🔒 High | ⚠️ Medium |
| **Convenience** | 📱 Easy | 🤷 Requires search |
| **Tech Required** | Smartphone | None |
| **Automation** | ✅ Yes | ❌ No |
| **Reliability** | ✅ Always works | ⚠️ Depends on staff |
| **Coverage** | 60-80% customers | 20-40% customers |

**Both methods are needed** to serve ALL customer types! 🎯

Klaro na gyud karon? 😊
