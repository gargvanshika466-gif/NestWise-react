import {
  formatListingPrice,
  formatPrice,
  getSharedPublishedProperties,
  initializeSharedProperties,
  normalizeProperty,
  PROPERTIES_INITIALIZED_KEY,
  SELLER_PROPERTIES_KEY,
} from "../store/sharedProperties";
import {
  clearFavorites,
  selectSavedProperties,
  store,
  syncSharedProperties,
  toggleFavorite,
} from "../store/buyerStore";
import { fetchCityWeatherApi } from "../store/propertiesApi";
import { validators } from "../hooks/useForm";

describe("sharedProperties utilities (Unit Tests)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("formatPrice formats Indian Rupee amounts and fallback text cleanly", () => {
    expect(formatPrice(18000)).toBe("₹18,000");
    expect(formatPrice(15000000)).toBe("₹1,50,00,000");
    expect(formatPrice(0)).toBe("Price on request");
    expect(formatPrice("")).toBe("Price on request");
  });

  test("formatListingPrice distinguishes rent and sale properties", () => {
    expect(formatListingPrice({ listingType: "rent", rent: 24000 })).toBe("₹24,000/mo");
    expect(formatListingPrice({ listingType: "sale", salePrice: 9500000 })).toBe("₹95,00,000");
  });

  test("normalizeProperty handles Residential Plot specs without 0 BHK errors", () => {
    const plot = normalizeProperty({
      id: 501,
      title: "Corner Residential Plot",
      type: "Residential Plot",
      listingType: "sale",
      salePrice: 5400000,
      city: "Zirakpur",
      location: "Patiala Road",
      area: 1350,
    });
    expect(plot.bhk).toBe("Plot");
    expect(plot.bedrooms).toBe(0);
    expect(plot.bathrooms).toBe(0);
    expect(plot.fullLocation).toBe("Patiala Road, Zirakpur");
  });

  test("initializeSharedProperties seeds once and preserves existing/deleted user properties", () => {
    const firstSeed = initializeSharedProperties();
    expect(firstSeed.length).toBe(14);
    expect(localStorage.getItem(PROPERTIES_INITIALIZED_KEY)).toBe("true");

    // Second load must not duplicate properties
    const secondLoad = initializeSharedProperties();
    expect(secondLoad.length).toBe(14);

    // Existing user-created properties must never be overwritten
    localStorage.removeItem(PROPERTIES_INITIALIZED_KEY);
    localStorage.setItem(
      SELLER_PROPERTIES_KEY,
      JSON.stringify([{ id: 777, title: "User Home", status: "Published" }])
    );
    const preserved = initializeSharedProperties();
    expect(preserved).toHaveLength(1);
    expect(preserved[0].id).toBe(777);
  });

  test("getSharedPublishedProperties hides Pending and Draft listings from buyers", () => {
    const sample = [
      { id: 1, title: "Live Villa", status: "Published" },
      { id: 2, title: "Pending Flat", status: "Pending" },
      { id: 3, title: "Draft House", status: "Draft" },
    ];
    const buyerVisible = getSharedPublishedProperties(sample);
    expect(buyerVisible.map((item) => item.id)).toEqual([1]);
  });
});

describe("buyerStore favorites & weather REST helper (Unit Tests)", () => {
  beforeEach(() => {
    localStorage.clear();
    store.dispatch(clearFavorites());
  });

  test("toggleFavorite persists wishlist IDs and excludes deleted properties", () => {
    const seeded = initializeSharedProperties();
    store.dispatch(syncSharedProperties(seeded));

    store.dispatch(toggleFavorite(101));
    expect(selectSavedProperties(store.getState())).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem("buyerFavorites"))).toEqual([101]);

    // Toggle again removes from saved
    store.dispatch(toggleFavorite(101));
    expect(selectSavedProperties(store.getState())).toHaveLength(0);
  });

  test("fetchCityWeatherApi consumes REST Fetch API and returns weather data", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { temperature_2m: 26.4, wind_speed_10m: 9.2 },
      }),
    });

    const weather = await fetchCityWeatherApi("Chandigarh");
    expect(weather).toEqual({ temperature: 26, windSpeed: 9 });
    expect(global.fetch).toHaveBeenCalledTimes(1);

    global.fetch = originalFetch;
  });

  test("validators validate email, phone, and required name", () => {
    expect(validators.name("A")).toMatch(/at least 2/i);
    expect(validators.name("Simran Kaur")).toBe("");
    expect(validators.email("invalid-email")).toMatch(/valid email/i);
    expect(validators.email("user@nestwise.in")).toBe("");
    expect(validators.phone("9876543210", true)).toBe("");
  });
});
