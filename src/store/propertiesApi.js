/* =========================================================
   PROPERTIES API  (REST / Fetch + Shared Data + 3rd-Party API)

   - Uses Fetch API + AbortController when VITE_API_BASE_URL is configured.
   - Falls back cleanly to sharedProperties localStorage data so local
     and offline sessions continue seamlessly.
   - Integrates Open-Meteo public REST API for neighborhood weather info.
========================================================= */

import { ENV } from "../config/env";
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

const CITY_COORDINATES = {
  chandigarh: { lat: 30.7333, lon: 76.7794 },
  mohali: { lat: 30.7046, lon: 76.7179 },
  zirakpur: { lat: 30.6425, lon: 76.8173 },
  panchkula: { lat: 30.6942, lon: 76.8606 },
  delhi: { lat: 28.6139, lon: 77.209 },
  gurgaon: { lat: 28.4595, lon: 77.0266 },
  ludhiana: { lat: 30.901, lon: 75.8573 },
  jaipur: { lat: 26.9124, lon: 75.7873 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  bangalore: { lat: 12.9716, lon: 77.5946 },
  pune: { lat: 18.5204, lon: 73.8567 },
  hyderabad: { lat: 17.385, lon: 78.4867 },
  noida: { lat: 28.5355, lon: 77.391 },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function shouldSimulateError() {
  try {
    return localStorage.getItem("nestwiseSimulateError") === "true";
  } catch {
    return false;
  }
}

// GET /api/properties (uses Fetch API when VITE_API_BASE_URL is configured)
export async function fetchPropertiesApi() {
  if (shouldSimulateError()) {
    await wait(250);
    throw new Error(
      "We could not load the properties. Please check your connection and try again."
    );
  }

  if (ENV.API_BASE_URL && typeof fetch === "function") {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(`${ENV.API_BASE_URL}/properties`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (response.ok) {
        const remoteData = await response.json();
        if (Array.isArray(remoteData) && remoteData.length > 0) {
          return getSharedPublishedProperties(remoteData);
        }
      }
    } catch {
      // Fall back to shared localStorage data when remote REST endpoint is offline
    } finally {
      clearTimeout(timeoutId);
    }
  }

  await wait(350);
  return getSharedPublishedProperties();
}

// POST /api/visits (uses Fetch API when VITE_API_BASE_URL is configured)
export async function requestVisitApi(request) {
  if (shouldSimulateError()) {
    await wait(250);
    throw new Error("We could not send your visit request. Please try again.");
  }

  if (ENV.API_BASE_URL && typeof fetch === "function") {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(`${ENV.API_BASE_URL}/visits`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch {
      // Fall back cleanly to local visit confirmation
    } finally {
      clearTimeout(timeoutId);
    }
  }

  await wait(450);
  return {
    id: Date.now(),
    status: "requested",
    ...request,
  };
}

// Third-party REST API integration: live current weather for property city via Open-Meteo
export async function fetchCityWeatherApi(cityName) {
  if (!cityName || typeof fetch !== "function") {
    return null;
  }

  const coords = CITY_COORDINATES[String(cityName).trim().toLowerCase()];
  if (!coords) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const url = `${ENV.WEATHER_API_URL}?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,wind_speed_10m`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    if (!payload || !payload.current) {
      return null;
    }

    return {
      temperature: Math.round(payload.current.temperature_2m),
      windSpeed: Math.round(payload.current.wind_speed_10m),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
