/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useEffect, useState } from "react";
import { store, syncSharedProperties } from "../store/buyerStore";
import { initializeSharedProperties } from "../store/sharedProperties";

const SellerContext = createContext();

const PROPERTIES_KEY = "sellerProperties";
const LOGGED_IN_KEY = "sellerLoggedIn";
const PROFILE_KEY = "sellerProfile";
const ENQUIRIES_KEY = "sellerEnquiries";
const ACTIVE_ROLE_KEY = "nestwiseActiveRole";

const DEFAULT_DEMO_ENQUIRIES = [
  {
    id: "demo-enq-1",
    buyerName: "Aarav Mehta",
    buyerEmail: "aarav.mehta@example.com",
    buyerPhone: "9876543210",
    propertyId: null,
    propertyTitle: "Spacious 2BHK Apartment in Model Town",
    message:
      "Hi, I am relocating next month and would like to schedule a visit this weekend. Is covered parking included?",
    date: "2026-12-10",
    status: "New",
    isDemo: true,
  },
  {
    id: "demo-enq-2",
    buyerName: "Simran Kaur",
    buyerEmail: "simran.k@example.com",
    buyerPhone: "9814012345",
    propertyId: null,
    propertyTitle: "Modern Studio Near University Campus",
    message:
      "Interested in a 12-month lease. Could you confirm if Wi-Fi and power backup are part of the monthly rent?",
    date: "2026-12-08",
    status: "Contacted",
    isDemo: true,
  },
  {
    id: "demo-enq-3",
    buyerName: "Rohan Verma",
    buyerEmail: "rohan.verma@example.com",
    buyerPhone: "9780054321",
    propertyId: null,
    propertyTitle: "Sunlit 3BHK Independent Floor",
    message:
      "Looking for a family home ready to move in by January. Please share the exact floor plan and deposit terms.",
    date: "2026-12-04",
    status: "Closed",
    isDemo: true,
  },
];

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return parsed || fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function SellerProvider({ children }) {
  // Shared seller properties (seeded once with initial demo properties on first visit)
  const [properties, setProperties] = useState(() => {
    const initial = initializeSharedProperties();
    return Array.isArray(initial) ? initial : [];
  });

  // Track whether the seller just clicked Logout so SellerPage never bounces to /login
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  // Track whether the seller is currently logged in
  const [sellerLoggedIn, setSellerLoggedIn] = useState(() => {
    try {
      return localStorage.getItem(LOGGED_IN_KEY) === "true";
    } catch {
      return false;
    }
  });

  // Seller profile details
  const [seller, setSeller] = useState(() => {
    const saved = loadFromStorage(PROFILE_KEY, { name: "", email: "", phone: "" });
    return {
      name: saved.name || "",
      email: saved.email || "",
      phone: saved.phone || "",
    };
  });

  // Buyer enquiries list
  const [enquiries, setEnquiries] = useState(() => {
    try {
      const raw = localStorage.getItem(ENQUIRIES_KEY);
      if (raw === null) {
        return DEFAULT_DEMO_ENQUIRIES;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return DEFAULT_DEMO_ENQUIRIES;
    }
  });

  // Save seller properties to localStorage and sync with the Buyer Redux store
  useEffect(() => {
    saveToStorage(PROPERTIES_KEY, properties);
    store.dispatch(syncSharedProperties(properties));
  }, [properties]);

  // Sync seller login flag with localStorage
  useEffect(() => {
    try {
      if (sellerLoggedIn) {
        localStorage.setItem(LOGGED_IN_KEY, "true");
      } else {
        localStorage.removeItem(LOGGED_IN_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [sellerLoggedIn]);

  // Save seller enquiries to localStorage
  useEffect(() => {
    saveToStorage(ENQUIRIES_KEY, enquiries);
  }, [enquiries]);

  // Add a new property with a unique ID
  function addProperty(property) {
    const now = new Date().toISOString();
    const newProperty = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      createdAt: now,
      updatedAt: now,
      amenities: [],
      images: property.image ? [property.image] : [],
      ...property,
    };

    setProperties((prevProperties) => {
      const existingIds = new Set(prevProperties.map((item) => String(item.id)));
      while (existingIds.has(String(newProperty.id))) {
        newProperty.id += 1;
      }
      return [...prevProperties, newProperty];
    });

    return newProperty;
  }

  // Delete a property by ID
  function deleteProperty(id) {
    setProperties((prevProperties) =>
      prevProperties.filter((property) => String(property.id) !== String(id))
    );
  }

  // Update an existing property's fields or status
  function updateProperty(id, updatedFields) {
    const now = new Date().toISOString();
    setProperties((prevProperties) =>
      prevProperties.map((property) => {
        if (String(property.id) === String(id)) {
          return { ...property, ...updatedFields, updatedAt: now };
        }
        return property;
      })
    );
  }

  function updateSellerProfile(profileData) {
    setSeller((prev) => {
      const updated = {
        name: profileData.name !== undefined ? profileData.name : prev.name,
        email: profileData.email !== undefined ? profileData.email : prev.email,
        phone: profileData.phone !== undefined ? profileData.phone : prev.phone,
      };
      saveToStorage(PROFILE_KEY, updated);
      return updated;
    });
  }

  // Log the seller in and store their basic profile
  function sellerLogin(profileData = null) {
    setJustLoggedOut(false);
    try {
      localStorage.setItem(LOGGED_IN_KEY, "true");
      localStorage.setItem(ACTIVE_ROLE_KEY, "seller");
    } catch {
      // Ignore storage errors
    }
    setSellerLoggedIn(true);

    if (profileData) {
      setSeller((prev) => {
        const updated = {
          name: profileData.name || prev.name || "",
          email: profileData.email || prev.email || "",
          phone: profileData.phone || prev.phone || "",
        };
        saveToStorage(PROFILE_KEY, updated);
        return updated;
      });
    }
  }

  // Log the seller out, clear session/role data, and keep listed properties
  function sellerLogout() {
    setJustLoggedOut(true);
    setSellerLoggedIn(false);
    setSeller({ name: "", email: "", phone: "" });
    try {
      localStorage.removeItem(LOGGED_IN_KEY);
      localStorage.removeItem(PROFILE_KEY);
      if (localStorage.getItem(ACTIVE_ROLE_KEY) === "seller") {
        localStorage.removeItem(ACTIVE_ROLE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function clearJustLoggedOut() {
    setJustLoggedOut(false);
  }

  function updateEnquiryStatus(id, newStatus) {
    setEnquiries((prevEnquiries) =>
      prevEnquiries.map((item) => {
        if (String(item.id) === String(id)) {
          return { ...item, status: newStatus };
        }
        return item;
      })
    );
  }

  function addEnquiry(enquiry) {
    const newEnquiry = {
      id: "enq-" + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      status: "New",
      isDemo: false,
      ...enquiry,
    };
    setEnquiries((prevEnquiries) => [newEnquiry, ...prevEnquiries]);
    return newEnquiry;
  }

  function resetDemoEnquiries() {
    setEnquiries((prevEnquiries) => {
      const realEnquiries = prevEnquiries.filter((item) => !item.isDemo);
      return [...realEnquiries, ...DEFAULT_DEMO_ENQUIRIES];
    });
  }

  function clearDemoEnquiries() {
    setEnquiries((prevEnquiries) => prevEnquiries.filter((item) => !item.isDemo));
  }

  return (
    <SellerContext.Provider
      value={{
        properties,
        addProperty,
        deleteProperty,
        updateProperty,
        seller,
        updateSellerProfile,
        sellerLoggedIn,
        justLoggedOut,
        clearJustLoggedOut,
        sellerLogin,
        sellerLogout,
        enquiries,
        updateEnquiryStatus,
        addEnquiry,
        resetDemoEnquiries,
        clearDemoEnquiries,
      }}
    >
      {children}
    </SellerContext.Provider>
  );
}

export function useSeller() {
  return useContext(SellerContext);
}
