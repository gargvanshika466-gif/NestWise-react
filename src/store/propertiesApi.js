/* =========================================================
   PROPERTIES API  (mock backend backed by sharedProperties)

   Reads the shared NestWise property catalog (platform +
   seller-published listings) with simulated async latency
   and optional error simulation.
========================================================= */

import {
  AMENITY_OPTIONS,
  BHK_OPTIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPES,
  formatPrice,
  getSharedPublishedProperties,
} from "./sharedProperties";

export {
  AMENITY_OPTIONS,
  BHK_OPTIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPES,
  formatPrice,
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function shouldSimulateError() {
  try {
    return localStorage.getItem("nestwiseSimulateError") === "true";
  } catch {
    return false;
  }
}

// GET /api/properties
export async function fetchPropertiesApi() {
  await wait(350);

  if (shouldSimulateError()) {
    throw new Error(
      "We could not load the properties. Please check your connection and try again."
    );
  }

  return getSharedPublishedProperties();
}

// POST /api/visits
export async function requestVisitApi(request) {
  await wait(450);

  if (shouldSimulateError()) {
    throw new Error("We could not send your visit request. Please try again.");
  }

  return {
    id: Date.now(),
    status: "requested",
    ...request,
  };
}
