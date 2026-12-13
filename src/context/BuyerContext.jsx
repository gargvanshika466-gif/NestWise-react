/* eslint-disable react-refresh/only-export-components */

/* =========================================================
   BUYER CONTEXT  (React Context API + useState)

   Stores:
   - buyer: name, email, phone
   - preferences: saved property search filters
========================================================= */

import { createContext, useContext, useState } from "react";
import {
  AMENITY_OPTIONS,
  BHK_OPTIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPES,
} from "../store/propertiesApi";

export const initialPreferences = {
  search: "",
  listingType: "",
  location: "",
  type: "",
  bhk: "",
  furnishing: "",
  amenities: [],
  minBudget: "",
  maxBudget: "",
};

const emptyBuyer = { name: "", email: "", phone: "" };
const BUYER_DATA_KEY = "buyerData";
const BUYER_PREFERENCES_KEY = "buyerPreferences";
const BUYER_LOGGED_IN_KEY = "buyerLoggedIn";
const ACTIVE_ROLE_KEY = "nestwiseActiveRole";

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value || fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function normalizePreferences(saved = {}) {
  let listingType = "";
  if (saved.listingType === "rent" || saved.listingType === "sale") {
    listingType = saved.listingType;
  }

  return {
    search: saved.search || "",
    listingType,
    location: saved.location || "",
    type: saved.type || saved.propertyType || "",
    bhk: saved.bhk || "",
    furnishing: saved.furnishing || "",
    amenities: Array.isArray(saved.amenities) ? saved.amenities : [],
    minBudget: saved.minBudget || "",
    maxBudget: saved.maxBudget || "",
  };
}

const FILTER_KEYS = [
  "q",
  "listing",
  "city",
  "type",
  "bhk",
  "furnishing",
  "amenities",
  "min",
  "max",
];

function getAllowedOption(allowedList, value) {
  if (allowedList.includes(value)) {
    return value;
  }
  return "";
}

// Convert preferences object into URL query parameters
export function preferencesToParams(preferences, view = {}) {
  const params = new URLSearchParams();

  if (preferences.search) params.set("q", preferences.search);
  if (preferences.listingType) params.set("listing", preferences.listingType);
  if (preferences.location) params.set("city", preferences.location);
  if (preferences.type) params.set("type", preferences.type);
  if (preferences.bhk) params.set("bhk", preferences.bhk);
  if (preferences.furnishing) params.set("furnishing", preferences.furnishing);

  if (preferences.amenities && preferences.amenities.length > 0) {
    params.set("amenities", preferences.amenities.join(","));
  }

  if (preferences.minBudget !== "") params.set("min", preferences.minBudget);
  if (preferences.maxBudget !== "") params.set("max", preferences.maxBudget);

  if (view.sort && view.sort !== "recommended") params.set("sort", view.sort);
  if (view.saved) params.set("saved", "1");

  return params;
}

// Read URL query parameters back into a preferences object
export function paramsToPreferences(params) {
  const hasAnyFilter = FILTER_KEYS.some((key) => params.has(key));
  if (!hasAnyFilter) {
    return null;
  }

  const listingParam = params.get("listing");
  let listingType = "";
  if (listingParam === "rent" || listingParam === "sale") {
    listingType = listingParam;
  }

  const rawAmenities = params.get("amenities") || "";
  const validAmenities = rawAmenities
    .split(",")
    .filter((amenity) => AMENITY_OPTIONS.includes(amenity));

  return {
    search: params.get("q") || "",
    listingType,
    location: params.get("city") || "",
    type: getAllowedOption(PROPERTY_TYPES, params.get("type")),
    bhk: getAllowedOption(BHK_OPTIONS, params.get("bhk")),
    furnishing: getAllowedOption(FURNISHING_OPTIONS, params.get("furnishing")),
    amenities: validAmenities,
    minBudget: params.get("min") || "",
    maxBudget: params.get("max") || "",
  };
}

const BuyerContext = createContext(null);

export function BuyerProvider({ children }) {
  const [buyer, setBuyer] = useState(() => {
    const savedBuyer = readStorage(BUYER_DATA_KEY, emptyBuyer);
    return {
      name: savedBuyer.name || "",
      email: savedBuyer.email || "",
      phone: savedBuyer.phone || "",
    };
  });

  const [buyerLoggedIn, setBuyerLoggedIn] = useState(() => {
    try {
      return (
        localStorage.getItem(BUYER_LOGGED_IN_KEY) === "true" ||
        localStorage.getItem(ACTIVE_ROLE_KEY) === "buyer"
      );
    } catch {
      return false;
    }
  });

  const [preferences, setPreferences] = useState(() => {
    const savedPrefs = readStorage(BUYER_PREFERENCES_KEY, {});
    return normalizePreferences(savedPrefs);
  });

  function saveBuyer(newBuyerData) {
    const nextBuyer = { ...emptyBuyer, ...newBuyerData };
    setBuyer(nextBuyer);
    writeStorage(BUYER_DATA_KEY, nextBuyer);
  }

  // Mark buyer session active and store their role & basic details
  function buyerLogin(newBuyerData) {
    saveBuyer(newBuyerData);
    setBuyerLoggedIn(true);
    try {
      localStorage.setItem(BUYER_LOGGED_IN_KEY, "true");
      localStorage.setItem(ACTIVE_ROLE_KEY, "buyer");
    } catch {
      // Ignore storage errors
    }
  }

  // Clear buyer authentication session, role, and personal details on logout
  function buyerLogout() {
    setBuyerLoggedIn(false);
    setBuyer(emptyBuyer);
    try {
      localStorage.removeItem(BUYER_LOGGED_IN_KEY);
      localStorage.removeItem(BUYER_DATA_KEY);
      if (localStorage.getItem(ACTIVE_ROLE_KEY) === "buyer") {
        localStorage.removeItem(ACTIVE_ROLE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function updatePreferences(newPreferences) {
    const nextPrefs = normalizePreferences(newPreferences);
    setPreferences(nextPrefs);
    writeStorage(BUYER_PREFERENCES_KEY, nextPrefs);
  }

  function resetPreferences() {
    setPreferences(initialPreferences);
    writeStorage(BUYER_PREFERENCES_KEY, initialPreferences);
  }

  const firstName = buyer.name.trim().split(" ")[0] || "";

  return (
    <BuyerContext.Provider
      value={{
        buyer,
        buyerLoggedIn,
        preferences,
        firstName,
        saveBuyer,
        buyerLogin,
        buyerLogout,
        updatePreferences,
        resetPreferences,
      }}
    >
      {children}
    </BuyerContext.Provider>
  );
}

export function useBuyer() {
  const context = useContext(BuyerContext);
  if (!context) {
    throw new Error("useBuyer must be used inside <BuyerProvider>");
  }
  return context;
}
