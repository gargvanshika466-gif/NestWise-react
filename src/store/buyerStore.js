/* =========================================================
   BUYER STORE  (Redux Toolkit)

   Holds shared published properties (synchronized with
   SellerContext + propertiesApi), saved favorites, and
   buyer visit/enquiry requests.
========================================================= */

import {
  configureStore,
  createAsyncThunk,
  createSelector,
  createSlice,
} from "@reduxjs/toolkit";

import { fetchPropertiesApi, requestVisitApi } from "./propertiesApi";
import { getSharedPublishedProperties } from "./sharedProperties";

/* ---------- Async thunks ---------- */

export const fetchProperties = createAsyncThunk(
  "properties/fetch",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchPropertiesApi();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  },
  {
    condition: (_, { getState }) =>
      getState().properties.status !== "loading",
  }
);

export const requestVisit = createAsyncThunk(
  "visits/request",
  async (request, { rejectWithValue }) => {
    try {
      return await requestVisitApi(request);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

/* ---------- Properties slice ---------- */

const propertiesSlice = createSlice({
  name: "properties",

  initialState: {
    items: getSharedPublishedProperties(),
    status: "idle", // idle | loading | succeeded | failed
    error: null,
  },

  reducers: {
    syncSharedProperties(state, action) {
      state.items = getSharedPublishedProperties(action.payload);
      if (state.status === "idle") {
        state.status = "succeeded";
      }
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchProperties.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchProperties.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchProperties.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload || action.error.message || "Something went wrong.";
      });
  },
});

/* ---------- Favorites slice ---------- */

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem("buyerFavorites"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

const favoritesSlice = createSlice({
  name: "favorites",

  initialState: { ids: loadFavorites() },

  reducers: {
    toggleFavorite(state, action) {
      const id = action.payload;
      const key = String(id);
      if (state.ids.some((item) => String(item) === key)) {
        state.ids = state.ids.filter((item) => String(item) !== key);
      } else {
        state.ids.push(id);
      }
    },

    clearFavorites(state) {
      state.ids = [];
    },
  },
});

/* ---------- Visits slice ---------- */

const visitsSlice = createSlice({
  name: "visits",

  initialState: {
    requests: [],
    status: "idle",
    error: null,
  },

  reducers: {
    resetVisitStatus(state) {
      state.status = "idle";
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(requestVisit.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(requestVisit.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.requests.push(action.payload);
      })
      .addCase(requestVisit.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload || action.error.message || "Something went wrong.";
      });
  },
});

/* ---------- Actions ---------- */

export const { syncSharedProperties } = propertiesSlice.actions;
export const { toggleFavorite, clearFavorites } = favoritesSlice.actions;
export const { resetVisitStatus } = visitsSlice.actions;

/* ---------- Store ---------- */

export const store = configureStore({
  reducer: {
    properties: propertiesSlice.reducer,
    favorites: favoritesSlice.reducer,
    visits: visitsSlice.reducer,
  },
});

let lastSavedIds = store.getState().favorites.ids;

store.subscribe(() => {
  const ids = store.getState().favorites.ids;
  if (ids !== lastSavedIds) {
    lastSavedIds = ids;
    try {
      localStorage.setItem("buyerFavorites", JSON.stringify(ids));
    } catch {
      /* ignore storage issues */
    }
  }
});

/* ---------- Selectors ---------- */

export const selectFavoriteIds = (state) => state.favorites.ids;
export const selectProperties = (state) => state.properties.items;

export const selectSavedProperties = createSelector(
  [selectProperties, selectFavoriteIds],
  (items, ids) =>
    items.filter((property) =>
      ids.some((favId) => String(favId) === String(property.id))
    )
);

export const selectSavedSummary = createSelector(
  [selectSavedProperties],
  (saved) => {
    const total = saved.reduce((sum, property) => sum + Number(property.price || 0), 0);
    return {
      count: saved.length,
      total,
      average: saved.length ? Math.round(total / saved.length) : 0,
    };
  }
);
