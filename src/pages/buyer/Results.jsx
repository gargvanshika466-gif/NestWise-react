import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import "./results.css";

import FormInput from "../../components/FormInput";
import useDebounce from "../../hooks/useDebounce";
import useForm, { todayISO, validators, validateBudget } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { fetchCityWeatherApi } from "../../store/propertiesApi";

import {
  initialPreferences,
  paramsToPreferences,
  preferencesToParams,
  useBuyer,
} from "../../context/BuyerContext";

import { useSeller } from "../../Content/SellerContext";

import {
  clearFavorites,
  fetchProperties,
  requestVisit,
  resetVisitStatus,
  selectFavoriteIds,
  selectProperties,
  selectSavedProperties,
  selectSavedSummary,
  toggleFavorite,
} from "../../store/buyerStore";

import {
  AMENITY_OPTIONS,
  BHK_OPTIONS,
  FALLBACK_PROPERTY_IMAGE,
  FURNISHING_OPTIONS,
  PROPERTY_TYPES,
  formatListingPrice,
  formatPrice,
} from "../../store/sharedProperties";

const MAX_SEARCH_BUDGET = 500000000;
const SORT_OPTIONS = ["recommended", "low", "high"];

const BUDGET_PRESETS = [
  { label: "Under ₹15k", min: "", max: "15000" },
  { label: "₹15k – ₹30k", min: "15000", max: "30000" },
  { label: "₹30k – ₹60k", min: "30000", max: "60000" },
  { label: "Sale: Under ₹2 Cr", min: "", max: "20000000" },
];

const LISTING_FILTERS = [
  { label: "All", value: "" },
  { label: "For Rent", value: "rent" },
  { label: "For Sale", value: "sale" },
];

// Reusable pill button group for filter options
function PillGroup({ options, value, onChange }) {
  return (
    <div className="nw-pills">
      {options.map((option) => {
        const isActive = value === option;
        return (
          <button
            type="button"
            key={option}
            className={isActive ? "nw-pill active" : "nw-pill"}
            onClick={() => onChange(isActive ? "" : option)}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

// Placeholder card shown while properties are loading
function PropertySkeleton() {
  return (
    <div className="nw-card nw-skeleton" aria-hidden="true">
      <div className="nw-skeleton-image" />
      <div className="nw-card-body">
        <div className="nw-skeleton-line nw-w-40" />
        <div className="nw-skeleton-line nw-w-70" />
        <div className="nw-skeleton-line nw-w-50" />
        <div className="nw-skeleton-line nw-w-90" />
      </div>
    </div>
  );
}

// Individual property card shown in the browse grid (memoized to avoid redundant re-renders)
const PropertyCard = memo(function PropertyCard({
  property,
  index,
  favorite,
  onFavorite,
  onOpen,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageSrc = imageFailed
    ? FALLBACK_PROPERTY_IMAGE
    : property.image || FALLBACK_PROPERTY_IMAGE;

  let listingLabel = "For Rent";
  let listingClass = "nw-listing-chip is-rent";
  if (property.listingType === "sale") {
    listingLabel = "For Sale";
    listingClass = "nw-listing-chip is-sale";
  }

  function handleCardKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(property);
    }
  }

  function handleFavoriteClick(event) {
    event.stopPropagation();
    onFavorite(property.id);
  }

  return (
    <article
      className="nw-card"
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      <div
        className="nw-card-image"
        onClick={() => onOpen(property)}
        role="button"
        tabIndex={0}
        onKeyDown={handleCardKeyDown}
      >
        <img
          src={imageSrc}
          alt={property.title}
          onError={() => setImageFailed(true)}
        />

        <span className={listingClass}>{listingLabel}</span>

        {property.source === "seller" ? (
          <span className="nw-badge nw-badge-owner">Owner Listed</span>
        ) : (
          property.rating >= 4.8 && <span className="nw-badge">★ Top Rated</span>
        )}

        <button
          type="button"
          className={favorite ? "nw-fav active" : "nw-fav"}
          onClick={handleFavoriteClick}
          aria-label={favorite ? "Remove from saved properties" : "Save property"}
          aria-pressed={favorite}
        >
          {favorite ? "♥" : "♡"}
        </button>

        <span className="nw-type-chip">{property.type}</span>
      </div>

      <div className="nw-card-body">
        <div className="nw-price-row">
          <h3>{formatListingPrice(property)}</h3>
          <span className="nw-bhk">
            {property.bhk || `${property.bedrooms} BHK`}
          </span>
        </div>

        <h4>{property.title}</h4>

        <p className="nw-location">
          📍 {property.fullLocation || property.location}
        </p>

        <p className="nw-desc">{property.description}</p>

        {property.type === "Residential Plot" ? (
          <div className="nw-tags">
            <span>Freehold Plot</span>
            {property.area && <span>{property.area} sq.ft</span>}
            {property.floor && <span>{property.floor}</span>}
          </div>
        ) : (
          <div className="nw-tags">
            {property.furnishing && <span>{property.furnishing}</span>}
            {property.area && <span>{property.area} sq.ft</span>}
            {property.bathrooms > 0 && <span>{property.bathrooms} Bath</span>}
          </div>
        )}

        {property.amenities && property.amenities.length > 0 && (
          <div className="nw-amenity-row">
            {property.amenities.slice(0, 4).map((amenity) => (
              <span key={amenity}>✓ {amenity}</span>
            ))}
          </div>
        )}

        <button
          type="button"
          className="nw-view-btn"
          onClick={() => onOpen(property)}
        >
          View Property Details →
        </button>
      </div>
    </article>
  );
});

/* ---------- Contact / Enquiry & Visit Request Form ---------- */

function validateEnquiry(values) {
  let messageError = "";
  if (!values.message || values.message.trim().length < 5) {
    messageError = "Please enter a brief enquiry message (at least 5 characters).";
  }

  return {
    name: validators.name(values.name),
    email: validators.email(values.email),
    phone: validators.phone(values.phone, true),
    visitDate: values.visitDate ? validators.visitDate(values.visitDate) : "",
    message: messageError,
  };
}

function PropertyEnquiryForm({ property }) {
  const dispatch = useDispatch();
  const { buyer } = useBuyer();
  const { addEnquiry } = useSeller();
  const { showToast } = useToast();

  const { requests, status, error } = useSelector((state) => state.visits);
  const existingRequest = requests.find(
    (request) => String(request.propertyId) === String(property.id)
  );
  const isSending = status === "loading";

  const form = useForm({
    initialValues: {
      name: buyer.name,
      email: buyer.email,
      phone: buyer.phone,
      visitDate: "",
      message: `Hi, I am interested in "${property.title}" and would like more details.`,
    },

    validate: validateEnquiry,

    onSubmit(values) {
      const cleanName = values.name.trim();
      const cleanEmail = values.email.trim();
      const cleanPhone = values.phone.trim();
      const cleanMessage = values.message.trim();

      // Save visit request in Redux
      dispatch(
        requestVisit({
          propertyId: property.id,
          propertyTitle: property.title,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          visitDate: values.visitDate || todayISO(1),
        })
      );

      // Also save the enquiry in SellerContext so the seller sees it
      const fullMessage = values.visitDate
        ? `${cleanMessage} (Preferred visit: ${values.visitDate})`
        : cleanMessage;

      addEnquiry({
        buyerName: cleanName,
        buyerEmail: cleanEmail,
        buyerPhone: cleanPhone,
        propertyId: property.id,
        propertyTitle: property.title,
        message: fullMessage,
      });

      showToast("Enquiry sent to the property owner!");
    },
  });

  useEffect(() => {
    dispatch(resetVisitStatus());
  }, [dispatch, property.id]);

  if (existingRequest) {
    return (
      <div className="nw-banner nw-banner-success" role="status">
        <span>
          ✓ Enquiry sent! Your request for{" "}
          <strong>{property.title}</strong> has been shared with the owner. They
          will reach you at {existingRequest.phone}.
        </span>
      </div>
    );
  }

  const messageField = form.getFieldProps("message");

  return (
    <form className="nw-visit-form" onSubmit={form.handleSubmit} noValidate>
      <h3>Contact Owner / Send Enquiry</h3>

      <div className="nw-form-row">
        <FormInput
          label="Your Name"
          placeholder="Full name"
          autoComplete="name"
          required
          {...form.getFieldProps("name")}
        />

        <FormInput
          label="Phone"
          type="tel"
          placeholder="10-digit mobile"
          autoComplete="tel"
          inputMode="numeric"
          required
          {...form.getFieldProps("phone")}
        />
      </div>

      <FormInput
        label="Email"
        type="email"
        placeholder="name@example.com"
        autoComplete="email"
        required
        {...form.getFieldProps("email")}
      />

      <FormInput
        label="Preferred Visit Date (Optional)"
        type="date"
        min={todayISO()}
        {...form.getFieldProps("visitDate")}
      />

      <div className="nw-field">
        <label htmlFor="enquiry-msg">
          Enquiry Message <span className="nw-required">*</span>
        </label>
        <textarea
          id="enquiry-msg"
          name="message"
          rows="3"
          className={
            messageField.error ? "nw-input nw-textarea invalid" : "nw-input nw-textarea"
          }
          value={form.values.message}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
        />
        {messageField.error && (
          <p className="nw-error" role="alert">
            ⚠ {messageField.error}
          </p>
        )}
      </div>

      {status === "failed" && (
        <div className="nw-banner nw-banner-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <button type="submit" className="nw-view-btn" disabled={isSending}>
        {isSending ? "Sending enquiry..." : "Send Enquiry →"}
      </button>
    </form>
  );
}

/* ---------- Dedicated Property Details Page (/results/:propertyId) ---------- */

function PropertyDetailsView({ property, favorite, onFavorite, onBack }) {
  let gallery = [property.image || FALLBACK_PROPERTY_IMAGE];
  if (Array.isArray(property.images) && property.images.length > 0) {
    gallery = property.images;
  }

  const [activeIndex, setActiveIndex] = useState(0);
  const [cityWeather, setCityWeather] = useState(null);
  const currentIndex = activeIndex < gallery.length ? activeIndex : 0;

  useEffect(() => {
    let cancelled = false;
    fetchCityWeatherApi(property.city).then((result) => {
      if (!cancelled && result) {
        setCityWeather(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [property.city]);

  return (
    <section className="nw-detail-page">
      <div className="nw-detail-topbar">
        <button type="button" className="nw-detail-back" onClick={onBack}>
          ← Back to Browse Homes
        </button>

        <button
          type="button"
          className={favorite ? "nw-fav-toggle active" : "nw-fav-toggle"}
          onClick={() => onFavorite(property.id)}
        >
          {favorite ? "♥ Saved" : "♡ Save Property"}
        </button>
      </div>

      <div className="nw-detail-layout">
        {/* Left: Gallery + Full Property Details */}
        <div className="nw-detail-main">
          <div className="nw-detail-hero">
            <img
              src={gallery[currentIndex] || FALLBACK_PROPERTY_IMAGE}
              alt={property.title}
              onError={(event) => {
                event.target.src = FALLBACK_PROPERTY_IMAGE;
              }}
            />
            <span className="nw-detail-listing-badge">
              {property.listingType === "sale" ? "For Sale" : "For Rent"}
            </span>
          </div>

          {gallery.length > 1 && (
            <div className="nw-detail-thumbs" role="list" aria-label="Property gallery">
              {gallery.map((src, idx) => (
                <button
                  type="button"
                  key={`${src.slice(0, 20)}-${idx}`}
                  className={
                    idx === currentIndex
                      ? "nw-detail-thumb is-active"
                      : "nw-detail-thumb"
                  }
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                >
                  <img
                    src={src}
                    alt={`${property.title} ${idx + 1}`}
                    onError={(event) => {
                      event.target.src = FALLBACK_PROPERTY_IMAGE;
                    }}
                  />
                </button>
              ))}
            </div>
          )}

          <div className="nw-detail-card">
            <div className="nw-detail-head">
              <div>
                <div className="nw-detail-chips">
                  <span className="nw-bhk">{property.type}</span>
                  {property.bhk && <span className="nw-bhk">{property.bhk}</span>}
                  {property.source === "seller" && (
                    <span className="nw-owner-tag">Verified Owner Listing</span>
                  )}
                  {cityWeather && (
                    <span className="nw-bhk">
                      🌤️ {cityWeather.temperature}°C in {property.city}
                    </span>
                  )}
                </div>
                <h1>{property.title}</h1>
                <p className="nw-detail-location">
                  📍 {property.fullLocation || property.location}
                  {property.address ? ` — ${property.address}` : ""}
                </p>
                {property.landmark && (
                  <p className="nw-detail-landmark">
                    Landmark: Near {property.landmark}
                  </p>
                )}
              </div>

              <div className="nw-detail-price">
                <strong>{formatListingPrice(property)}</strong>
                {property.listingType !== "sale" && property.securityDeposit ? (
                  <small>Deposit: {formatPrice(property.securityDeposit)}</small>
                ) : null}
              </div>
            </div>

            <div className="nw-detail-specs">
              {property.type !== "Residential Plot" && (
                <>
                  <div>
                    <small>Bedrooms</small>
                    <strong>{property.bedrooms || property.bhk || "—"}</strong>
                  </div>
                  <div>
                    <small>Bathrooms</small>
                    <strong>{property.bathrooms || "—"}</strong>
                  </div>
                </>
              )}
              <div>
                <small>Area</small>
                <strong>
                  {property.area ? `${property.area} sq.ft` : "Not specified"}
                </strong>
              </div>
              <div>
                <small>Furnishing</small>
                <strong>{property.furnishing || "Not specified"}</strong>
              </div>
              <div>
                <small>Property Type</small>
                <strong>{property.type}</strong>
              </div>
              {property.floor && (
                <div>
                  <small>{property.type === "Residential Plot" ? "Plot Details" : "Floor"}</small>
                  <strong>{property.floor}</strong>
                </div>
              )}
            </div>

            <div className="nw-detail-section">
              <h2>Property Description</h2>
              <p className="nw-detail-description">{property.description}</p>
            </div>

            <div className="nw-detail-section">
              <h2>Amenities</h2>
              {property.amenities && property.amenities.length > 0 ? (
                <div className="nw-detail-amenities">
                  {property.amenities.map((amenity) => (
                    <span key={amenity}>✓ {amenity}</span>
                  ))}
                </div>
              ) : (
                <p className="nw-detail-empty-note">
                  Contact owner for full amenities list.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Contact & Enquiry Panel */}
        <aside className="nw-detail-sidebar">
          <div className="nw-detail-enquiry-card">
            <div className="nw-detail-enquiry-price">
              <span>
                {property.listingType === "sale" ? "Sale Price" : "Monthly Rent"}
              </span>
              <strong>{formatListingPrice(property)}</strong>
            </div>
            <PropertyEnquiryForm property={property} />
          </div>
        </aside>
      </div>
    </section>
  );
}

function MissingPropertyView({ onBack }) {
  return (
    <div className="nw-empty nw-detail-missing">
      <div className="nw-empty-icon">🏚️</div>
      <h3>Property Not Found</h3>
      <p>
        This property may have been unpublished, moved to draft, or removed by
        the owner.
      </p>
      <button type="button" onClick={onBack}>
        Back to Browse Homes
      </button>
    </div>
  );
}

// Filter and sort properties based on active filters and selected sort order
function filterAndSortProperties(
  properties,
  filters,
  searchOverride,
  sortBy,
  showFavorites,
  favorites,
  budgetError
) {
  const rawSearch = searchOverride !== undefined ? searchOverride : filters.search;
  const searchQuery = String(rawSearch || "").trim().toLowerCase();
  const cityQuery = filters.location.trim().toLowerCase();
  const selectedAmenities = filters.amenities;

  const filtered = properties.filter((property) => {
    // In Saved Properties view, always include saved homes (and allow keyword search)
    if (showFavorites) {
      const isFavorite = favorites.some(
        (favId) => String(favId) === String(property.id)
      );
      if (!isFavorite) {
        return false;
      }

      if (searchQuery) {
        const inTitle = property.title.toLowerCase().includes(searchQuery);
        const inLocation = property.location.toLowerCase().includes(searchQuery);
        const inFullLoc = (property.fullLocation || "").toLowerCase().includes(searchQuery);
        const inType = property.type.toLowerCase().includes(searchQuery);
        if (!inTitle && !inLocation && !inFullLoc && !inType) {
          return false;
        }
      }
      return true;
    }

    if (searchQuery) {
      const inTitle = property.title.toLowerCase().includes(searchQuery);
      const inLocation = property.location.toLowerCase().includes(searchQuery);
      const inFullLoc = (property.fullLocation || "").toLowerCase().includes(searchQuery);
      const inType = property.type.toLowerCase().includes(searchQuery);
      const inDesc = property.description.toLowerCase().includes(searchQuery);
      if (!inTitle && !inLocation && !inFullLoc && !inType && !inDesc) {
        return false;
      }
    }

    if (filters.listingType && property.listingType !== filters.listingType) {
      return false;
    }

    if (cityQuery) {
      const matchesCity =
        property.location.toLowerCase().includes(cityQuery) ||
        (property.fullLocation || "").toLowerCase().includes(cityQuery);
      if (!matchesCity) {
        return false;
      }
    }

    if (filters.type && property.type !== filters.type) {
      return false;
    }

    if (filters.bhk && property.bhk !== filters.bhk) {
      return false;
    }

    if (filters.furnishing && property.furnishing !== filters.furnishing) {
      return false;
    }

    for (const amenity of selectedAmenities) {
      if (!property.amenities.includes(amenity)) {
        return false;
      }
    }

    if (!budgetError && filters.minBudget !== "") {
      if (property.price < Number(filters.minBudget)) {
        return false;
      }
    }

    if (!budgetError && filters.maxBudget !== "") {
      if (property.price > Number(filters.maxBudget)) {
        return false;
      }
    }

    return true;
  });

  if (sortBy === "low") {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sortBy === "high") {
    return [...filtered].sort((a, b) => b.price - a.price);
  }

  return [...filtered].sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt || a.id || 0).getTime();
    const timeB = new Date(b.updatedAt || b.createdAt || b.id || 0).getTime();
    if (a.source === "seller" && b.source !== "seller") return -1;
    if (b.source === "seller" && a.source !== "seller") return 1;
    return timeB - timeA || (b.rating || 0) - (a.rating || 0);
  });
}

/* ---------- Main Buyer Browse Page (/results) ---------- */

const INITIAL_VISIBLE_COUNT = 9;

function Results() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const { propertyId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const { buyer, preferences, updatePreferences } = useBuyer();

  // Shared published properties and favorites from Redux store
  const properties = useSelector(selectProperties);
  const { status, error } = useSelector((state) => state.properties);
  const favorites = useSelector(selectFavoriteIds);
  const savedProperties = useSelector(selectSavedProperties);
  const savedSummary = useSelector(selectSavedSummary);

  const sortParam = searchParams.get("sort");
  const sortBy = SORT_OPTIONS.includes(sortParam) ? sortParam : "recommended";
  const showFavorites = searchParams.get("saved") === "1";

  const [filters, setFilters] = useState(
    () => paramsToPreferences(searchParams) || preferences
  );
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const loadMoreRef = useRef(null);

  const debouncedSearch = useDebounce(filters.search, 250);
  const effectiveSearch = filters.search === "" ? "" : debouncedSearch;

  const isLoading = status === "loading";

  useEffect(() => {
    if (propertyId) {
      document.title = "NestWise | Property Details";
    } else if (showFavorites) {
      document.title = "NestWise | Saved Properties";
    } else {
      document.title = "NestWise | Browse Homes";
    }
  }, [propertyId, showFavorites]);

  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchProperties());
    }
  }, [status, dispatch]);

  // Collect unique city options for the location filter (memoized)
  const cities = useMemo(() => {
    const list = [];
    for (const property of properties) {
      if (property.location && !list.includes(property.location)) {
        list.push(property.location);
      }
    }
    return list;
  }, [properties]);

  // Calculate average monthly rent across rental properties (memoized)
  const averagePrice = useMemo(() => {
    const rentListings = properties.filter(
      (property) => property.listingType !== "sale" && property.price > 0
    );
    if (rentListings.length === 0) {
      return 0;
    }
    const rentSum = rentListings.reduce((sum, item) => sum + item.price, 0);
    return Math.round(rentSum / rentListings.length);
  }, [properties]);

  function applyFilters(changedFilters, view = {}, options = {}) {
    const nextFilters = {
      ...changedFilters,
      amenities: [...(changedFilters.amenities || [])],
    };

    setFilters(nextFilters);
    updatePreferences(nextFilters);

    let sortValue = sortBy;
    if (view.sort !== undefined) {
      sortValue = view.sort;
    }

    let savedValue = showFavorites;
    if (view.saved !== undefined) {
      savedValue = view.saved;
    }

    const query = preferencesToParams(nextFilters, {
      sort: sortValue,
      saved: savedValue,
    }).toString();

    let shouldReplace = true;
    if (options.replace !== undefined) {
      shouldReplace = options.replace;
    }

    setSearchParams(query, { replace: shouldReplace });
  }

  function updateFilter(key, value) {
    applyFilters({ ...filters, [key]: value });
  }

  function toggleAmenity(amenity) {
    const currentAmenities = filters.amenities || [];
    let nextAmenities;
    if (currentAmenities.includes(amenity)) {
      nextAmenities = currentAmenities.filter((item) => item !== amenity);
    } else {
      nextAmenities = [...currentAmenities, amenity];
    }

    applyFilters({ ...filters, amenities: nextAmenities });
  }

  function applyPreset(preset) {
    applyFilters({
      ...filters,
      minBudget: preset.min,
      maxBudget: preset.max,
    });
  }

  function clearBudget() {
    applyFilters({ ...filters, minBudget: "", maxBudget: "" });
  }

  function resetFilters() {
    applyFilters(initialPreferences, { sort: "recommended", saved: false });
  }

  function changeSort(value) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === "recommended") {
          next.delete("sort");
        } else {
          next.set("sort", value);
        }
        return next;
      },
      { replace: true }
    );
  }

  function toggleSavedView() {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (showFavorites) {
        next.delete("saved");
      } else {
        next.set("saved", "1");
      }
      return next;
    });
  }

  const handleOpenProperty = useCallback(
    (property) => {
      navigate({
        pathname: `/results/${property.id}`,
        search: location.search,
      });
    },
    [navigate, location.search]
  );

  function handleBackToResults() {
    navigate({ pathname: "/results", search: location.search });
  }

  const handleToggleFavorite = useCallback(
    (id) => {
      const alreadySaved = favorites.some((favId) => String(favId) === String(id));
      dispatch(toggleFavorite(id));
      showToast(
        alreadySaved
          ? "Removed from Saved Properties"
          : "Saved to your wishlist!",
        alreadySaved ? "warning" : "success"
      );
    },
    [dispatch, favorites, showToast]
  );

  const budgetValidation = validateBudget(
    filters.minBudget,
    filters.maxBudget,
    MAX_SEARCH_BUDGET
  );
  const budgetError = Object.values(budgetValidation)[0] || "";

  const visibleProperties = filterAndSortProperties(
    properties,
    filters,
    effectiveSearch,
    sortBy,
    showFavorites,
    favorites,
    budgetError
  );

  // Infinite scroll sentinel using IntersectionObserver
  const renderedProperties = visibleProperties.slice(0, visibleCount);
  const hasMoreProperties = renderedProperties.length < visibleProperties.length;

  useEffect(() => {
    if (!hasMoreProperties || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const sentinel = loadMoreRef.current;
    if (!sentinel) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => prev + 6);
        }
      },
      { rootMargin: "160px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreProperties, visibleProperties.length]);

  // Build removable filter chips for active filters
  const activeChips = [];

  if (filters.search && filters.search.trim()) {
    activeChips.push({
      label: `"${filters.search.trim()}"`,
      remove: () => updateFilter("search", ""),
    });
  }
  if (filters.listingType) {
    activeChips.push({
      label: filters.listingType === "sale" ? "For Sale" : "For Rent",
      remove: () => updateFilter("listingType", ""),
    });
  }
  if (filters.location) {
    activeChips.push({
      label: `📍 ${filters.location}`,
      remove: () => updateFilter("location", ""),
    });
  }
  if (filters.type) {
    activeChips.push({
      label: filters.type,
      remove: () => updateFilter("type", ""),
    });
  }
  if (filters.bhk) {
    activeChips.push({
      label: filters.bhk,
      remove: () => updateFilter("bhk", ""),
    });
  }
  if (filters.furnishing) {
    activeChips.push({
      label: filters.furnishing,
      remove: () => updateFilter("furnishing", ""),
    });
  }
  for (const amenity of filters.amenities || []) {
    activeChips.push({
      label: amenity,
      remove: () => toggleAmenity(amenity),
    });
  }
  if (!budgetError && (filters.minBudget || filters.maxBudget)) {
    const maxText = filters.maxBudget
      ? formatPrice(filters.maxBudget)
      : "No limit";
    activeChips.push({
      label: `${formatPrice(filters.minBudget || 0)} – ${maxText}`,
      remove: clearBudget,
    });
  }

  // If URL includes a property ID (/results/:propertyId), show Property Details page
  if (propertyId) {
    if (isLoading) {
      return (
        <div className="nw-grid" role="status" aria-label="Loading property details">
          <PropertySkeleton />
        </div>
      );
    }

    const selectedProperty = properties.find(
      (property) => String(property.id) === String(propertyId)
    );

    if (!selectedProperty) {
      return <MissingPropertyView onBack={handleBackToResults} />;
    }

    const isFav = favorites.some(
      (favId) => String(favId) === String(selectedProperty.id)
    );

    return (
      <PropertyDetailsView
        key={selectedProperty.id}
        property={selectedProperty}
        favorite={isFav}
        onFavorite={handleToggleFavorite}
        onBack={handleBackToResults}
      />
    );
  }

  // Choose what to show in the main results area
  function renderResultsBody() {
    if (isLoading) {
      return (
        <div className="nw-grid" role="status" aria-label="Loading properties">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <PropertySkeleton key={item} />
          ))}
        </div>
      );
    }

    if (status === "failed") {
      return (
        <div className="nw-empty nw-error-state" role="alert">
          <div className="nw-empty-icon">⚠️</div>
          <h3>Something went wrong</h3>
          <p>{error}</p>
          <button type="button" onClick={() => dispatch(fetchProperties())}>
            Try Again
          </button>
        </div>
      );
    }

    if (visibleProperties.length === 0) {
      if (showFavorites && savedProperties.length === 0) {
        return (
          <div className="nw-empty">
            <div className="nw-empty-icon">♡</div>
            <h3>No saved properties yet</h3>
            <p>
              Tap the heart icon on any home card on the Home Page or Browse Homes to save properties to your wishlist.
            </p>
            <button
              type="button"
              onClick={() => navigate("/results")}
            >
              Browse Homes →
            </button>
          </div>
        );
      }

      if (showFavorites) {
        return (
          <div className="nw-empty">
            <div className="nw-empty-icon">🔎</div>
            <h3>No saved properties match your search</h3>
            <p>Clear your search keyword to view all saved homes.</p>
            <button
              type="button"
              onClick={() => updateFilter("search", "")}
            >
              Show All Saved
            </button>
          </div>
        );
      }

      return (
        <div className="nw-empty">
          <div className="nw-empty-icon">🔎</div>
          <h3>No properties match your search</h3>
          <p>Try removing a filter or widening your budget.</p>
          <button type="button" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      );
    }

    return (
      <>
        <div className="nw-grid">
          {renderedProperties.map((property, index) => {
            const isFav = favorites.some(
              (favId) => String(favId) === String(property.id)
            );
            return (
              <PropertyCard
                key={property.id}
                property={property}
                index={index}
                favorite={isFav}
                onFavorite={handleToggleFavorite}
                onOpen={handleOpenProperty}
              />
            );
          })}
        </div>

        {hasMoreProperties && (
          <div
            ref={loadMoreRef}
            style={{ textAlign: "center", padding: "24px 0 8px" }}
          >
            <button
              type="button"
              className="nw-pill"
              onClick={() => setVisibleCount((prev) => prev + 6)}
            >
              Load more homes ({visibleProperties.length - renderedProperties.length} remaining)
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {/* HERO */}
      <header className="nw-hero">
        <div className="nw-hero-content">
          <p className="nw-eyebrow">CURATED HOME DISCOVERY</p>

          <h1>
            Browse <span>Verified Homes</span>
          </h1>

          <p className="nw-hero-text">
            {buyer.name
              ? `Welcome ${buyer.name}. Search across platform listings and newly published owner properties.`
              : "Search, filter, and compare rental and sale homes published directly by NestWise owners."}
          </p>

          <div className="nw-search">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              value={filters.search}
              placeholder="Search by title, city, locality, or type..."
              onChange={(event) => updateFilter("search", event.target.value)}
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter("search", "")}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="nw-stats">
            <div>
              <strong>{isLoading ? "—" : properties.length}</strong>
              <small>Published Listings</small>
            </div>
            <div>
              <strong>{isLoading ? "—" : cities.length}</strong>
              <small>Cities</small>
            </div>
            <div>
              <strong>
                {isLoading || !averagePrice ? "—" : formatPrice(averagePrice)}
              </strong>
              <small>Avg. Monthly Rent</small>
            </div>
          </div>
        </div>
      </header>

      <div className="nw-layout">
        {/* FILTER PANEL */}
        <aside className={showFilters ? "nw-filters open" : "nw-filters"}>
          <div className="nw-filters-head">
            <h2>Filters</h2>
            <button type="button" onClick={resetFilters}>
              Reset all
            </button>
          </div>

          <div className="nw-group">
            <label>Searching as</label>
            <p className="nw-profile-name">{buyer.name || "Guest Buyer"}</p>
            <Link to="/buyer" className="nw-profile-link">
              Edit my preferences →
            </Link>
          </div>

          <div className="nw-group">
            <label>Listing Type</label>
            <div className="nw-pills">
              {LISTING_FILTERS.map((item) => {
                const isSelected = (filters.listingType || "") === item.value;
                return (
                  <button
                    type="button"
                    key={item.label}
                    className={isSelected ? "nw-pill active" : "nw-pill"}
                    onClick={() => updateFilter("listingType", item.value)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="nw-group">
            <label>Location</label>
            <PillGroup
              options={cities}
              value={filters.location}
              onChange={(value) => updateFilter("location", value)}
            />
          </div>

          <div className="nw-group">
            <label>Property Type</label>
            <PillGroup
              options={PROPERTY_TYPES}
              value={filters.type}
              onChange={(value) => updateFilter("type", value)}
            />
          </div>

          <div className="nw-group">
            <label>Budget (₹)</label>

            <div className="nw-budget">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={filters.minBudget}
                className={budgetError ? "invalid" : ""}
                onChange={(event) => updateFilter("minBudget", event.target.value)}
              />
              <span>to</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={filters.maxBudget}
                className={budgetError ? "invalid" : ""}
                onChange={(event) => updateFilter("maxBudget", event.target.value)}
              />
            </div>

            {budgetError && <p className="nw-error">⚠ {budgetError}</p>}

            <div className="nw-pills nw-presets">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.label}
                  className="nw-pill"
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="nw-group">
            <label>Bedrooms</label>
            <PillGroup
              options={BHK_OPTIONS}
              value={filters.bhk}
              onChange={(value) => updateFilter("bhk", value)}
            />
          </div>

          <div className="nw-group">
            <label>Furnishing</label>
            <PillGroup
              options={FURNISHING_OPTIONS}
              value={filters.furnishing}
              onChange={(value) => updateFilter("furnishing", value)}
            />
          </div>

          <div className="nw-group">
            <label>Amenities</label>
            <div className="nw-pills">
              {AMENITY_OPTIONS.map((amenity) => {
                const isSelected = (filters.amenities || []).includes(amenity);
                return (
                  <button
                    type="button"
                    key={amenity}
                    className={isSelected ? "nw-pill active" : "nw-pill"}
                    onClick={() => toggleAmenity(amenity)}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RESULTS */}
        <main className="nw-results">
          <div className="nw-toolbar">
            <div>
              <h2>{showFavorites ? "Saved Properties" : "Available Properties"}</h2>
              <p>
                {isLoading
                  ? "Loading properties..."
                  : showFavorites
                  ? `${savedProperties.length} ${
                      savedProperties.length === 1 ? "saved home" : "saved homes"
                    } in your wishlist`
                  : `${visibleProperties.length} of ${properties.length} published listings`}
              </p>
            </div>

            <div className="nw-toolbar-actions">
              <button
                type="button"
                className="nw-filter-toggle"
                onClick={() => setShowFilters(!showFilters)}
              >
                ⚙ Filters
              </button>

              <button
                type="button"
                className={
                  showFavorites ? "nw-fav-toggle active" : "nw-fav-toggle"
                }
                onClick={toggleSavedView}
              >
                ♥ Saved ({savedProperties.length})
              </button>

              <select
                value={sortBy}
                onChange={(event) => changeSort(event.target.value)}
                aria-label="Sort properties"
              >
                <option value="recommended">Sort: Newest &amp; Top Rated</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {showFavorites && savedSummary.count > 0 && (
            <div className="nw-saved-summary">
              <div>
                <small>Saved homes</small>
                <strong>{savedSummary.count}</strong>
              </div>

              <div>
                <small>Combined value</small>
                <strong>{formatPrice(savedSummary.total)}</strong>
              </div>

              <div>
                <small>Average price</small>
                <strong>{formatPrice(savedSummary.average)}</strong>
              </div>

              <button type="button" onClick={() => dispatch(clearFavorites())}>
                Clear saved
              </button>
            </div>
          )}

          {!showFavorites && activeChips.length > 0 && (
            <div className="nw-chips">
              {activeChips.map((chip) => (
                <button type="button" key={chip.label} onClick={chip.remove}>
                  {chip.label} <span>✕</span>
                </button>
              ))}
              <button type="button" className="nw-clear" onClick={resetFilters}>
                Clear all
              </button>
            </div>
          )}

          {renderResultsBody()}
        </main>
      </div>
    </>
  );
}

export default Results;
