import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import {
  PROPERTY_PLACEHOLDER_IMAGE,
  formatPropertyLocation,
  formatShortDate,
  getPropertyImages,
  getStatusSlug,
} from "./sellerHelpers";
import "./PropertyView.css";

function PropertyView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { properties, deleteProperty } = useSeller();

  const property = properties.find((p) => String(p.id) === String(id));
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  if (!property) {
    return (
      <section className="property-view">
        <div className="pv-not-found">
          <div className="pv-not-found-icon" aria-hidden="true">🏚️</div>
          <h2>Property Not Found</h2>
          <p>This property does not exist or may have been deleted.</p>
          <button type="button" onClick={() => navigate("/seller/properties")}>
            ← Back to My Properties
          </button>
        </div>
      </section>
    );
  }

  const gallery = getPropertyImages(property);
  const safeIndex =
    selectedImageIndex < gallery.length ? selectedImageIndex : 0;
  const activeImage = gallery[safeIndex] || PROPERTY_PLACEHOLDER_IMAGE;
  const statusLabel = property.status || "Draft";
  const statusSlug = getStatusSlug(statusLabel);

  const specs = [
    property.type && { icon: "🏢", label: "Property Type", value: property.type },
    property.bedrooms && { icon: "🛏️", label: "Bedrooms", value: property.bedrooms },
    property.bathrooms && { icon: "🚿", label: "Bathrooms", value: property.bathrooms },
    property.area && { icon: "📐", label: "Area", value: `${property.area} sq.ft` },
    property.furnishing && { icon: "🛋️", label: "Furnishing", value: property.furnishing },
    property.floor && { icon: "🪜", label: "Floor", value: property.floor },
    property.listingType !== "sale" &&
      property.securityDeposit && {
        icon: "💰",
        label: "Security Deposit",
        value: `₹${Number(property.securityDeposit).toLocaleString("en-IN")}`,
      },
  ].filter(Boolean);

  const amenities = Array.isArray(property.amenities) ? property.amenities : [];

  function handleConfirmDelete() {
    deleteProperty(property.id);
    setShowDeleteModal(false);
    navigate("/seller/properties", { replace: true });
  }

  return (
    <section className="property-view">
      <div className="pv-top-bar">
        <button
          type="button"
          className="pv-back-btn"
          onClick={() => navigate("/seller/properties")}
        >
          ← Back to My Properties
        </button>

        <div className="pv-top-actions">
          <button
            type="button"
            className="pv-btn-edit"
            onClick={() => navigate(`/seller/properties/${property.id}/edit`)}
          >
            Edit Property
          </button>
          <button
            type="button"
            className="pv-btn-delete"
            onClick={() => setShowDeleteModal(true)}
          >
            Delete
          </button>
        </div>
      </div>

      {/* Hero Image & Gallery */}
      <div className="pv-gallery-wrap">
        <div className="pv-hero">
          <img
            src={activeImage}
            alt={property.title || "Property"}
            onError={(e) => {
              e.target.src = PROPERTY_PLACEHOLDER_IMAGE;
            }}
          />

          <div className="pv-hero-overlay">
            <span className={`pv-status-badge ${statusSlug}`}>
              {statusLabel}
            </span>
          </div>
        </div>

        {gallery.length > 1 && (
          <div className="pv-thumbs" role="list" aria-label="Property gallery">
            {gallery.map((src, idx) => (
              <button
                type="button"
                key={`${src.slice(0, 24)}-${idx}`}
                className={`pv-thumb-btn${
                  idx === safeIndex ? " is-active" : ""
                }`}
                onClick={() => setSelectedImageIndex(idx)}
                aria-label={`View image ${idx + 1}`}
              >
                <img
                  src={src}
                  alt={`${property.title} view ${idx + 1}`}
                  onError={(e) => {
                    e.target.src = PROPERTY_PLACEHOLDER_IMAGE;
                  }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content Card */}
      <div className="pv-content">
        <div className="pv-top">
          <div>
            <div className="pv-badges-row">
              <span
                className={`pv-listing-type-badge ${
                  property.listingType === "sale"
                    ? "pv-badge-sale"
                    : "pv-badge-rent"
                }`}
              >
                {property.listingType === "sale" ? "For Sale" : "For Rent"}
              </span>
              {property.type && (
                <span className="pv-type-badge">{property.type}</span>
              )}
              <span className="pv-updated-tag">
                Updated {formatShortDate(property.updatedAt || property.createdAt)}
              </span>
            </div>
            <h1 className="pv-title">{property.title || "Untitled Property"}</h1>
            <p className="pv-location">📍 {formatPropertyLocation(property)}</p>
          </div>

          <div className="pv-rent">
            {property.listingType === "sale" ? (
              <>
                {Number(property.salePrice) > 0
                  ? `₹${Number(property.salePrice).toLocaleString("en-IN")}`
                  : "Price on request"}
                <span> Sale Price</span>
              </>
            ) : (
              <>
                {Number(property.rent) > 0
                  ? `₹${Number(property.rent).toLocaleString("en-IN")}`
                  : "Rent on request"}
                <span> / month</span>
              </>
            )}
          </div>
        </div>

        {/* Specifications */}
        <div className="pv-section">
          <h3>Specifications</h3>
          {specs.length === 0 ? (
            <p className="pv-empty-note">No specifications added yet.</p>
          ) : (
            <div className="pv-details-grid">
              {specs.map((item) => (
                <div className="pv-detail-card" key={item.label}>
                  <div className="pv-detail-icon" aria-hidden="true">
                    {item.icon}
                  </div>
                  <div className="pv-detail-value">{item.value}</div>
                  <div className="pv-detail-label">{item.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Amenities */}
        <div className="pv-section">
          <h3>Amenities</h3>
          {amenities.length === 0 ? (
            <p className="pv-empty-note">No amenities selected for this listing.</p>
          ) : (
            <div className="pv-amenities-list">
              {amenities.map((amenity) => (
                <span className="pv-amenity-chip" key={amenity}>
                  ✓ {amenity}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Address & Landmark */}
        {(property.address || property.landmark) && (
          <div className="pv-section">
            <h3>Address &amp; Landmark</h3>
            {property.address && (
              <p className="pv-info-row">
                <span aria-hidden="true">🏡</span>
                <span>{property.address}</span>
              </p>
            )}
            {property.landmark && (
              <p className="pv-info-row">
                <span aria-hidden="true">📌</span>
                <span>Near {property.landmark}</span>
              </p>
            )}
          </div>
        )}

        {/* Description */}
        <div className="pv-section">
          <h3>Description</h3>
          <p className="pv-description">
            {property.description?.trim()
              ? property.description
              : "No description provided for this property."}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="pv-actions">
          <button
            type="button"
            className="pv-btn-edit"
            onClick={() => navigate(`/seller/properties/${property.id}/edit`)}
          >
            Edit Property
          </button>

          <button
            type="button"
            className="pv-btn-delete"
            onClick={() => setShowDeleteModal(true)}
          >
            Delete Property
          </button>

          <button
            type="button"
            className="pv-btn-back"
            onClick={() => navigate("/seller/properties")}
          >
            ← Back to My Properties
          </button>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        title="Delete Property?"
        itemName={property.title}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}

export default PropertyView;
