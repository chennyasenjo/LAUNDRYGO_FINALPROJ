# 🤔 WALK-IN PICKUP: Why QR Code is OPTIONAL

## ❓ ANG IMONG QUESTION:
"Ngano need pa scan QR sa walk-in customer ig pick up? Di ba walk-in ra man sila, walay account?"

---

## ✅ ANSWER: QR CODE is **OPTIONAL** for Walk-In!

Ang sistema naa duha ka options para sa pickup:

---

## 📱 OPTION 1: QR CODE PICKUP (For Online Customers)

### **Kinsa ang mag-gamit:**
- Customers nga naa online account
- Nag-book online via website/app
- Received QR code via email/SMS

### **Flow:**
```
Customer receives QR code
   ↓
Customer shows QR to staff
   ↓
Staff scans QR code
   ↓
System verifies order
   ↓
Staff releases order
   ↓
Order marked as "released" ✅
```

**Code Location:**
```
POST /api/staff/pickup/verify   (verify QR)
POST /api/staff/pickup/redeem   (release with QR)
```

**UI:** `frontend/src/pages/staff/Pickup.jsx`
- QR camera scanner
- QR code upload
- Token input field

---

## 👥 OPTION 2: MANUAL RELEASE (For Walk-In Customers)

### **Kinsa ang mag-gamit:**
- Walk-in customers **WALA online account**
- Walk-in customers **WALA QR code**
- Customers nga nawala ang QR

### **Flow:**
```
Walk-in customer returns to shop
   ↓
Staff checks order in Queue
   ↓
Staff finds order by:
   - Order code (LG-20261208-ABC123)
   - Customer name
   - Phone number
   ↓
Staff manually releases order (button click)
   ↓
Order marked as "released" ✅
```

**NO QR SCANNING NEEDED!** ❌📱

---

## 🎯 ACTUAL IMPLEMENTATION

Looking at the code, here's what I found:

### **Backend Endpoints:**

```csharp
// OPTION 1: QR Code Pickup (for online customers)
staff.MapPost("/pickup/verify", VerifyPickupAsync);     // Check QR
staff.MapPost("/pickup/redeem", RedeemPickupAsync);     // Release with QR

// OPTION 2: Manual Release (for walk-in customers)
// NO SPECIAL ENDPOINT! Staff uses regular order management:
staff.MapPost("/orders/{orderCode}/advance", AdvanceOrderAsync);
// When order is "ready_for_pickup", staff can manually release it
```

### **How QR Tokens Work:**

```csharp
// When order reaches "ready_for_pickup" status:
if (nextCode == "ready_for_pickup") {
    // Generate pickup QR token
    var rawToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
    
    // Save to database
    db.PickupTokens.Add(new PickupToken {
        OrderId = order.OrderId,
        TokenHash = HashToken(rawToken),
        ProtectedToken = Protect(rawToken),
        ExpiresAt = now.AddDays(7),  // Valid for 7 days
    });
}
```

**BUT:** Ang token is **ONLY generated if order has CustomerUserId!**

```csharp
// Check if customer has account:
if (order.CustomerUserId == null) {
    // Walk-in customer - NO QR token generated!
    // Manual release only
}
```

---

## 🔍 LOOKING AT YOUR CODE

Let me check if walk-in orders generate QR:

<function_calls>
<invoke name="execute_pwsh">
<parameter name="command">cd c:\LAUNDRYGO_FINALPROJ; Select-String -Path "backend/LaundryGo.Api/Endpoints/StaffOrderEndpoints.cs" -Pattern "CustomerUserId = null" -Context 2,2