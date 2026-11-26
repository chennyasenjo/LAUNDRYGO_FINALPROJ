export const initialOrders = [
  { id: 'LG-1001', name: 'Maria Santos', service: 'Wash, Dry & Fold', weight: '4.5 kg (est.)', total: 135, status: 'Pending', stage: 'Received', time: 'Today, 9:42 AM', pay: 'GCash' },
  { id: 'LG-1002', name: 'Juan Dela Cruz', service: 'Heavy Laundry', weight: '6 kg (est.)', total: 240, status: 'Accepted', stage: 'Washing', time: 'Today, 9:18 AM', pay: 'Cash' },
  { id: 'LG-1003', name: 'Ana Reyes', service: 'Wash, Dry & Fold', weight: '3 kg', total: 90, status: 'Processing', stage: 'Drying', time: 'Today, 8:55 AM', pay: 'GCash' },
  { id: 'LG-1004', name: 'Carlo Mendoza', service: 'Comforter & Curtains', weight: '2 items', total: 350, status: 'Ready', stage: 'Ready for Pickup', time: 'Yesterday, 4:30 PM', pay: 'Unpaid' },
  { id: 'LG-1005', name: 'Liza Ramos', service: 'Wash, Dry & Press', weight: '5 kg', total: 250, status: 'Completed', stage: 'Released', time: 'Yesterday, 1:12 PM', pay: 'Paid' },
];

export const initialServices = [
  { name: 'Wash, Dry & Fold', description: 'Everyday clothes washed, dried, and neatly folded.', price: 30, active: true, color: 'aqua' },
  { name: 'Wash, Dry & Press', description: 'Washed, dried, then pressed for a ready-to-wear finish.', price: 50, active: true, color: 'blue' },
  { name: 'Heavy Laundry', description: 'For bed sheets, towels, and other household laundry.', price: 40, active: true, color: 'purple' },
  { name: 'Comforter & Curtains', description: 'Special care for bulky bedding and curtains.', price: 70, active: true, color: 'orange' },
];

export const staffNav = [
  { key: 'dashboard', label: 'Dashboard', icon: '▦' },
  { key: 'orders', label: 'Orders', icon: '▤' },
  { key: 'customers', label: 'Customers', icon: '♙' },
  { key: 'services', label: 'Services', icon: '◈' },
  { key: 'reports', label: 'Reports', icon: '▥' },
  { key: 'more', label: 'More', icon: '•••' },
];
