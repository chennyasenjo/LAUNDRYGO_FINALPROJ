# Walk-in Order Manual Release Fix

## Problem
Walk-in customers (customers without accounts/QR codes) could not be released from "Ready for Pickup" status because the system required QR code scanning for all orders. Walk-in customers don't have QR codes since they have no account and don't receive email/SMS notifications.

## Example Bug Case
- Order: LG-20261208-909C9BEF0F7E42DC
- Customer: Maria
- Service: Heavy Laundry
- Status: Ready for Pickup, Paid
- Issue: UI showed "Payment must be confirmed before release. Use Scan to verify the customer QR code." but walk-in customers have no QR code

## Solution
Added manual release functionality specifically for walk-in orders:

### Backend Changes (`backend/LaundryGo.Api/Endpoints/StaffOrderEndpoints.cs`)

1. **New Endpoint**: `POST /api/staff/orders/{orderCode}/release`
   - Only allows manual release for walk-in orders (`source = "walk_in"`)
   - Validates order status is "Ready for Pickup"
   - Checks payment is confirmed
   - Releases order directly without QR code requirement
   - Creates audit log entry with `pickup.manual_release` action

2. **Implementation**:
   ```csharp
   private static async Task<IResult> ManualReleaseOrderAsync(
       string orderCode,
       ClaimsPrincipal principal,
       LaundryGoDbContext db,
       CancellationToken cancellationToken)
   {
       // Validates walk-in source
       // Checks Ready for Pickup status
       // Verifies payment confirmed
       // Changes status to Released
       // Logs activity and creates notifications
   }
   ```

### Frontend Changes (`frontend/src/pages/staff/OrderManage.jsx`)

1. **Conditional UI Message**:
   - Walk-in orders: "This is a walk-in order. Use the Release Order button below to manually release the order."
   - Online orders: "Payment must be confirmed before release. Use Scan to verify the customer QR code."

2. **New Release Button**:
   - Visible only for walk-in orders at "Ready for Pickup" status with confirmed payment
   - Calls new `/api/staff/orders/{orderCode}/release` endpoint
   - Provides user feedback and refreshes order list on success

3. **Implementation**:
   ```javascript
   async function releaseWalkInOrder() {
     // Calls POST /api/staff/orders/{orderCode}/release
     // Handles success/error responses
     // Refreshes UI on success
   }
   ```

## Order Flow Comparison

### Walk-in Orders (Manual Release)
1. Staff creates walk-in order (`CustomerUserId = null`)
2. Staff weighs laundry
3. Staff confirms payment
4. Staff advances to "Ready for Pickup"
5. **Staff clicks "Release Order" button** ← New manual release
6. Order status: Released

### Online Orders (QR Code Required)
1. Customer books online (has `CustomerUserId`)
2. Customer receives QR code via email/SMS
3. Staff processes order through workflow
4. Order reaches "Ready for Pickup"
5. **Staff scans customer's QR code** ← Existing QR flow
6. Order status: Released

## Technical Details

**Walk-in Order Identification**:
- `order.source === 'walk_in'` in frontend
- `order.Source == "walk_in"` in backend
- `CustomerUserId = null` in database

**Security**:
- Manual release restricted to walk-in orders only
- Online orders must still use QR code verification
- Payment confirmation required before release
- Staff authentication required

**Audit Trail**:
- Action logged as `pickup.manual_release`
- Order history records "Walk-in order manually released by staff."
- Notifications sent to staff and owners

## Testing
Test with Maria's order (LG-20261208-909C9BEF0F7E42DC) or create new walk-in order:
1. Create walk-in order
2. Record weight
3. Confirm payment
4. Advance to "Ready for Pickup"
5. Click "Release Order" button
6. Verify order moves to "Released" status

## Files Modified
- `backend/LaundryGo.Api/Endpoints/StaffOrderEndpoints.cs` - Added ManualReleaseOrderAsync endpoint
- `frontend/src/pages/staff/OrderManage.jsx` - Added UI button and release function

## Status
✅ Backend compiled successfully (endpoint added)
✅ Frontend build succeeded
⏳ Ready for testing with walk-in orders
