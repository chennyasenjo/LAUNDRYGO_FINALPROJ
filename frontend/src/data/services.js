/**
 * Shared services data for LaundryGo
 * Used by both customer portal and admin dashboard
 */

export const SERVICES_DATA = [
  {
    id: "wash-dry-fold",
    name: "Wash, dry & fold",
    description: "Everyday clothes washed, dried, and neatly folded.",
    pricePerKg: 30,
    turnaround: "24 hours",
    minWeight: 3,
    active: true,
    images: [
      "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1521656693074-0ef32e80a5d5?auto=format&fit=crop&w=1200&q=85",
    ],
    coverImage: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1200&q=85",
    badge: "Most popular",
    included: [
      "Washing and drying",
      "Neat folding",
      "Detergent and fabric softener",
      "Packed and ready for pickup",
    ],
  },
  {
    id: "wash-dry-press",
    name: "Wash, dry & press",
    description: "Clothes washed, dried, and pressed for a ready-to-wear finish.",
    pricePerKg: 50,
    turnaround: "24–48 hours",
    minWeight: 3,
    active: true,
    images: [
      "https://images.unsplash.com/photo-1489274495757-95c7c837b101?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85",
    ],
    coverImage: "https://images.unsplash.com/photo-1489274495757-95c7c837b101?auto=format&fit=crop&w=1200&q=85",
    included: [
      "Washing and drying",
      "Professional pressing",
      "Detergent and fabric softener",
      "Pressed and packed for pickup",
    ],
  },
  {
    id: "heavy-laundry",
    name: "Heavy laundry",
    description: "For bedsheets, towels, tablecloths, and other heavier household laundry.",
    pricePerKg: 40,
    turnaround: "24–48 hours",
    minWeight: 3,
    active: true,
    images: [
      "/images/how-collection.jpg",
      "https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=85",
    ],
    coverImage: "/images/how-collection.jpg",
    included: [
      "Care for bulky linens",
      "Washing and drying",
      "Towels and bedding handled separately",
      "Folded and packed for pickup",
    ],
  },
  {
    id: "comforter-curtains",
    name: "Comforters & curtains",
    description: "Special care for bulky bedding and curtains.",
    pricePerKg: 70,
    turnaround: "Confirm at booking",
    minWeight: 3,
    active: true,
    images: [
      "/images/hero-commercial-laundry.jpg",
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=85",
    ],
    coverImage: "/images/hero-commercial-laundry.jpg",
    included: [
      "Special care for bulky bedding",
      "Washing and drying",
      "Comforters and curtains handled separately",
      "Folded and packed for pickup",
    ],
  },
];

/**
 * Get a service by ID
 */
export function getServiceById(id) {
  return SERVICES_DATA.find(s => s.id === id);
}

/**
 * Get all active services
 */
export function getActiveServices() {
  return SERVICES_DATA.filter(s => s.active);
}

/**
 * Get service cover image (first image in array by default)
 */
export function getServiceCoverImage(service) {
  return service.coverImage || (service.images && service.images[0]) || "";
}

/**
 * Remove duplicate images from an array
 */
export function removeDuplicateImages(images) {
  return [...new Set(images)];
}

/**
 * Validate and filter images (remove broken ones, limit to max 6)
 */
export async function validateServiceImages(images, maxImages = 6) {
  const unique = removeDuplicateImages(images);
  const limited = unique.slice(0, maxImages);
  
  // Filter out invalid or broken images
  const valid = [];
  for (const url of limited) {
    if (await canLoadImage(url)) {
      valid.push(url);
    }
  }
  
  return valid;
}

/**
 * Check if an image can be loaded
 */
function canLoadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
    
    // Timeout after 5 seconds
    setTimeout(() => resolve(false), 5000);
  });
}
