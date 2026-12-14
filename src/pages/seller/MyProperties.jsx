import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import { useToast } from "../../context/ToastContext";
import useDebounce from "../../hooks/useDebounce";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import {
  PROPERTY_PLACEHOLDER_IMAGE,
  formatPropertyLocation,
  formatPropertyPrice,
  getPropertyImages,
  getStatusSlug,
} from "./sellerHelpers";
import "./MyProperties.css";

const FILTERS = ["All", "Published", "Pending", "Draft"];
const PAGE_SIZE = 8;

function MyProperties() {
  const navigate = useNavigate();
  const { properties, deleteProperty } = useSeller();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [propertyToDelete, setPropertyToDelete] = useState(null);

  const debouncedSearch = useDebounce(search, 250);
  const activeQuery = search === "" ? "" : debouncedSearch;

  const filtered = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    return properties.filter((p) => {
      const statusValue = p.status || "Draft";
      const matchFilter = activeFilter === "All" || statusValue === activeFilter;

      const matchSearch =
        !q ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.type && p.type.toLowerCase().includes(q)) ||
        (p.location && p.location.toLowerCase().includes(q)) ||
        (p.city && p.city.toLowerCase().includes(q));

      return matchFilter && matchSearch;
    });
  }, [properties, activeFilter, activeQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProperties = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function confirmDelete() {
    if (!propertyToDelete) return;
    const deletedTitle = propertyToDelete.title || "Property";
    deleteProperty(propertyToDelete.id);
    setPropertyToDelete(null);
    showToast(`Deleted "${deletedTitle}"`, "warning");
  }

  return (
    <section className="my-properties">
      <div className="properties-header">
        <div>
          <h1>My Properties</h1>
          <p>
            Manage, inspect, and update all your listed properties in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/seller/publish")}
          className="add-property-button"
        >
          + Publish Property
        </button>
      </div>

      <div className="properties-controls">
        <div className="properties-search-wrap">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            className="properties-search"
            placeholder="Search by property name, type, locality, or city..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Search properties"
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div className="properties-filters" role="group" aria-label="Filter properties by status">
          {FILTERS.map((f) => {
            const count =
              f === "All"
                ? properties.length
                : properties.filter((p) => (p.status || "Draft") === f).length;
            return (
              <button
                type="button"
                key={f}
                className={`filter-pill ${
                  activeFilter === f ? "filter-pill-active" : ""
                }`}
                onClick={() => {
                  setActiveFilter(f);
                  setCurrentPage(1);
                }}
              >
                {f} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {properties.length === 0 ? (
        <div className="empty-properties">
          <div className="empty-icon" aria-hidden="true">🏘️</div>
          <h2>No Properties Listed Yet</h2>
          <p>Publish your first rental or sale property to start managing it here.</p>
          <button type="button" onClick={() => navigate("/seller/publish")}>
            + Publish Your First Property
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-properties">
          <div className="empty-icon" aria-hidden="true">🔍</div>
          <h2>No Matching Properties</h2>
          <p>Try adjusting your search query or switching status filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveFilter("All");
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="properties-table-card">
          <div className="properties-table-scroll">
            <table className="properties-table">
              <thead>
                <tr>
                  <th>Property Image</th>
                  <th>Property Name / Type</th>
                  <th>Location</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProperties.map((property) => {
                  const thumb =
                    getPropertyImages(property)[0] || PROPERTY_PLACEHOLDER_IMAGE;
                  const statusLabel = property.status || "Draft";
                  const statusSlug = getStatusSlug(statusLabel);

                  return (
                    <tr key={property.id}>
                      <td data-label="Property Image">
                        <div
                          className="table-thumb"
                          onClick={() =>
                            navigate(`/seller/properties/${property.id}`)
                          }
                        >
                          <img
                            src={thumb}
                            alt={property.title || "Property"}
                            onError={(e) => {
                              e.target.src = PROPERTY_PLACEHOLDER_IMAGE;
                            }}
                          />
                        </div>
                      </td>

                      <td data-label="Property Name / Type">
                        <div className="table-title-cell">
                          <button
                            type="button"
                            className="table-title-link"
                            onClick={() =>
                              navigate(`/seller/properties/${property.id}`)
                            }
                          >
                            {property.title || "Untitled Property"}
                          </button>
                          <div className="table-sub-tags">
                            {property.type && (
                              <span className="table-type-tag">{property.type}</span>
                            )}
                            <span
                              className={`table-listing-tag ${
                                property.listingType === "sale"
                                  ? "is-sale"
                                  : "is-rent"
                              }`}
                            >
                              {property.listingType === "sale"
                                ? "For Sale"
                                : "For Rent"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td data-label="Location" className="table-location-cell">
                        {formatPropertyLocation(property)}
                      </td>

                      <td data-label="Price" className="table-price-cell">
                        {formatPropertyPrice(property)}
                      </td>

                      <td data-label="Status">
                        <span className={`table-status-badge ${statusSlug}`}>
                          {statusLabel}
                        </span>
                      </td>

                      <td data-label="Actions" className="td-actions">
                        <div className="table-actions-group">
                          <button
                            type="button"
                            className="tbl-btn tbl-btn-view"
                            onClick={() =>
                              navigate(`/seller/properties/${property.id}`)
                            }
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="tbl-btn tbl-btn-edit"
                            onClick={() =>
                              navigate(`/seller/properties/${property.id}/edit`)
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="tbl-btn tbl-btn-delete"
                            onClick={() => setPropertyToDelete(property)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav className="table-pagination" aria-label="Property list pagination">
              <span className="table-pagination-info">
                Page {safePage} of {totalPages} · Showing {paginatedProperties.length} of {filtered.length}
              </span>
              <div className="table-pagination-actions">
                <button
                  type="button"
                  className="tbl-btn tbl-btn-view"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="tbl-btn tbl-btn-view"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(propertyToDelete)}
        title="Delete Property?"
        itemName={propertyToDelete?.title}
        onCancel={() => setPropertyToDelete(null)}
        onConfirm={confirmDelete}
      />
    </section>
  );
}

export default MyProperties;
