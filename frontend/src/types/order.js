/**
 * @typedef {Object} OrderStep
 * @property {string} key - Step identifier (received, weighed, paid, etc.)
 * @property {string} timestamp - ISO 8601 timestamp
 * @property {string} label - Display label for the step
 */

/**
 * @typedef {Object} ActivityItem
 * @property {string} event - Description of the activity event
 * @property {string} timestamp - ISO 8601 timestamp
 */

/**
 * @typedef {Object} AddOn
 * @property {string} name - Name of the add-on service
 * @property {number} price - Price in PHP
 */

/**
 * @typedef {Object} Order
 * @property {string} id - Order ID (e.g., "LG-2001")
 * @property {string} service - Service type (e.g., "Wash, dry & fold")
 * @property {"received"|"weighed"|"paid"|"washing"|"drying"|"folding"|"ready"|"released"} status - Current order status
 * @property {number} currentStep - Current step index (0-7)
 * @property {boolean} isBooking - True if order is still pending approval
 * @property {OrderStep[]} steps - Array of completed steps with timestamps
 * @property {string} dropOffDate - Drop-off date (formatted, e.g., "Mon, Sep 7, 2026")
 * @property {string} dropOffTime - Drop-off time (e.g., "8:00 AM")
 * @property {number} estimatedWeight - Estimated weight in kg
 * @property {number} finalWeight - Final weight in kg (after weighing)
 * @property {number} bags - Number of bags or items
 * @property {AddOn[]} addOns - Array of additional services
 * @property {string} specialInstructions - Customer's special instructions (empty string if none)
 * @property {number} pricePerKg - Price per kilogram in PHP
 * @property {number} total - Total price in PHP
 * @property {"paid"|"unpaid"} paymentStatus - Payment status
 * @property {string} paymentMethod - Payment method (e.g., "GCash", "Cash", "Maya")
 * @property {string} paymentDate - ISO 8601 timestamp of payment
 * @property {string} estimatedReady - ISO 8601 timestamp of estimated completion
 * @property {ActivityItem[]} activity - Array of activity events (newest first)
 * @property {string} shopName - Shop name
 * @property {string} shopAddress - Shop address
 * @property {string} shopHours - Shop operating hours
 * @property {string} shopPhone - Shop contact number
 */

/**
 * Sample order data structure for reference
 * @type {Order}
 */
export const sampleOrder = {
  id: "LG-2001",
  service: "Wash, dry & fold",
  status: "washing",
  currentStep: 3,
  isBooking: false,
  steps: [
    { key: "received", timestamp: "2026-09-07T08:15:00", label: "Laundry received at the store" },
    { key: "weighed", timestamp: "2026-09-07T08:30:00", label: "Weighed: 6.2 kg confirmed" },
    { key: "paid", timestamp: "2026-09-07T08:35:00", label: "Payment of ₱310 received" },
    { key: "washing", timestamp: "2026-09-07T09:42:00", label: "Washing started" },
  ],
  dropOffDate: "Mon, Sep 7, 2026",
  dropOffTime: "8:00 AM",
  estimatedWeight: 6,
  finalWeight: 6.2,
  bags: 2,
  addOns: [
    // Example: { name: "Fabric softener", price: 20 }
  ],
  specialInstructions: "",
  pricePerKg: 30,
  total: 310,
  paymentStatus: "paid",
  paymentMethod: "GCash",
  paymentDate: "2026-09-07T08:35:00",
  estimatedReady: "2026-09-07T14:00:00",
  activity: [
    { event: "Washing started", timestamp: "2026-09-07T09:42:00" },
    { event: "Payment of ₱310 received", timestamp: "2026-09-07T08:35:00" },
    { event: "Weighed: 6.2 kg confirmed", timestamp: "2026-09-07T08:30:00" },
    { event: "Laundry received at the store", timestamp: "2026-09-07T08:15:00" },
    { event: "Booking confirmed", timestamp: "2026-09-07T07:50:00" },
  ],
  shopName: "LaundryGo Central",
  shopAddress: "123 Main Street, Metro Manila",
  shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
  shopPhone: "+63 912 345 6789",
};

/**
 * Sample order in pending approval state
 * @type {Order}
 */
export const sampleBooking = {
  id: "LG-2002",
  service: "Wash, dry & fold",
  status: "received",
  currentStep: 0,
  isBooking: true,
  steps: [
    { key: "received", timestamp: "2026-09-08T10:00:00", label: "Booking received" },
  ],
  dropOffDate: "Mon, Sep 8, 2026",
  dropOffTime: "10:00 AM",
  estimatedWeight: 5,
  finalWeight: 0,
  bags: 1,
  addOns: [],
  specialInstructions: "Please use hypoallergenic detergent",
  pricePerKg: 30,
  total: 150, // estimated
  paymentStatus: "unpaid",
  paymentMethod: "",
  paymentDate: "",
  estimatedReady: "2026-09-08T16:00:00",
  activity: [
    { event: "Booking received", timestamp: "2026-09-08T10:00:00" },
    { event: "Booking submitted", timestamp: "2026-09-08T09:50:00" },
  ],
  shopName: "LaundryGo Central",
  shopAddress: "123 Main Street, Metro Manila",
  shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
  shopPhone: "+63 912 345 6789",
};

/**
 * Sample order ready for pickup
 * @type {Order}
 */
export const sampleReadyOrder = {
  id: "LG-2003",
  service: "Wash, dry & fold",
  status: "ready",
  currentStep: 6,
  isBooking: false,
  steps: [
    { key: "received", timestamp: "2026-09-05T08:00:00", label: "Laundry received at the store" },
    { key: "weighed", timestamp: "2026-09-05T08:15:00", label: "Weighed: 8.5 kg confirmed" },
    { key: "paid", timestamp: "2026-09-05T08:20:00", label: "Payment of ₱425 received" },
    { key: "washing", timestamp: "2026-09-05T09:00:00", label: "Washing started" },
    { key: "drying", timestamp: "2026-09-05T10:30:00", label: "Drying started" },
    { key: "folding", timestamp: "2026-09-05T12:00:00", label: "Folding started" },
    { key: "ready", timestamp: "2026-09-05T13:00:00", label: "Ready for pickup" },
  ],
  dropOffDate: "Thu, Sep 5, 2026",
  dropOffTime: "8:00 AM",
  estimatedWeight: 8,
  finalWeight: 8.5,
  bags: 3,
  addOns: [
    { name: "Fabric softener", price: 20 },
    { name: "Ironing", price: 150 },
  ],
  specialInstructions: "",
  pricePerKg: 30,
  total: 425,
  paymentStatus: "paid",
  paymentMethod: "Cash",
  paymentDate: "2026-09-05T08:20:00",
  estimatedReady: "2026-09-05T13:00:00",
  activity: [
    { event: "Ready for pickup", timestamp: "2026-09-05T13:00:00" },
    { event: "Folding completed", timestamp: "2026-09-05T12:45:00" },
    { event: "Drying completed", timestamp: "2026-09-05T11:30:00" },
    { event: "Washing completed", timestamp: "2026-09-05T10:15:00" },
    { event: "Payment of ₱425 received", timestamp: "2026-09-05T08:20:00" },
    { event: "Weighed: 8.5 kg confirmed", timestamp: "2026-09-05T08:15:00" },
    { event: "Laundry received at the store", timestamp: "2026-09-05T08:00:00" },
  ],
  shopName: "LaundryGo Central",
  shopAddress: "123 Main Street, Metro Manila",
  shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
  shopPhone: "+63 912 345 6789",
};
