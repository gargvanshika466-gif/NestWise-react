/* =========================================================
   SHARED PROPERTY DATA SOURCE
   Single source of truth for NestWise across Home, Buyer,
   and Seller pages.

   - Seeds realistic initial sample properties ONCE into
     localStorage ("sellerProperties") when uninitialized.
   - Never overwrites or duplicates user-created listings.
   - Exposes only "Published" properties to Buyer & Home views.
========================================================= */

export const PROPERTY_TYPES = [
  "Apartment",
  "Villa",
  "House",
  "Builder Floor",
  "Residential Plot",
  "Studio",
  "PG",
];

export const BHK_OPTIONS = ["1 BHK", "2 BHK", "3 BHK", "4+ BHK"];

export const FURNISHING_OPTIONS = [
  "Fully Furnished",
  "Semi Furnished",
  "Unfurnished",
];

export const AMENITY_OPTIONS = [
  "Gym",
  "Parking",
  "Security",
  "Lift",
  "Wi-Fi",
  "AC",
  "Power Backup",
  "Balcony",
];

export const SELLER_PROPERTIES_KEY = "sellerProperties";
export const PROPERTIES_INITIALIZED_KEY = "nestwisePropertiesInitialized";

export const FALLBACK_PROPERTY_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'%3E%3Crect width='800' height='500' fill='%23E8DDCC'/%3E%3Crect x='280' y='150' width='240' height='190' rx='18' fill='%23DDD0BC'/%3E%3Cpath d='M320 245L400 180L480 245V320H320V245Z' fill='%23263F35' fill-opacity='0.85'/%3E%3Crect x='378' y='262' width='44' height='58' rx='6' fill='%23F4EFE6'/%3E%3C/svg%3E";

// Format a number in Indian Rupees (e.g. 24000 -> ₹24,000)
export function formatPrice(value) {
  const amount = Number(value);
  if (Number.isNaN(amount) || amount <= 0) {
    return "Price on request";
  }
  return "₹" + amount.toLocaleString("en-IN");
}

// Format listing price depending on whether the property is for sale or rent
export function formatListingPrice(property) {
  if (!property) {
    return "Price on request";
  }

  if (property.listingType === "sale") {
    const saleAmount = Number(property.salePrice || property.price);
    if (saleAmount > 0) {
      return formatPrice(saleAmount);
    }
    return "Price on request";
  }

  const rentAmount = Number(property.rent || property.price);
  if (rentAmount > 0) {
    return formatPrice(rentAmount) + "/mo";
  }
  return "Rent on request";
}

// Convert bedroom count into a BHK label used by buyer filters
function getBhkLabel(bedrooms, propertyType) {
  if (propertyType === "Residential Plot") {
    return "Plot";
  }

  if (bedrooms === undefined || bedrooms === null || bedrooms === "") {
    if (propertyType === "Studio" || propertyType === "PG") {
      return "1 BHK";
    }
    return "2 BHK";
  }

  const count = Number(bedrooms);
  if (Number.isNaN(count) || count <= 1) return "1 BHK";
  if (count === 2) return "2 BHK";
  if (count === 3) return "3 BHK";
  return "4+ BHK";
}

function normalizeFurnishing(value) {
  if (!value) {
    return "Semi Furnished";
  }
  const lower = String(value).toLowerCase();
  if (lower.includes("fully")) return "Fully Furnished";
  if (lower.includes("semi")) return "Semi Furnished";
  if (lower.includes("unfurnished")) return "Unfurnished";
  return value;
}

// Convert any stored property into a clean, consistent shape with no undefined values
export function normalizeProperty(rawProperty, defaultSource = "seller") {
  let listingType = "rent";
  if (rawProperty.listingType === "sale") {
    listingType = "sale";
  }

  let numericPrice = Number(rawProperty.rent || rawProperty.price || 0);
  if (listingType === "sale") {
    numericPrice = Number(rawProperty.salePrice || rawProperty.price || 0);
  }
  if (Number.isNaN(numericPrice)) {
    numericPrice = 0;
  }

  const city = String(rawProperty.city || rawProperty.location || "Chandigarh").trim();
  let locality = "";
  if (rawProperty.locality) {
    locality = String(rawProperty.locality).trim();
  } else if (rawProperty.city && rawProperty.location) {
    locality = String(rawProperty.location).trim();
  }

  let fullLocation = city;
  if (locality && city && locality !== city) {
    fullLocation = locality + ", " + city;
  } else if (locality) {
    fullLocation = locality;
  }

  // Collect all unique images and always keep a fallback image
  const images = [];
  if (Array.isArray(rawProperty.images)) {
    for (const src of rawProperty.images) {
      if (src && !images.includes(src)) {
        images.push(src);
      }
    }
  }
  if (rawProperty.image && !images.includes(rawProperty.image)) {
    images.unshift(rawProperty.image);
  }
  if (images.length === 0) {
    images.push(FALLBACK_PROPERTY_IMAGE);
  }

  const type = rawProperty.type || "Apartment";
  const bhk = rawProperty.bhk || getBhkLabel(rawProperty.bedrooms, type);

  let bedrooms = rawProperty.bedrooms;
  if (type === "Residential Plot") {
    bedrooms = 0;
  } else if (bedrooms === undefined || bedrooms === "") {
    bedrooms = parseInt(bhk, 10) || 1;
  }

  let bathrooms = rawProperty.bathrooms;
  if (type === "Residential Plot") {
    bathrooms = 0;
  } else if (!bathrooms) {
    bathrooms = Math.max(1, Number(bedrooms) || 1);
  }

  return {
    ...rawProperty,
    id: rawProperty.id,
    source: rawProperty.source || defaultSource,
    title: rawProperty.title || "Untitled Property",
    type,
    listingType,
    price: numericPrice,
    rent: listingType === "rent" ? numericPrice : rawProperty.rent || "",
    salePrice: listingType === "sale" ? numericPrice : rawProperty.salePrice || "",
    securityDeposit: rawProperty.securityDeposit || "",
    bhk,
    bedrooms,
    bathrooms,
    area: rawProperty.area || rawProperty.areaSqft || "",
    floor: rawProperty.floor || "",
    furnishing: normalizeFurnishing(rawProperty.furnishing),
    amenities: Array.isArray(rawProperty.amenities) ? [...rawProperty.amenities] : [],
    city,
    locality,
    location: city,
    fullLocation,
    address: rawProperty.address || "",
    landmark: rawProperty.landmark || "",
    description:
      rawProperty.description ||
      "Well-maintained residential property available through NestWise verified owners.",
    image: images[0],
    images,
    rating: rawProperty.rating || 4.8,
    featured: Boolean(rawProperty.featured),
    status: rawProperty.status || "Published",
    createdAt: rawProperty.createdAt || "2026-11-01T10:00:00.000Z",
    updatedAt: rawProperty.updatedAt || rawProperty.createdAt || "2026-11-01T10:00:00.000Z",
  };
}

// 14 initial realistic Indian real-estate listings shared across Seller & Buyer
export const INITIAL_SAMPLE_PROPERTIES = [
  {
    id: 101,
    title: "The Terraces Luxury Sky Apartment",
    type: "Apartment",
    listingType: "sale",
    salePrice: 16500000,
    price: 16500000,
    city: "Chandigarh",
    location: "Sector 17",
    locality: "Sector 17",
    address: "SCO Enclave, Sector 17-C",
    landmark: "Rose Garden",
    bedrooms: 3,
    bathrooms: 3,
    area: 2150,
    floor: "6th of 9",
    furnishing: "Fully Furnished",
    amenities: ["Gym", "Parking", "Security", "Lift", "AC", "Power Backup", "Balcony"],
    rating: 4.9,
    featured: true,
    status: "Published",
    description:
      "Refined luxury apartment in central Chandigarh with wraparound green views, Italian marble flooring, modular kitchen, and two covered car bays.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-10T09:00:00.000Z",
    updatedAt: "2026-12-10T09:00:00.000Z",
  },
  {
    id: 102,
    title: "Golf View Residency 3 BHK",
    type: "Apartment",
    listingType: "rent",
    rent: 46000,
    price: 46000,
    securityDeposit: 92000,
    city: "Gurgaon",
    location: "Golf Course Road",
    locality: "Golf Course Road",
    address: "Tower B, DLF Phase 5",
    landmark: "Sector 42-43 Rapid Metro",
    bedrooms: 3,
    bathrooms: 3,
    area: 1840,
    floor: "8th of 16",
    furnishing: "Fully Furnished",
    amenities: ["Gym", "Parking", "Security", "Lift", "AC", "Power Backup"],
    rating: 4.9,
    featured: true,
    status: "Published",
    description:
      "Sunlit luxury 3 BHK residence overlooking landscaped greens along Golf Course Road with clubhouse access and 24x7 concierge security.",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-09T11:30:00.000Z",
    updatedAt: "2026-12-09T11:30:00.000Z",
  },
  {
    id: 103,
    title: "Shivalik Foothills Courtyard Villa",
    type: "Villa",
    listingType: "sale",
    salePrice: 23500000,
    price: 23500000,
    city: "Panchkula",
    location: "MDC Sector 5",
    locality: "MDC Sector 5",
    address: "Villa 14, Mansa Devi Complex",
    landmark: "Cactus Garden",
    bedrooms: 4,
    bathrooms: 4,
    area: 3200,
    floor: "Ground + 1",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Security", "Gym", "Power Backup", "Balcony"],
    rating: 4.9,
    featured: true,
    status: "Published",
    description:
      "Architect-designed 4 BHK villa nestled near the Shivalik hills with private lawn, double-height dining room, and servant quarters.",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-08T10:15:00.000Z",
    updatedAt: "2026-12-08T10:15:00.000Z",
  },
  {
    id: 104,
    title: "Kanak Bagh Heritage Independent House",
    type: "House",
    listingType: "sale",
    salePrice: 14200000,
    price: 14200000,
    city: "Jaipur",
    location: "Vaishali Nagar",
    locality: "Vaishali Nagar",
    address: "Plot 48, Amrapali Circle",
    landmark: "Akshardham Temple",
    bedrooms: 4,
    bathrooms: 3,
    area: 2450,
    floor: "Independent Duplex",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Security", "Power Backup", "Balcony"],
    rating: 4.8,
    featured: true,
    status: "Published",
    description:
      "Warm sandstone-accented independent family house on a wide residential street in Vaishali Nagar with airy courtyard and rooftop sit-out.",
    image:
      "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-07T14:00:00.000Z",
    updatedAt: "2026-12-07T14:00:00.000Z",
  },
  {
    id: 105,
    title: "Greater Kailash Park-Facing Builder Floor",
    type: "Builder Floor",
    listingType: "sale",
    salePrice: 28500000,
    price: 28500000,
    city: "Delhi",
    location: "Greater Kailash II",
    locality: "Greater Kailash II",
    address: "E-Block, 2nd Floor",
    landmark: "M Block Market",
    bedrooms: 3,
    bathrooms: 3,
    area: 2250,
    floor: "2nd of 4",
    furnishing: "Fully Furnished",
    amenities: ["Lift", "Parking", "Security", "AC", "Power Backup", "Balcony"],
    rating: 4.9,
    featured: true,
    status: "Published",
    description:
      "Newly built luxury builder floor facing a quiet neighbourhood park in GK-II featuring private lift access and stilt parking for two cars.",
    image:
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
  {
    id: 106,
    title: "Sarabha Nagar Independent Kothi",
    type: "House",
    listingType: "rent",
    rent: 38000,
    price: 38000,
    securityDeposit: 76000,
    city: "Ludhiana",
    location: "Sarabha Nagar",
    locality: "Sarabha Nagar",
    address: "Lane 4, Block I",
    landmark: "Kipps Market",
    bedrooms: 3,
    bathrooms: 3,
    area: 2200,
    floor: "Ground Floor",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Security", "Power Backup", "Balcony", "AC"],
    rating: 4.7,
    featured: true,
    status: "Published",
    description:
      "Spacious 3 BHK independent house in upscale Sarabha Nagar featuring wooden wardrobes, wide veranda, and gated driveway parking.",
    image:
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-05T15:30:00.000Z",
    updatedAt: "2026-12-05T15:30:00.000Z",
  },
  {
    id: 107,
    title: "Aerocity Corner Residential Plot",
    type: "Residential Plot",
    listingType: "sale",
    salePrice: 9800000,
    price: 9800000,
    city: "Mohali",
    location: "Aerocity Block G",
    locality: "Aerocity Block G",
    address: "Plot 218, GMADA Approved",
    landmark: "Chandigarh International Airport Road",
    bedrooms: 0,
    bathrooms: 0,
    area: 1800,
    floor: "Freehold Corner Plot",
    furnishing: "Unfurnished",
    amenities: ["Security", "Parking", "Power Backup"],
    rating: 4.8,
    featured: false,
    status: "Published",
    description:
      "GMADA-approved freehold east-facing residential plot on a 40-ft sector road in Aerocity Mohali, ready for immediate construction.",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-04T09:45:00.000Z",
    updatedAt: "2026-12-04T09:45:00.000Z",
  },
  {
    id: 108,
    title: "VIP Road Breeze Affordable 2 BHK Flat",
    type: "Apartment",
    listingType: "rent",
    rent: 15500,
    price: 15500,
    securityDeposit: 15500,
    city: "Zirakpur",
    location: "VIP Road",
    locality: "VIP Road",
    address: "Flat 304, Oakwood Heights",
    landmark: "Cosmo Plaza",
    bedrooms: 2,
    bathrooms: 2,
    area: 1080,
    floor: "3rd of 7",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Security", "Lift", "Power Backup", "Balcony"],
    rating: 4.6,
    featured: false,
    status: "Published",
    description:
      "Well-ventilated, budget-friendly 2 BHK family apartment on VIP Road Zirakpur with quick access to Chandigarh Airport Road and daily markets.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-03T16:10:00.000Z",
    updatedAt: "2026-12-03T16:10:00.000Z",
  },
  {
    id: 109,
    title: "Sector 70 Parkview Builder Floor",
    type: "Builder Floor",
    listingType: "rent",
    rent: 24000,
    price: 24000,
    securityDeposit: 24000,
    city: "Mohali",
    location: "Sector 70",
    locality: "Sector 70",
    address: "House 112, 1st Floor",
    landmark: "Sohana Hospital",
    bedrooms: 2,
    bathrooms: 2,
    area: 1380,
    floor: "1st of 3",
    furnishing: "Fully Furnished",
    amenities: ["Parking", "Wi-Fi", "AC", "Balcony"],
    rating: 4.7,
    featured: false,
    status: "Published",
    description:
      "Freshly renovated first-floor builder apartment overlooking a neighbourhood park with complete furniture, modular kitchen, and split ACs.",
    image:
      "https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-02T11:00:00.000Z",
    updatedAt: "2026-12-02T11:00:00.000Z",
  },
  {
    id: 110,
    title: "Vasant Kunj Pocket Greens Apartment",
    type: "Apartment",
    listingType: "rent",
    rent: 22000,
    price: 22000,
    securityDeposit: 44000,
    city: "Delhi",
    location: "Vasant Kunj",
    locality: "Vasant Kunj",
    address: "Sector B Pocket 9",
    landmark: "Ambience Mall",
    bedrooms: 2,
    bathrooms: 2,
    area: 1150,
    floor: "2nd of 4",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Security", "Balcony", "Power Backup"],
    rating: 4.7,
    featured: false,
    status: "Published",
    description:
      "Bright affordable 2 BHK DDA apartment in gated Sector B Vasant Kunj surrounded by mature trees and walking tracks.",
    image:
      "https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: 111,
    title: "Sohna Road Palm Terrace Villa",
    type: "Villa",
    listingType: "sale",
    salePrice: 31500000,
    price: 31500000,
    city: "Gurgaon",
    location: "Sohna Road",
    locality: "Sohna Road",
    address: "Villa 9, Emerald Meadows",
    landmark: "Badshahpur Chowk",
    bedrooms: 4,
    bathrooms: 5,
    area: 3650,
    floor: "Triplex Villa",
    furnishing: "Fully Furnished",
    amenities: ["Gym", "Parking", "Security", "AC", "Power Backup", "Balcony"],
    rating: 4.9,
    featured: false,
    status: "Published",
    description:
      "Gated community signature villa featuring a sunlit atrium, private splash deck, landscaped patio, and 24-hour power backup.",
    image:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-11-29T13:20:00.000Z",
    updatedAt: "2026-11-29T13:20:00.000Z",
  },
  {
    id: 112,
    title: "Sector 20 Panchkula Cozy Studio",
    type: "Studio",
    listingType: "rent",
    rent: 12500,
    price: 12500,
    securityDeposit: 12500,
    city: "Panchkula",
    location: "Sector 20",
    locality: "Sector 20",
    address: "Suite 208, Magnolia Enclave",
    landmark: "Sector 20 Market",
    bedrooms: 1,
    bathrooms: 1,
    area: 580,
    floor: "2nd of 5",
    furnishing: "Fully Furnished",
    amenities: ["Security", "Lift", "Wi-Fi", "AC", "Power Backup"],
    rating: 4.5,
    featured: false,
    status: "Published",
    description:
      "Move-in ready furnished studio apartment in Sector 20 Panchkula with kitchenette, study desk, high-speed fiber internet, and lift access.",
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-11-27T09:00:00.000Z",
    updatedAt: "2026-11-27T09:00:00.000Z",
  },
  {
    id: 113,
    title: "Patiala Road Green Meadow Plot",
    type: "Residential Plot",
    listingType: "sale",
    salePrice: 5400000,
    price: 5400000,
    city: "Zirakpur",
    location: "Patiala Road",
    locality: "Patiala Road",
    address: "Plot 74, Highland Enclave",
    landmark: "Singhpura Chowk",
    bedrooms: 0,
    bathrooms: 0,
    area: 1350,
    floor: "150 Sq. Yard Plot",
    furnishing: "Unfurnished",
    amenities: ["Security", "Parking"],
    rating: 4.6,
    featured: false,
    status: "Published",
    description:
      "North-facing 150 sq. yard RERA-registered residential plot inside a walled society on Patiala Road with underground cabling and paved roads.",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-11-25T10:30:00.000Z",
    updatedAt: "2026-11-25T10:30:00.000Z",
  },
  {
    id: 114,
    title: "Sector 22 Classic Family Home",
    type: "House",
    listingType: "rent",
    rent: 32000,
    price: 32000,
    securityDeposit: 32000,
    city: "Chandigarh",
    location: "Sector 22-B",
    locality: "Sector 22-B",
    address: "House 1428, Ground Floor",
    landmark: "Aroma Chowk",
    bedrooms: 3,
    bathrooms: 2,
    area: 1650,
    floor: "Ground Floor",
    furnishing: "Semi Furnished",
    amenities: ["Parking", "Balcony", "Power Backup"],
    rating: 4.8,
    featured: false,
    status: "Published",
    description:
      "Peaceful Sector 22-B independent ground floor residence with front garden, brick pergola, and quiet walkable proximity to parks and schools.",
    image:
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=80",
    images: [
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=80",
    ],
    createdAt: "2026-11-22T12:00:00.000Z",
    updatedAt: "2026-11-22T12:00:00.000Z",
  },
];

function cloneInitialProperties() {
  return INITIAL_SAMPLE_PROPERTIES.map((property) => ({
    ...property,
    amenities: [...property.amenities],
    images: [...property.images],
  }));
}

// Seed initial sample properties ONLY once when storage is uninitialized or empty.
// Never overwrites or duplicates existing user-created properties.
export function initializeSharedProperties() {
  if (typeof localStorage === "undefined") {
    return cloneInitialProperties();
  }

  try {
    const alreadyInitialized =
      localStorage.getItem(PROPERTIES_INITIALIZED_KEY) === "true";
    const savedRaw = localStorage.getItem(SELLER_PROPERTIES_KEY);

    let parsed = [];
    if (savedRaw !== null) {
      const candidate = JSON.parse(savedRaw);
      if (Array.isArray(candidate)) {
        parsed = candidate;
      }
    }

    // Preserve existing user or seller properties whenever they exist
    if (parsed.length > 0) {
      if (!alreadyInitialized) {
        localStorage.setItem(PROPERTIES_INITIALIZED_KEY, "true");
      }
      return parsed;
    }

    // If initialized before and the seller intentionally deleted everything, keep empty
    if (alreadyInitialized) {
      return [];
    }

    // First-time visit: seed realistic sample properties once
    const seeded = cloneInitialProperties();
    localStorage.setItem(SELLER_PROPERTIES_KEY, JSON.stringify(seeded));
    localStorage.setItem(PROPERTIES_INITIALIZED_KEY, "true");
    return seeded;
  } catch {
    return cloneInitialProperties();
  }
}

// Read shared seller/platform properties from localStorage safely
export function readStoredSellerProperties() {
  return initializeSharedProperties();
}

// Return only "Published" properties in normalized buyer-ready form
export function getSharedPublishedProperties(sellerPropertiesOverride = null) {
  const allProperties = Array.isArray(sellerPropertiesOverride)
    ? sellerPropertiesOverride
    : initializeSharedProperties();

  const published = allProperties
    .filter((item) => item && item.status === "Published")
    .map((item) => normalizeProperty(item, "seller"))
    .sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || a.id || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || b.id || 0).getTime();
      return timeB - timeA;
    });

  // Ensure every property ID appears at most once
  const seenIds = new Set();
  const uniqueProperties = [];
  for (const property of published) {
    const idKey = String(property.id);
    if (!seenIds.has(idKey)) {
      seenIds.add(idKey);
      uniqueProperties.push(property);
    }
  }

  return uniqueProperties;
}
