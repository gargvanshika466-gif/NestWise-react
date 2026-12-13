import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import {
  PROPERTY_PLACEHOLDER_IMAGE,
  PROPERTY_STATUSES,
  formatPropertyLocation,
  formatPropertyPrice,
  getPropertyImages,
  getStatusSlug,
} from "./sellerHelpers";
import "./Status.css";

const FILTER_OPTIONS = ["All", ...PROPERTY_STATUSES];

function Status() {
  const navigate = useNavigate();
  const { properties, updateProperty } = useSeller();
  const [filter, setFilter] = useState("All");

  const counts = {
    All: properties.length,
    Published: properties.filter((p) => (p.status || "Draft") === "Published").length,
    Pending: properties.filter((p) => (p.status || "Draft") === "Pending").length,
    Draft: properties.filter((p) => (p.status || "Draft") === "Draft").length,
  };

  const filteredProperties =
    filter === "All"
      ? properties
      : properties.filter((property) => (property.status || "Draft") === filter);

  return (
    <section className="property-status-page">
      <div className="status-header">
        <div>
          <h1>Property Status</h1>
          <p>Track and update the publishing status of your listed properties.</p>
        </div>

        <button
          type="button"
          className="status-publish-cta"
          onClick={() => navigate("/seller/publish")}
        >
          + Publish Property
        </button>
      </div>

      {/* Status Summary */}
      <div className="status-summary">
        <button
          type="button"
          className={`status-summary-card${filter === "All" ? " is-selected" : ""}`}
          onClick={() => setFilter("All")}
        >
          <h3>All Properties</h3>
          <p>{counts.All}</p>
        </button>

        <button
          type="button"
          className={`status-summary-card status-s-published${
            filter === "Published" ? " is-selected" : ""
          }`}
          onClick={() => setFilter("Published")}
        >
          <h3>Published</h3>
          <p>{counts.Published}</p>
        </button>

        <button
          type="button"
          className={`status-summary-card status-s-pending${
            filter === "Pending" ? " is-selected" : ""
          }`}
          onClick={() => setFilter("Pending")}
        >
          <h3>Pending</h3>
          <p>{counts.Pending}</p>
        </button>

        <button
          type="button"
          className={`status-summary-card status-s-draft${
            filter === "Draft" ? " is-selected" : ""
          }`}
          onClick={() => setFilter("Draft")}
        >
          <h3>Draft</h3>
          <p>{counts.Draft}</p>
        </button>
      </div>

      {/* Filters */}
      <div className="status-filters" role="group" aria-label="Filter by status">
        {FILTER_OPTIONS.map((statusOption) => (
          <button
            type="button"
            key={statusOption}
            className={
              filter === statusOption ? "filter-button active" : "filter-button"
            }
            onClick={() => setFilter(statusOption)}
          >
            {statusOption} ({counts[statusOption]})
          </button>
        ))}
      </div>

      {/* Property List */}
      <div className="status-property-list">
        {filteredProperties.length === 0 ? (
          <div className="no-status-properties">
            <h2>No Properties Found</h2>
            <p>
              {properties.length === 0
                ? "You have not added any properties yet."
                : `There are currently no properties marked as ${filter}.`}
            </p>
          </div>
        ) : (
          filteredProperties.map((property) => {
            const thumb =
              getPropertyImages(property)[0] || PROPERTY_PLACEHOLDER_IMAGE;
            const currentStatus = property.status || "Draft";
            const statusSlug = getStatusSlug(currentStatus);

            return (
              <div className="status-property-card" key={property.id}>
                <div
                  className="status-card-img"
                  onClick={() => navigate(`/seller/properties/${property.id}`)}
                >
                  <img
                    src={thumb}
                    alt={property.title || "Property"}
                    onError={(e) => {
                      e.target.src = PROPERTY_PLACEHOLDER_IMAGE;
                    }}
                  />
                </div>

                <div className="status-card-info">
                  <button
                    type="button"
                    className="status-card-title"
                    onClick={() => navigate(`/seller/properties/${property.id}`)}
                  >
                    {property.title || "Untitled Property"}
                  </button>
                  <p>
                    📍 {formatPropertyLocation(property)}
                    {property.type ? ` · ${property.type}` : ""}
                  </p>
                  <p className="status-card-price">
                    {formatPropertyPrice(property)}
                  </p>
                </div>

                <div className="status-card-right">
                  <span className={`status-label ${statusSlug}`}>
                    {currentStatus}
                  </span>

                  <select
                    className="status-inline-select"
                    aria-label={`Change status for ${property.title || "property"}`}
                    value={currentStatus}
                    onChange={(e) =>
                      updateProperty(property.id, { status: e.target.value })
                    }
                  >
                    {PROPERTY_STATUSES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="status-view-btn"
                    onClick={() => navigate(`/seller/properties/${property.id}`)}
                  >
                    View
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default Status;
