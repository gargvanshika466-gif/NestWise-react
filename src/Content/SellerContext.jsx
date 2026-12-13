/* eslint-disable react-refresh/only-export-components */

import { createContext, useCallback, useContext, useEffect, useState } from "react";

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

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota errors */
  }
}

export function SellerProvider({ children }) {
  const [properties, setProperties] = useState(() => {
    const saved = readJSON(PROPERTIES_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [sellerLoggedIn, setSellerLoggedIn] = useState(() => {
    try {
      return localStorage.getItem(LOGGED_IN_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [seller, setSeller] = useState(() => {
    const saved = readJSON(PROFILE_KEY, { name: "", email: "", phone: "" });
    return {
      name: saved?.name || "",
      email: saved?.email || "",
      phone: saved?.phone || "",
    };
  });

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

  useEffect(() => {
    writeJSON(PROPERTIES_KEY, properties);
  }, [properties]);

  useEffect(() => {
    try {
      localStorage.setItem(LOGGED_IN_KEY, String(sellerLoggedIn));
    } catch {
      /* ignore */
    }
  }, [sellerLoggedIn]);

  useEffect(() => {
    writeJSON(ENQUIRIES_KEY, enquiries);
  }, [enquiries]);

  const addProperty = useCallback((property) => {
    const now = new Date().toISOString();
    const newProperty = {
      id: Date.now(),
      createdAt: now,
      updatedAt: now,
      amenities: [],
      images: property.image ? [property.image] : [],
      ...property,
    };
    setProperties((prevProperties) => [...prevProperties, newProperty]);
    return newProperty;
  }, []);

  const deleteProperty = useCallback((id) => {
    setProperties((prevProperties) =>
      prevProperties.filter((property) => String(property.id) !== String(id))
    );
  }, []);

  const updateProperty = useCallback((id, updatedProperty) => {
    const now = new Date().toISOString();
    setProperties((prevProperties) =>
      prevProperties.map((property) =>
        String(property.id) === String(id)
          ? { ...property, ...updatedProperty, updatedAt: now }
          : property
      )
    );
  }, []);

  const updateSellerProfile = useCallback((profileData) => {
    setSeller((prev) => {
      const next = {
        name: profileData.name ?? prev.name,
        email: profileData.email ?? prev.email,
        phone: profileData.phone ?? prev.phone,
      };
      writeJSON(PROFILE_KEY, next);
      return next;
    });
  }, []);

  const sellerLogin = useCallback((profileData = null) => {
    try {
      localStorage.setItem(LOGGED_IN_KEY, "true");
      localStorage.setItem(ACTIVE_ROLE_KEY, "seller");
    } catch {
      /* ignore */
    }
    setSellerLoggedIn(true);

    if (profileData) {
      setSeller((prev) => {
        const next = {
          name: profileData.name || prev.name || "",
          email: profileData.email || prev.email || "",
          phone: profileData.phone || prev.phone || "",
        };
        writeJSON(PROFILE_KEY, next);
        return next;
      });
    }
  }, []);

  const sellerLogout = useCallback(() => {
    setSellerLoggedIn(false);
    try {
      localStorage.removeItem(LOGGED_IN_KEY);
      if (localStorage.getItem(ACTIVE_ROLE_KEY) === "seller") {
        localStorage.removeItem(ACTIVE_ROLE_KEY);
      }
    } catch {
      /* ignore */
    }
    // Note: we do NOT clear sellerProperties or sellerEnquiries so data persists across sessions
  }, []);

  const updateEnquiryStatus = useCallback((id, status) => {
    setEnquiries((prev) =>
      prev.map((item) =>
        String(item.id) === String(id) ? { ...item, status } : item
      )
    );
  }, []);

  const addEnquiry = useCallback((enquiry) => {
    const newEnquiry = {
      id: `enq-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      status: "New",
      isDemo: false,
      ...enquiry,
    };
    setEnquiries((prev) => [newEnquiry, ...prev]);
    return newEnquiry;
  }, []);

  const resetDemoEnquiries = useCallback(() => {
    setEnquiries((prev) => {
      const nonDemo = prev.filter((e) => !e.isDemo);
      return [...nonDemo, ...DEFAULT_DEMO_ENQUIRIES];
    });
  }, []);

  const clearDemoEnquiries = useCallback(() => {
    setEnquiries((prev) => prev.filter((e) => !e.isDemo));
  }, []);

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
