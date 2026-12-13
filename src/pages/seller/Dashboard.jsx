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

function Dashboard() {
  const navigate = useNavigate();
  const { properties, enquiries, seller } = useSeller();
  const visitRequests = useSelector((state) => state.visits?.requests || []);

  const totalProperties = properties.length;
  const publishedProperties = properties.filter((p) => p.status === "Published").length;
  const pendingProperties = properties.filter((p) => p.status === "Pending").length;
  const draftProperties = properties.filter((p) => p.status === "Draft").length;

  const rentListings = properties.filter((p) => p.listingType !== "sale").length;
  const saleListings = properties.filter((p) => p.listingType === "sale").length;

  const totalEnquiries = enquiries.length + visitRequests.length;
  const newEnquiriesCount =
    enquiries.filter((e) => e.status === "New").length + visitRequests.length;

  const publishRate =
    totalProperties > 0
      ? Math.round((publishedProperties / totalProperties) * 100)
      : 0;

  const avgMonthlyRent = useMemo(() => {
    const rentProps = properties.filter(
      (p) => p.listingType !== "sale" && Number(p.rent) > 0
    );
    if (rentProps.length === 0) return null;
    const sum = rentProps.reduce((acc, p) => acc + Number(p.rent), 0);
    return Math.round(sum / rentProps.length);
  }, [properties]);

  const recentActivity = useMemo(() => {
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

    const enquiryItems = [
      ...visitRequests.map((req) => ({
        key: `visit-${req.id}`,
        kind: "enquiry",
        title: `Visit request from ${req.name}`,
        subtitle: req.propertyTitle || "Property Enquiry",
        meta: req.visitDate ? `Preferred visit: ${req.visitDate}` : "Visit request",
        status: "New",
        dateLabel: req.visitDate || "Recent",
        sortTime: Number(req.id) || new Date(req.visitDate || 0).getTime() || 0,
      })),
      ...enquiries.map((enq) => ({
        key: `enq-${enq.id}`,
        kind: "enquiry",
        title: `Enquiry from ${enq.buyerName}`,
        subtitle: enq.propertyTitle || "Property Enquiry",
        meta: enq.message ? enq.message.slice(0, 68) + (enq.message.length > 68 ? "…" : "") : "",
        status: enq.status || "New",
        dateLabel: formatShortDate(enq.date),
        sortTime: new Date(enq.date || 0).getTime(),
      })),
    ];

    return [...propertyItems, ...enquiryItems]
      .sort((a, b) => b.sortTime - a.sortTime)
      .slice(0, 6);
  }, [properties, enquiries, visitRequests]);

  const statusBreakdown = [
    {
      label: "Published",
      count: publishedProperties,
      colorClass: "bar-published",
      pct: totalProperties ? Math.round((publishedProperties / totalProperties) * 100) : 0,
    },
    {
      label: "Pending",
      count: pendingProperties,
      colorClass: "bar-pending",
      pct: totalProperties ? Math.round((pendingProperties / totalProperties) * 100) : 0,
    },
    {
      label: "Draft",
      count: draftProperties,
      colorClass: "bar-draft",
      pct: totalProperties ? Math.round((draftProperties / totalProperties) * 100) : 0,
    },
  ];

  return (
    <section className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Seller Dashboard</h1>
          <p>
            {seller?.name
              ? `Welcome back, ${seller.name}. Here is an overview of your listings and enquiries.`
              : "Welcome back! Monitor your property portfolio and buyer enquiries from here."}
          </p>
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
        {/* Property Performance Overview */}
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
                {avgMonthlyRent ? `₹${avgMonthlyRent.toLocaleString("en-IN")}` : "—"}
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
                    {item.count} {item.count === 1 ? "property" : "properties"} ({item.pct}%)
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
              {recentActivity.map((item) => (
                <button
                  type="button"
                  className="recent-property"
                  key={item.key}
                  onClick={() =>
                    item.kind === "property"
                      ? navigate(`/seller/properties/${item.id}`)
                      : navigate("/seller/enquiries")
                  }
                >
                  {item.kind === "property" ? (
                    <div className="recent-property-img">
                      <img
                        src={item.image || PROPERTY_PLACEHOLDER_IMAGE}
                        alt={item.title}
                        onError={(e) => {
                          e.target.src = PROPERTY_PLACEHOLDER_IMAGE;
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

                  <span
                    className={`property-status ${
                      item.kind === "property"
                        ? getStatusSlug(item.status)
                        : `enq-${String(item.status || "new").toLowerCase()}`
                    }`}
                  >
                    {item.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
