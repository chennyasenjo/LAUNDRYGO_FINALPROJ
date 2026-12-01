/**
 * Sample order data for OrderDetailsPage component
 * Replace this with actual API calls in production
 */

export const SAMPLE_ORDERS = {
  // Active order - Currently washing
  "LG-2001": {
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
    addOns: [],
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
  },

  // Pending booking - Waiting for approval
  "LG-2002": {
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
  },

  // Ready for pickup
  "LG-2003": {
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
  },

  // Completed order
  "LG-2004": {
    id: "LG-2004",
    service: "Wash, dry & fold",
    status: "released",
    currentStep: 7,
    isBooking: false,
    steps: [
      { key: "received", timestamp: "2026-09-01T07:30:00", label: "Laundry received at the store" },
      { key: "weighed", timestamp: "2026-09-01T07:45:00", label: "Weighed: 4.8 kg confirmed" },
      { key: "paid", timestamp: "2026-09-01T07:50:00", label: "Payment of ₱220 received" },
      { key: "washing", timestamp: "2026-09-01T08:30:00", label: "Washing started" },
      { key: "drying", timestamp: "2026-09-01T09:45:00", label: "Drying started" },
      { key: "folding", timestamp: "2026-09-01T11:00:00", label: "Folding started" },
      { key: "ready", timestamp: "2026-09-01T12:00:00", label: "Ready for pickup" },
      { key: "released", timestamp: "2026-09-01T16:30:00", label: "Released to customer" },
    ],
    dropOffDate: "Sun, Sep 1, 2026",
    dropOffTime: "7:30 AM",
    estimatedWeight: 5,
    finalWeight: 4.8,
    bags: 2,
    addOns: [
      { name: "Fabric softener", price: 20 },
      { name: "Plastic wrapping", price: 56 },
    ],
    specialInstructions: "Separate whites from colors",
    pricePerKg: 30,
    total: 220,
    paymentStatus: "paid",
    paymentMethod: "GCash",
    paymentDate: "2026-09-01T07:50:00",
    estimatedReady: "2026-09-01T12:00:00",
    activity: [
      { event: "Order completed", timestamp: "2026-09-01T16:30:00" },
      { event: "Laundry released to customer", timestamp: "2026-09-01T16:30:00" },
      { event: "Customer arrived for pickup", timestamp: "2026-09-01T16:25:00" },
      { event: "Ready for pickup", timestamp: "2026-09-01T12:00:00" },
      { event: "Folding completed", timestamp: "2026-09-01T11:45:00" },
      { event: "Drying completed", timestamp: "2026-09-01T10:30:00" },
      { event: "Washing completed", timestamp: "2026-09-01T09:30:00" },
      { event: "Payment of ₱220 received", timestamp: "2026-09-01T07:50:00" },
      { event: "Weighed: 4.8 kg confirmed", timestamp: "2026-09-01T07:45:00" },
      { event: "Laundry received at the store", timestamp: "2026-09-01T07:30:00" },
    ],
    shopName: "LaundryGo Central",
    shopAddress: "123 Main Street, Metro Manila",
    shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
    shopPhone: "+63 912 345 6789",
  },

  // Drying stage
  "LG-2005": {
    id: "LG-2005",
    service: "Wash, dry & fold",
    status: "drying",
    currentStep: 4,
    isBooking: false,
    steps: [
      { key: "received", timestamp: "2026-09-09T09:00:00", label: "Laundry received at the store" },
      { key: "weighed", timestamp: "2026-09-09T09:15:00", label: "Weighed: 7.3 kg confirmed" },
      { key: "paid", timestamp: "2026-09-09T09:20:00", label: "Payment of ₱350 received" },
      { key: "washing", timestamp: "2026-09-09T10:00:00", label: "Washing started" },
      { key: "drying", timestamp: "2026-09-09T11:30:00", label: "Drying started" },
    ],
    dropOffDate: "Tue, Sep 9, 2026",
    dropOffTime: "9:00 AM",
    estimatedWeight: 7,
    finalWeight: 7.3,
    bags: 2,
    addOns: [
      { name: "Fabric softener", price: 20 },
      { name: "Stain removal", price: 111 },
    ],
    specialInstructions: "Red wine stain on white shirt",
    pricePerKg: 30,
    total: 350,
    paymentStatus: "paid",
    paymentMethod: "GCash",
    paymentDate: "2026-09-09T09:20:00",
    estimatedReady: "2026-09-09T15:00:00",
    activity: [
      { event: "Drying started", timestamp: "2026-09-09T11:30:00" },
      { event: "Washing completed", timestamp: "2026-09-09T11:15:00" },
      { event: "Stain treatment applied", timestamp: "2026-09-09T10:30:00" },
      { event: "Washing started", timestamp: "2026-09-09T10:00:00" },
      { event: "Payment of ₱350 received", timestamp: "2026-09-09T09:20:00" },
      { event: "Weighed: 7.3 kg confirmed", timestamp: "2026-09-09T09:15:00" },
      { event: "Laundry received at the store", timestamp: "2026-09-09T09:00:00" },
    ],
    shopName: "LaundryGo Central",
    shopAddress: "123 Main Street, Metro Manila",
    shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
    shopPhone: "+63 912 345 6789",
  },

  // Unpaid order - waiting for payment after weighing
  "LG-2006": {
    id: "LG-2006",
    service: "Wash, dry & fold",
    status: "weighed",
    currentStep: 1,
    isBooking: false,
    steps: [
      { key: "received", timestamp: "2026-09-10T08:00:00", label: "Laundry received at the store" },
      { key: "weighed", timestamp: "2026-09-10T08:15:00", label: "Weighed: 9.2 kg confirmed" },
    ],
    dropOffDate: "Wed, Sep 10, 2026",
    dropOffTime: "8:00 AM",
    estimatedWeight: 8,
    finalWeight: 9.2,
    bags: 3,
    addOns: [],
    specialInstructions: "",
    pricePerKg: 30,
    total: 276,
    paymentStatus: "unpaid",
    paymentMethod: "",
    paymentDate: "",
    estimatedReady: "2026-09-10T14:00:00",
    activity: [
      { event: "Weighed: 9.2 kg confirmed", timestamp: "2026-09-10T08:15:00" },
      { event: "Payment notification sent", timestamp: "2026-09-10T08:16:00" },
      { event: "Laundry received at the store", timestamp: "2026-09-10T08:00:00" },
    ],
    shopName: "LaundryGo Central",
    shopAddress: "123 Main Street, Metro Manila",
    shopHours: "Mon-Sat: 8:00 AM - 8:00 PM",
    shopPhone: "+63 912 345 6789",
  },
};

/**
 * Helper function to get order by ID
 * @param {string} id - Order ID
 * @returns {Object|null} Order object or null if not found
 */
export function getOrderById(id) {
  return SAMPLE_ORDERS[id] || null;
}

/**
 * Helper function to get all orders
 * @returns {Array} Array of all orders
 */
export function getAllOrders() {
  return Object.values(SAMPLE_ORDERS);
}

/**
 * Helper function to get orders by status
 * @param {string} status - Order status
 * @returns {Array} Array of orders with matching status
 */
export function getOrdersByStatus(status) {
  return Object.values(SAMPLE_ORDERS).filter(order => order.status === status);
}

/**
 * Helper function to get pending bookings
 * @returns {Array} Array of orders that are still bookings
 */
export function getPendingBookings() {
  return Object.values(SAMPLE_ORDERS).filter(order => order.isBooking);
}
