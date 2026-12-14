import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useSeller } from "../../Content/SellerContext";
import {
  PROPERTY_PLACEHOLDER_IMAGE,
  formatPropertyLocation,
  formatPropertyPrice,
  formatShortDate,
  getStatusSlug,
} from "./sellerHelpers";
import "./Dashboard.css";

// Calculate average monthly rent across the seller's rental listings
function calculateAverageRent(properties) {
  const rentProperties = properties.filter(
    (property) => property.listingType !== "sale" && Number(property.rent) > 0
  );
  if (rentProperties.length === 0) {
    return null;
  }

  let totalRent = 0;
  for (const property of rentProperties) {
    totalRent += Number(property.rent);
  }
  return Math.round(totalRent / rentProperties.length);
}

// Combine recent property changes and recent buyer enquiries into one sorted list
function buildRecentActivity(properties, enquiries, visitRequests) {
  const propertyItems = properties.map((property) => ({
    key: `prop-${property.id}`,
    kind: "property",
    id: property.id,
    title: property.title || "Untitled Property",
    subtitle: formatPropertyLocation(property),
    meta: formatPropertyPrice(property),
    status: property.status || "Draft",
    dateLabel: formatShortDate(property.updatedAt || property.createdAt),
    sortTime: new Date(
      property.updatedAt || property.createdAt || property.id || 0
    ).getTime(),
    image: property.image,
  }));

  const visitItems = visitRequests.map((request) => ({
    key: `visit-${request.id}`,
    kind: "enquiry",
    title: `Visit request from ${request.name}`,
    subtitle: request.propertyTitle || "Property Enquiry",
    meta: request.visitDate
      ? `Preferred visit: ${request.visitDate}`
      : "Visit request",
    status: "New",
    dateLabel: request.visitDate || "Recent",
    sortTime: Number(request.id) || new Date(request.visitDate || 0).getTime() || 0,
  }));

  const enquiryItems = enquiries.map((enquiry) => {
    let preview = "";
    if (enquiry.message) {
      preview = enquiry.message;
      if (enquiry.message.length > 68) {
        preview = enquiry.message.slice(0, 68) + "…";
      }
    }
    return {
      key: `enq-${enquiry.id}`,
      kind: "enquiry",
      title: `Enquiry from ${enquiry.buyerName}`,
      subtitle: enquiry.propertyTitle || "Property Enquiry",
      meta: preview,
      status: enquiry.status || "New",
      dateLabel: formatShortDate(enquiry.date),
      sortTime: new Date(enquiry.date || 0).getTime(),
    };
  });

  return [...propertyItems, ...visitItems, ...enquiryItems]
    .sort((a, b) => b.sortTime - a.sortTime)
    .slice(0, 6);
}

function Dashboard() {
  const navigate = useNavigate();

  // Get seller properties, enquiries, and profile from SellerContext
  const { properties, enquiries, seller } = useSeller();
  const visitRequests = useSelector((state) => {
    if (state.visits && Array.isArray(state.visits.requests)) {
      return state.visits.requests;
    }
    return [];
  });

  // Count properties by status
  const totalProperties = properties.length;
  const publishedProperties = properties.filter(
    (property) => property.status === "Published"
  ).length;
  const pendingProperties = properties.filter(
    (property) => property.status === "Pending"
  ).length;
  const draftProperties = properties.filter(
    (property) => property.status === "Draft"
  ).length;

  const rentListings = properties.filter(
    (property) => property.listingType !== "sale"
  ).length;
  const saleListings = properties.filter(
    (property) => property.listingType === "sale"
  ).length;

  const totalEnquiries = enquiries.length + visitRequests.length;
  const newEnquiriesCount =
    enquiries.filter((enquiry) => enquiry.status === "New").length +
    visitRequests.length;

  let publishRate = 0;
  if (totalProperties > 0) {
    publishRate = Math.round((publishedProperties / totalProperties) * 100);
  }

  const avgMonthlyRent = useMemo(
    () => calculateAverageRent(properties),
    [properties]
  );
  const recentActivity = useMemo(
    () => buildRecentActivity(properties, enquiries, visitRequests),
    [properties, enquiries, visitRequests]
  );

  function getPercentage(count) {
    if (totalProperties === 0) {
      return 0;
    }
    return Math.round((count / totalProperties) * 100);
  }

  const statusBreakdown = [
    {
      label: "Published",
      count: publishedProperties,
      colorClass: "bar-published",
      pct: getPercentage(publishedProperties),
    },
    {
      label: "Pending",
      count: pendingProperties,
      colorClass: "bar-pending",
      pct: getPercentage(pendingProperties),
    },
    {
      label: "Draft",
      count: draftProperties,
      colorClass: "bar-draft",
      pct: getPercentage(draftProperties),
    },
  ];

  function handleActivityClick(item) {
    if (item.kind === "property") {
      navigate(`/seller/properties/${item.id}`);
    } else {
      navigate("/seller/enquiries");
    }
  }

  let welcomeSubtitle =
    "Welcome back! Monitor your property portfolio and buyer enquiries from here.";
  if (seller && seller.name) {
    welcomeSubtitle = `Welcome back, ${seller.name}. Here is an overview of your listings and enquiries.`;
  }

  return (
    <section className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Seller Dashboard</h1>
          <p>{welcomeSubtitle}</p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="action-btn action-btn-secondary"
            onClick={() => navigate("/seller/properties")}
          >
            View My Properties
          </button>
          <button
            type="button"
            className="action-btn action-btn-primary"
            onClick={() => navigate("/seller/publish")}
          >
            + Publish Property
          </button>
        </div>
      </div>

      {/* KPI Statistics */}
      <div className="seller-stats">
        <div className="stat-card stat-total">
          <div className="stat-top">
            <span className="stat-label">Total Properties</span>
            <span className="stat-badge-icon" aria-hidden="true">🏘️</span>
          </div>
          <p className="stat-value">{totalProperties}</p>
          <span className="stat-subtext">
            {rentListings} for rent · {saleListings} for sale
          </span>
        </div>

        <div className="stat-card stat-published">
          <div className="stat-top">
            <span className="stat-label">Published</span>
            <span className="stat-badge-icon" aria-hidden="true">✅</span>
          </div>
          <p className="stat-value">{publishedProperties}</p>
          <span className="stat-subtext">{publishRate}% of portfolio live</span>
        </div>

        <div className="stat-card stat-pending">
          <div className="stat-top">
            <span className="stat-label">Pending</span>
            <span className="stat-badge-icon" aria-hidden="true">⏳</span>
          </div>
          <p className="stat-value">{pendingProperties}</p>
          <span className="stat-subtext">Awaiting review or verification</span>
        </div>

        <div className="stat-card stat-draft">
          <div className="stat-top">
            <span className="stat-label">Draft</span>
            <span className="stat-badge-icon" aria-hidden="true">📝</span>
          </div>
          <p className="stat-value">{draftProperties}</p>
          <span className="stat-subtext">Saved to finish later</span>
        </div>
      </div>

      {/* Main Grid: Performance Overview + Recent Activity */}
      <div className="dashboard-main-grid">
        <div className="dashboard-panel performance-panel">
          <div className="panel-header">
            <div>
              <h2>Property Performance Overview</h2>
              <p>Live distribution across listing statuses and enquiry demand</p>
            </div>
            <button
              type="button"
              className="panel-link-btn"
              onClick={() => navigate("/seller/status")}
            >
              Status Details →
            </button>
          </div>

          <div className="performance-metrics-row">
            <div className="perf-metric">
              <span className="perf-metric-label">Live Listing Rate</span>
              <strong className="perf-metric-value">{publishRate}%</strong>
            </div>
            <div className="perf-metric">
              <span className="perf-metric-label">Avg. Monthly Rent</span>
              <strong className="perf-metric-value">
                {avgMonthlyRent
                  ? `₹${avgMonthlyRent.toLocaleString("en-IN")}`
                  : "—"}
              </strong>
            </div>
            <div className="perf-metric">
              <span className="perf-metric-label">Buyer Enquiries</span>
              <strong className="perf-metric-value">
                {totalEnquiries}
                {newEnquiriesCount > 0 && (
                  <span className="perf-new-pill">{newEnquiriesCount} new</span>
                )}
              </strong>
            </div>
          </div>

          <div className="status-breakdown-list">
            {statusBreakdown.map((item) => (
              <div className="breakdown-row" key={item.label}>
                <div className="breakdown-row-head">
                  <span className="breakdown-label">{item.label}</span>
                  <span className="breakdown-count">
                    {item.count} {item.count === 1 ? "property" : "properties"} (
                    {item.pct}%)
                  </span>
                </div>
                <div className="breakdown-track" aria-hidden="true">
                  <div
                    className={`breakdown-fill ${item.colorClass}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="performance-footer">
            <button
              type="button"
              className="panel-secondary-btn"
              onClick={() => navigate("/seller/enquiries")}
            >
              Open Buyer Enquiries ({totalEnquiries})
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="dashboard-panel recent-activity">
          <div className="panel-header">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest property updates and buyer enquiries</p>
            </div>
            <button
              type="button"
              className="panel-link-btn"
              onClick={() => navigate("/seller/properties")}
            >
              All Properties →
            </button>
          </div>

          {recentActivity.length === 0 ? (
            <div className="empty-recent">
              <div className="empty-recent-icon">📋</div>
              <h3>No recent activity yet</h3>
              <p>Start by publishing your first property listing.</p>
              <button
                type="button"
                className="action-btn action-btn-primary"
                onClick={() => navigate("/seller/publish")}
              >
                + Publish Property
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recentActivity.map((item) => {
                let badgeClass = `property-status ${getStatusSlug(item.status)}`;
                if (item.kind !== "property") {
                  const enqSlug = String(item.status || "new").toLowerCase();
                  badgeClass = `property-status enq-${enqSlug}`;
                }

                return (
                  <button
                    type="button"
                    className="recent-property"
                    key={item.key}
                    onClick={() => handleActivityClick(item)}
                  >
                    {item.kind === "property" ? (
                      <div className="recent-property-img">
                        <img
                          src={item.image || PROPERTY_PLACEHOLDER_IMAGE}
                          alt={item.title}
                          onError={(event) => {
                            event.target.src = PROPERTY_PLACEHOLDER_IMAGE;
                          }}
                        />
                      </div>
                    ) : (
                      <div className="recent-enquiry-avatar" aria-hidden="true">
                        💬
                      </div>
                    )}

                    <div className="recent-property-info">
                      <h3>{item.title}</h3>
                      <p className="recent-location">{item.subtitle}</p>
                      <p className="recent-rent">
                        {item.meta}
                        {item.dateLabel ? ` · ${item.dateLabel}` : ""}
                      </p>
                    </div>

                    <span className={badgeClass}>{item.status}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
