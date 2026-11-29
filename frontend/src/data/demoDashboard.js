/**
 * Demo Dashboard Data Generator
 * 
 * Generates realistic sample data for the staff dashboard when real data is insufficient.
 * Uses a seeded random generator for consistent results across refreshes.
 */

// Seeded random number generator (simple LCG)
class SeededRandom {
  constructor(seed = 12345) {
    this.seed = seed;
  }
  
  next() {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }
  
  between(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
}

// Day of week multipliers (higher on Fri/Sat, lower on Mon/Tue)
const dayMultipliers = {
  0: 0.7,  // Sunday
  1: 0.6,  // Monday
  2: 0.65, // Tuesday
  3: 0.85, // Wednesday
  4: 0.95, // Thursday
  5: 1.2,  // Friday
  6: 1.15, // Saturday
};

/**
 * Generate orders per day for the last 14 days
 */
export function generateDailyOrders() {
  const rng = new SeededRandom(42);
  const orders = [];
  const now = new Date();
  
  for (let i = 13; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dayOfWeek = date.getDay();
    const multiplier = dayMultipliers[dayOfWeek];
    
    // Base values with natural variation
    const washFoldBase = rng.between(14, 20);
    const dryCleanBase = rng.between(5, 9);
    const heavyBase = rng.between(3, 7);
    
    // Apply day-of-week multiplier
    const washFold = Math.round(washFoldBase * multiplier);
    const dryClean = Math.round(dryCleanBase * multiplier);
    const heavy = Math.round(heavyBase * multiplier);
    
    orders.push({
      date: date.toISOString(),
      day: date.toLocaleDateString('en', { weekday: 'short' }),
      washFold: Math.max(washFold, 10),
      dryClean: Math.max(dryClean, 3),
      heavy: Math.max(heavy, 2),
      all: Math.max(washFold + dryClean + heavy, 15),
    });
  }
  
  return orders;
}

/**
 * Generate orders per hour (7:00 to 20:00) with morning and afternoon peaks
 */
export function generateHourlyOrders() {
  const rng = new SeededRandom(84);
  const orders = [];
  
  // Hour multipliers for peaks
  const hourMultipliers = {
    7: 0.4,   // 7am - slow start
    8: 0.7,   // 8am - picking up
    9: 1.3,   // 9am - morning peak
    10: 1.4,  // 10am - morning peak
    11: 1.2,  // 11am - still busy
    12: 0.9,  // 12pm - lunch dip
    13: 0.8,  // 1pm - lunch dip
    14: 0.9,  // 2pm - recovering
    15: 1.3,  // 3pm - afternoon peak
    16: 1.4,  // 4pm - afternoon peak
    17: 1.2,  // 5pm - still busy
    18: 0.8,  // 6pm - winding down
    19: 0.5,  // 7pm - closing
    20: 0.3,  // 8pm - almost closed
  };
  
  for (let hour = 7; hour <= 20; hour++) {
    const base = rng.between(6, 10);
    const multiplier = hourMultipliers[hour];
    const count = Math.round(base * multiplier);
    
    orders.push({
      hour,
      count: Math.max(count, 2),
    });
  }
  
  return orders;
}

/**
 * Generate order aging buckets
 */
export function generateOrderAging() {
  const rng = new SeededRandom(126);
  
  const buckets = [
    { label: '0-1 day', count: rng.between(8, 15) },
    { label: '1-2 days', count: rng.between(5, 10) },
    { label: '2-3 days', count: rng.between(2, 6) },
    { label: '3+ days', count: rng.between(0, 3) },
  ];
  
  const max = Math.max(...buckets.map(b => b.count), 1);
  return buckets.map(b => ({ ...b, percent: (b.count / max) * 100 }));
}

/**
 * Generate ring progress data
 */
export function generateRingProgress() {
  const rng = new SeededRandom(168);
  
  return {
    ordersCompleted: rng.between(55, 70),
    pickupsOnTime: rng.between(80, 92),
    paymentsCollected: rng.between(35, 50),
    ordersCompletedCount: rng.between(20, 30),
    pickupsOnTimeCount: rng.between(30, 40),
    paymentsCollectedCount: rng.between(15, 25),
  };
}

/**
 * Generate KPI metrics
 */
export function generateKPIMetrics() {
  const rng = new SeededRandom(210);
  
  return {
    ordersToday: rng.between(12, 24),
    inProgress: rng.between(8, 16),
    readyForPickup: rng.between(4, 10),
    pickupsDue: rng.between(4, 10),
  };
}

/**
 * Generate needs attention orders
 */
export function generateNeedsAttention() {
  const rng = new SeededRandom(252);
  const customers = [
    'Maria Santos', 'Juan Dela Cruz', 'Ana Reyes', 'Jose Garcia',
    'Elena Martinez', 'Ramon Cruz', 'Sofia Gonzales', 'Miguel Torres',
  ];
  const services = ['Wash & Fold', 'Dry Clean', 'Heavy Laundry'];
  const statuses = ['Pending Approval', 'Ready for Pickup'];
  
  const orders = [];
  const count = rng.between(3, 5);
  
  for (let i = 0; i < count; i++) {
    const orderId = `LG-${Date.now().toString(36).toUpperCase().slice(-6)}${i}`;
    orders.push({
      id: orderId,
      customer: customers[rng.between(0, customers.length - 1)],
      service: services[rng.between(0, services.length - 1)],
      status: statuses[rng.between(0, statuses.length - 1)],
      createdAt: new Date(Date.now() - rng.between(2, 8) * 3600000).toISOString(),
    });
  }
  
  return orders;
}

/**
 * Check if demo data should be used
 * @param {Array} orders - Real orders array
 * @param {string} timeFilter - Current time filter ('today', '7days', '30days')
 * @returns {boolean}
 */
export function shouldUseDemoData(orders = [], timeFilter = '7days') {
  // Check environment variable
  const demoMode = import.meta.env.VITE_DEMO_DATA === 'true';
  if (demoMode) return true;
  
  // Check if real data is insufficient
  const now = new Date();
  let daysBack = 7;
  
  if (timeFilter === 'today') daysBack = 1;
  else if (timeFilter === '30days') daysBack = 30;
  
  const cutoffDate = new Date(now);
  cutoffDate.setDate(cutoffDate.getDate() - daysBack);
  
  const recentOrders = orders.filter(o => {
    const orderDate = new Date(o.createdAt);
    return orderDate >= cutoffDate;
  });
  
  // Use demo data if fewer than 5 orders in the selected range
  return recentOrders.length < 5;
}
