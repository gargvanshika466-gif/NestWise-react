import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchProperties,
  selectFavoriteIds,
  selectProperties,
  selectSavedProperties,
  toggleFavorite,
} from "../../store/buyerStore";
import {
  FALLBACK_PROPERTY_IMAGE,
  PROPERTY_TYPES,
  formatListingPrice,
} from "../../store/sharedProperties";
import { preferencesToParams } from "../../context/BuyerContext";
import { useSeller } from "../../Content/SellerContext";
import "./home.css";

const BUDGET_OPTIONS = [
  { label: "Any Budget", value: "" },
  { label: "Up to ₹15,000", value: "15000" },
  { label: "Up to ₹30,000", value: "30000" },
  { label: "Up to ₹60,000", value: "60000" },
  { label: "Up to ₹1.5 Cr", value: "15000000" },
  { label: "Up to ₹3 Cr", value: "30000000" },
];

const PROPERTY_TYPE_META = [
  {
    type: "Apartment",
    icon: "🏢",
    subtitle: "Luxury & affordable apartments across prime sectors",
  },
  {
    type: "Villa",
    icon: "🏡",
    subtitle: "Private villas with lawns & gated amenities",
  },
  {
    type: "House",
    icon: "🏘️",
    subtitle: "Independent kothis & spacious family homes",
  },
  {
    type: "Builder Floor",
    icon: "🏗️",
    subtitle: "Low-rise modern floors with stilt parking & lifts",
  },
  {
    type: "Residential Plot",
    icon: "🌳",
    subtitle: "Freehold approved plots ready to build your dream home",
  },
  {
    type: "Studio",
    icon: "🛋️",
    subtitle: "Compact furnished suites near work & transit",
  },
];

// Card component used in Featured Properties and Recently Added sections
function PropertyHomeCard({
  property,
  tagLabel,
  favorite,
  onToggleFavorite,
  onOpen,
}) {
  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(property.id);
    }
  }

  function handleSaveClick(event) {
    event.stopPropagation();
    onToggleFavorite(property.id);
  }

  let listingLabel = "For Rent";
  let listingClass = "home-badge-listing is-rent";
  if (property.listingType === "sale") {
    listingLabel = "For Sale";
    listingClass = "home-badge-listing is-sale";
  }

  const isPlot = property.type === "Residential Plot";

  return (
    <article
      className="home-prop-card"
      onClick={() => onOpen(property.id)}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="home-prop-img-wrap">
        <img
          src={property.image || FALLBACK_PROPERTY_IMAGE}
          alt={property.title}
          loading="lazy"
          onError={(event) => {
            event.target.src = FALLBACK_PROPERTY_IMAGE;
          }}
        />
        <span className={listingClass}>{listingLabel}</span>
        {tagLabel && <span className="home-badge-tag">{tagLabel}</span>}

        <button
          type="button"
          className={favorite ? "home-fav-btn active" : "home-fav-btn"}
          onClick={handleSaveClick}
          aria-label={favorite ? "Remove from saved properties" : "Save property"}
          aria-pressed={favorite}
        >
          {favorite ? "♥" : "♡"}
        </button>
      </div>

      <div className="home-prop-body">
        <div className="home-prop-price-row">
          <strong className="home-prop-price">
            {formatListingPrice(property)}
          </strong>
          <span className="home-prop-type-chip">{property.type}</span>
        </div>

        <h3 className="home-prop-title">{property.title}</h3>

        <p className="home-prop-location">
          📍 {property.fullLocation || property.location}
        </p>

        {isPlot ? (
          <div className="home-prop-specs">
            <span>Freehold Plot</span>
            {property.area ? <span>{property.area} sq.ft</span> : null}
            <span>Verified Title</span>
          </div>
        ) : (
          <div className="home-prop-specs">
            <span>{property.bhk || `${property.bedrooms} BHK`}</span>
            <span>{property.bathrooms} Bath</span>
            {property.area ? (
              <span>{property.area} sq.ft</span>
            ) : (
              <span>{property.furnishing}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

// Get unique city names from the published property list
function getTopCities(properties) {
  const cities = [];
  for (const property of properties) {
    if (property.location && !cities.includes(property.location)) {
      cities.push(property.location);
    }
  }
  return cities.slice(0, 8);
}

// Count how many published properties exist for each property type
function getPropertyTypeCounts(properties) {
  const counts = {};
  for (const type of PROPERTY_TYPES) {
    counts[type] = 0;
  }
  for (const property of properties) {
    if (counts[property.type] !== undefined) {
      counts[property.type] += 1;
    }
  }
  return counts;
}

function Home() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { sellerLoggedIn, justLoggedOut, clearJustLoggedOut } = useSeller();

  // Read shared published properties and saved wishlist IDs from Redux store
  const properties = useSelector(selectProperties);
  const status = useSelector((state) => state.properties.status);
  const favoriteIds = useSelector(selectFavoriteIds);
  const savedProperties = useSelector(selectSavedProperties);

  // Local state for the search bar and mobile menu
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState(""); // "" | "rent" | "sale"
  const [selectedType, setSelectedType] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Reset logout transition flag once the user lands on the Home Page
  useEffect(() => {
    if (justLoggedOut) {
      clearJustLoggedOut();
    }
  }, [justLoggedOut, clearJustLoggedOut]);

  // Fetch properties on initial load if not already loaded
  useEffect(() => {
    document.title = "NestWise — Refined Homes to Rent & Buy";
    if (status === "idle") {
      dispatch(fetchProperties());
    }
  }, [status, dispatch]);

  const topCities = getTopCities(properties);
  const typeCounts = getPropertyTypeCounts(properties);

  // Pick up to 6 featured properties
  const onlyFeatured = properties.filter((property) => property.featured);
  let featuredProperties = properties.slice(0, 6);
  if (onlyFeatured.length >= 3) {
    featuredProperties = onlyFeatured.slice(0, 6);
  }

  // Sort properties by newest date so seller-published homes show up first
  const recentlyAddedProperties = [...properties]
    .sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || a.id || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || b.id || 0).getTime();
      return timeB - timeA;
    })
    .slice(0, 6);

  function handleSearch(event) {
    event.preventDefault();

    const params = preferencesToParams({
      search: search.trim(),
      listingType: activeTab,
      location: "",
      type: selectedType,
      bhk: "",
      furnishing: "",
      amenities: [],
      minBudget: "",
      maxBudget,
    });

    const queryString = params.toString();
    if (queryString) {
      navigate(`/results?${queryString}`);
    } else {
      navigate("/results");
    }
  }

  function handleOpenProperty(propertyId) {
    navigate(`/results/${propertyId}`);
  }

  function handleToggleFavorite(propertyId) {
    dispatch(toggleFavorite(propertyId));
  }

  function isPropertySaved(propertyId) {
    return favoriteIds.some((favId) => String(favId) === String(propertyId));
  }

  return (
    <div className="home-page">
      {/* ── NAVBAR ── */}
      <nav className="navbar" id="home" aria-label="Main navigation">
        <Link to="/" className="logo">
          <span className="logo-icon" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5z" />
              <path d="M9 21V12h6v9" />
            </svg>
          </span>
          <span>NestWise</span>
        </Link>

        <div className="nav-links">
          <Link to="/results">Browse Homes</Link>
          <a href="#property-types">Property Types</a>
          <a href="#why-nestwise">Why NestWise</a>
          <Link to="/buyer">Preferences</Link>
          <Link to="/results?saved=1">♥ Saved ({savedProperties.length})</Link>
        </div>

        <div className="nav-buttons">
          {sellerLoggedIn ? (
            <Link to="/seller/dashboard" className="list-nav-btn">
              Seller Dashboard
            </Link>
          ) : (
            <Link to="/list-property" className="list-nav-btn">
              List Property
            </Link>
          )}
          <Link to="/login" className="login-btn">
            Log in
          </Link>
          <Link to="/signup" className="signup-btn">
            Register
          </Link>
        </div>

        <button
          type="button"
          className="home-mobile-menu-btn"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          aria-expanded={mobileNavOpen}
          aria-label="Toggle menu"
        >
          {mobileNavOpen ? "✕" : "☰"}
        </button>
      </nav>

      {mobileNavOpen && (
        <div className="home-mobile-drawer">
          <Link to="/results" onClick={() => setMobileNavOpen(false)}>
            Browse Homes
          </Link>
          <Link to="/results?saved=1" onClick={() => setMobileNavOpen(false)}>
            ♥ Saved Properties ({savedProperties.length})
          </Link>
          <Link to="/buyer" onClick={() => setMobileNavOpen(false)}>
            Buyer Preferences
          </Link>
          <Link
            to={sellerLoggedIn ? "/seller/dashboard" : "/list-property"}
            onClick={() => setMobileNavOpen(false)}
          >
            {sellerLoggedIn ? "Seller Dashboard" : "List Property"}
          </Link>
          <Link to="/login" onClick={() => setMobileNavOpen(false)}>
            Log in
          </Link>
          <Link to="/signup" onClick={() => setMobileNavOpen(false)}>
            Register
          </Link>
        </div>
      )}

      {/* ── HERO ── */}
      <header className="hero">
        <div className="hero-media" aria-hidden="true" />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="hero-inner">
          <div className="hero-badge">
            <span className="hero-badge-dot" aria-hidden="true" />
            Curated Homes &amp; Direct Owner Listings Across India
          </div>

          <h1 className="hero-title">
            Find a home that{" "}
            <span className="hero-highlight">feels grounded</span>
          </h1>

          <p className="hero-subtitle">
            Explore verified apartments, villas, independent houses, and studios
            to rent or buy — transparent pricing, authentic photography, and
            direct owner connections.
          </p>

          {/* Search Panel */}
          <div className="hero-search-panel">
            <div className="hero-search-tabs" role="tablist" aria-label="Listing type">
              {[
                { label: "All Homes", value: "" },
                { label: "For Rent", value: "rent" },
                { label: "For Sale", value: "sale" },
              ].map((tab) => (
                <button
                  type="button"
                  key={tab.label}
                  role="tab"
                  aria-selected={activeTab === tab.value}
                  className={
                    activeTab === tab.value
                      ? "hero-tab-btn active"
                      : "hero-tab-btn"
                  }
                  onClick={() => setActiveTab(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form className="search-box" onSubmit={handleSearch}>
              <div className="search-field search-field-grow">
                <label htmlFor="home-search-location">Location or Keyword</label>
                <input
                  id="home-search-location"
                  type="text"
                  placeholder="City, locality, or property name..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div className="search-divider" aria-hidden="true" />

              <div className="search-field">
                <label htmlFor="home-search-type">Property Type</label>
                <select
                  id="home-search-type"
                  value={selectedType}
                  onChange={(event) => setSelectedType(event.target.value)}
                >
                  <option value="">All Types</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="search-divider" aria-hidden="true" />

              <div className="search-field">
                <label htmlFor="home-search-budget">Max Budget</label>
                <select
                  id="home-search-budget"
                  value={maxBudget}
                  onChange={(event) => setMaxBudget(event.target.value)}
                >
                  {BUDGET_OPTIONS.map((option) => (
                    <option key={option.label} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="search-submit-btn">
                Search Homes
              </button>
            </form>
          </div>

          <div className="top-cities-row">
            <span className="top-cities-label">Popular Cities:</span>
            {topCities.map((city) => (
              <Link
                key={city}
                to={`/results?city=${encodeURIComponent(city)}`}
                className="top-city-link"
              >
                {city}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* ── FEATURED PROPERTIES ── */}
      <section className="home-section home-section-sand" id="properties">
        <div className="home-container">
          <div className="home-section-header">
            <div>
              <p className="section-label">CURATED COLLECTION</p>
              <h2>Featured Properties</h2>
              <p className="section-text">
                Handpicked homes from verified owners and our live marketplace catalog.
              </p>
            </div>
            <Link to="/results" className="view-all-btn">
              Browse all homes →
            </Link>
          </div>

          <div className="home-prop-grid">
            {featuredProperties.map((property) => {
              const tagLabel =
                property.featured ? "Featured" : "Verified";
              return (
                <PropertyHomeCard
                  key={property.id}
                  property={property}
                  tagLabel={tagLabel}
                  favorite={isPropertySaved(property.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onOpen={handleOpenProperty}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ── EXPLORE BY PROPERTY TYPE ── */}
      <section className="home-section" id="property-types">
        <div className="home-container">
          <div className="home-section-header">
            <div>
              <p className="section-label">EXPLORE BY CATEGORY</p>
              <h2>Explore by Property Type</h2>
              <p className="section-text">
                Jump straight into the style of home that fits your lifestyle.
              </p>
            </div>
          </div>

          <div className="type-explore-grid">
            {PROPERTY_TYPE_META.map((item) => {
              const count = typeCounts[item.type] || 0;
              const unit = count === 1 ? "listing" : "listings";
              return (
                <Link
                  key={item.type}
                  to={`/results?type=${encodeURIComponent(item.type)}`}
                  className="type-explore-card"
                >
                  <div className="type-explore-icon" aria-hidden="true">
                    {item.icon}
                  </div>
                  <h3>{item.type}</h3>
                  <p>{item.subtitle}</p>
                  <span className="type-explore-count">
                    {count} {unit} →
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── RECENTLY ADDED PROPERTIES ── */}
      <section className="home-section home-section-sand" id="recent-properties">
        <div className="home-container">
          <div className="home-section-header">
            <div>
              <p className="section-label">FRESH ON THE MARKET</p>
              <h2>Recently Added Properties</h2>
              <p className="section-text">
                Newly published seller listings appear here automatically alongside platform homes.
              </p>
            </div>
            <Link to="/results" className="view-all-btn">
              View latest →
            </Link>
          </div>

          <div className="home-prop-grid">
            {recentlyAddedProperties.map((property) => {
              const tagLabel = property.featured ? "Popular" : "New Listing";
              return (
                <PropertyHomeCard
                  key={property.id}
                  property={property}
                  tagLabel={tagLabel}
                  favorite={isPropertySaved(property.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onOpen={handleOpenProperty}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ── WHY CHOOSE NESTWISE ── */}
      <section className="home-section" id="why-nestwise">
        <div className="home-container">
          <div className="home-section-header">
            <div>
              <p className="section-label">THE NESTWISE DIFFERENCE</p>
              <h2>Why Choose NestWise</h2>
              <p className="section-text">
                Designed to bring warmth, clarity, and trust to renting and buying.
              </p>
            </div>
          </div>

          <div className="why-grid">
            <div className="why-card">
              <div className="why-step">01</div>
              <h3>Direct Owner Listings</h3>
              <p>
                Connect straight with verified property owners through our shared
                marketplace — no hidden brokerage layers.
              </p>
            </div>

            <div className="why-card">
              <div className="why-step">02</div>
              <h3>Transparent Specifications</h3>
              <p>
                Every listing clearly presents pricing, deposits, furnishing,
                floor area, and amenities before you schedule a visit.
              </p>
            </div>

            <div className="why-card">
              <div className="why-step">03</div>
              <h3>Seamless Buyer &amp; Seller Flow</h3>
              <p>
                Published seller homes sync instantaneously to buyer discovery,
                saved wishlists, and visit request enquiries.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CALL TO ACTION ── */}
      <section className="owner-cta-section">
        <div className="home-container">
          <div className="owner-cta-card">
            <div className="owner-cta-content">
              <span className="owner-cta-badge">FOR PROPERTY OWNERS &amp; SELLERS</span>
              <h2 className="owner-cta-title">
                Have a home to rent or sell on NestWise?
              </h2>
              <p className="owner-cta-desc">
                Publish your listing through the Seller Panel, manage photos and
                status in real time, and receive buyer enquiries directly.
              </p>
            </div>

            <div className="owner-cta-actions">
              <Link
                to={sellerLoggedIn ? "/seller/publish" : "/login"}
                state={sellerLoggedIn ? undefined : { role: "seller" }}
                className="owner-cta-btn"
              >
                {sellerLoggedIn ? "Publish a Property →" : "Seller Login →"}
              </Link>
              <Link to="/results" className="owner-cta-btn-secondary">
                Explore Homes
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="home-container">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="footer-logo">
                <span className="logo-icon" aria-hidden="true">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5z" />
                    <path d="M9 21V12h6v9" />
                  </svg>
                </span>
                <span>NestWise</span>
              </div>
              <p className="footer-desc">
                A thoughtful, direct-to-owner platform to rent and buy homes
                across India with honest pricing and verified details.
              </p>
            </div>

            <div className="footer-links-group">
              <div>
                <h4>Explore</h4>
                <Link to="/results">Browse Homes</Link>
                <Link to="/results?listing=rent">For Rent</Link>
                <Link to="/results?listing=sale">For Sale</Link>
                <Link to="/buyer">Buyer Preferences</Link>
              </div>

              <div>
                <h4>Sellers</h4>
                <Link to="/login" state={{ role: "seller" }}>
                  Seller Login
                </Link>
                <Link to="/signup">Create Account</Link>
                <Link to="/list-property">Quick List Property</Link>
                <Link to="/seller/dashboard">Seller Dashboard</Link>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copy">© 2026 NestWise. Crafted for modern home discovery.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
