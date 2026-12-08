# Testing Walk-in Order Manual Release

## ✅ What Was Fixed
Walk-in customers can now be released from "Ready for Pickup" status without QR code scanning.

## 🧪 How to Test

### Option 1: Test with Existing Order (Maria)
If Maria's order (LG-20261208-909C9BEF0F7E42DC) is still at "Ready for Pickup":

1. Open Staff Portal
2. Go to Queue/Orders
3. Click on Maria's order
4. You should see:
   - ✅ Message: "This is a walk-in order. Use the Release Order button below to manually release the order."
   - ✅ Green "Release Order" button
5. Click "Release Order"
6. Order should move to "Released" status

### Option 2: Create New Walk-in Order

1. **Create Walk-in Order**
   - Go to Staff Portal → "New Walk-in"
   - Customer name: "Test Customer"
   - Phone: (optional)
   - Service: Any service (e.g., Regular Laundry)
   - Estimated weight: 5 kg
   - Payment method: Cash
   - Click "Create Order"

2. **Process the Order**
   - Find the new order in Queue
   - Click on it to open details
   - Status should be "Received"

3. **Record Weight**
   - Scroll to "Final weight" section
   - Enter actual weight: 5 kg
   - Click "Save weight"

4. **Confirm Payment**
   - Status should now be "Weighed"
   - Scroll to "Payment" section
   - Method: Cash
   - Amount: (automatically calculated)
   - Click "Confirm ₱XX.XX payment"

5. **Advance to Washing/Drying/Folding**
   - Click "Advance to Next Stage" button 3 times
   - Order status: Paid → Washing → Drying → Folding

6. **Advance to Ready for Pickup**
   - Click "Advance to Next Stage" one more time
   - Order status: Ready for Pickup

7. **Test Manual Release** ✨
   - You should see:
     - Message: "This is a walk-in order. Use the Release Order button below..."
     - Green "Release Order" button
   - Click "Release Order"
   - ✅ Success message: "Walk-in order released successfully."
   - ✅ Order status: Released
   - ✅ Order disappears from active queue

## 🔍 What to Verify

### For Walk-in Orders (source = "walk_in"):
- ✅ Shows "Release Order" button at "Ready for Pickup" status
- ✅ Shows walk-in-specific message (not QR code message)
- ✅ Clicking "Release Order" moves order to "Released"
- ✅ Order type shows "Walk-in"

### For Online Orders (source = "booking"):
- ✅ Shows QR code message: "Payment must be confirmed before release. Use Scan to verify the customer QR code."
- ✅ Does NOT show "Release Order" button
- ✅ Must use Scan feature for release
- ✅ Order type shows "Booking"

## 🐛 If Something Goes Wrong

### Error: "Manual release is only available for walk-in orders"
- This is correct behavior for online orders
- Online orders must use QR code scanning

### Error: "Order must be in 'Ready for Pickup' status"
- Advance the order through workflow first
- Order must reach "Ready for Pickup" before release

### Error: "Payment must be confirmed before release"
- Confirm payment first in the Payment section
- Status must show "Paid"

### Button not visible
- Check order type is "Walk-in" (not "Booking")
- Check order status is "Ready for Pickup"
- Check payment state is "Paid"
- Refresh the page

## 📊 Before and After

### BEFORE (Broken)
```
Walk-in order at "Ready for Pickup"
↓
UI says: "Use Scan to verify the customer QR code."
↓
❌ Walk-in customer has no QR code
↓
❌ Order stuck - cannot be released
```

### AFTER (Fixed)
```
Walk-in order at "Ready for Pickup"
↓
UI says: "This is a walk-in order. Use the Release Order button..."
↓
Click "Release Order" button
↓
✅ Order released successfully
```

## 🎯 Success Criteria
- [x] Walk-in orders show manual release button
- [x] Online orders still require QR scanning
- [x] Payment must be confirmed before release
- [x] Order moves to "Released" status
- [x] Activity log records manual release
- [x] No errors in browser console

## 🚀 Backend Auto-Reload
The backend should automatically reload when you save changes. If the new endpoint doesn't work:
1. Stop the backend server (Ctrl+C in terminal)
2. Restart it: `dotnet run` in backend/LaundryGo.Api folder
3. Test again
