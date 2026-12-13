import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import { formatShortDate } from "./sellerHelpers";
import "./BuyerEnquiries.css";

const ENQUIRY_STATUSES = ["New", "Contacted", "Closed"];
const FILTERS = ["All", ...ENQUIRY_STATUSES];

function BuyerEnquiries() {
  const navigate = useNavigate();
  const {
    enquiries,
    properties,
    updateEnquiryStatus,
    resetDemoEnquiries,
    clearDemoEnquiries,
  } = useSeller();

  const visitRequests = useSelector((state) => {
    if (state.visits && Array.isArray(state.visits.requests)) {
      return state.visits.requests;
    }
    return [];
  });

  const [visitStatusOverrides, setVisitStatusOverrides] = useState({});
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedEnquiryId, setSelectedEnquiryId] = useState(null);

  // Merge in-session buyer visit requests with stored enquiries
  const visitEnquiries = visitRequests.map((request) => ({
    id: `visit-${request.id}`,
    buyerName: request.name || "Prospective Buyer",
    buyerEmail: request.email || "",
    buyerPhone: request.phone || "",
    propertyId: request.propertyId,
    propertyTitle: request.propertyTitle || "Property Listing",
    message: request.visitDate
      ? `Requested a property visit for ${request.visitDate}.`
      : "Requested a property visit.",
    date: request.visitDate || "",
    status: visitStatusOverrides[`visit-${request.id}`] || "New",
    source: "visit",
    isDemo: false,
  }));

  const combinedEnquiries = [...visitEnquiries, ...enquiries];
  const hasDemoEnquiries = enquiries.some((item) => item.isDemo);

  // Filter enquiries by status and search text
  const query = search.trim().toLowerCase();
  const filteredEnquiries = combinedEnquiries.filter((item) => {
    if (statusFilter !== "All" && item.status !== statusFilter) {
      return false;
    }

    if (!query) {
      return true;
    }

    const matchesName =
      item.buyerName && item.buyerName.toLowerCase().includes(query);
    const matchesEmail =
      item.buyerEmail && item.buyerEmail.toLowerCase().includes(query);
    const matchesPhone =
      item.buyerPhone && item.buyerPhone.toLowerCase().includes(query);
    const matchesProperty =
      item.propertyTitle && item.propertyTitle.toLowerCase().includes(query);
    const matchesMessage =
      item.message && item.message.toLowerCase().includes(query);

    return (
      matchesName ||
      matchesEmail ||
      matchesPhone ||
      matchesProperty ||
      matchesMessage
    );
  });

  const selectedEnquiry =
    combinedEnquiries.find((item) => String(item.id) === String(selectedEnquiryId)) ||
    null;

  useEffect(() => {
    if (!selectedEnquiry) {
      return;
    }
    function handleEsc(event) {
      if (event.key === "Escape") {
        setSelectedEnquiryId(null);
      }
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [selectedEnquiry]);

  function handleStatusChange(enquiry, nextStatus) {
    if (enquiry.source === "visit") {
      setVisitStatusOverrides((prev) => ({
        ...prev,
        [enquiry.id]: nextStatus,
      }));
      return;
    }
    updateEnquiryStatus(enquiry.id, nextStatus);
  }

  function findSellerProperty(propertyId) {
    if (!propertyId) {
      return null;
    }
    return (
      properties.find((property) => String(property.id) === String(propertyId)) ||
      null
    );
  }

  return (
    <section className="buyer-enquiries">
      <div className="enquiries-header">
        <div>
          <h1>Buyer Enquiries</h1>
          <p>
            Review incoming buyer messages and track follow-ups across your
            listings.
          </p>
        </div>

        <div className="enquiries-header-actions">
          {hasDemoEnquiries ? (
            <button
              type="button"
              className="enq-secondary-btn"
              onClick={clearDemoEnquiries}
            >
              Clear Sample Data
            </button>
          ) : (
            <button
              type="button"
              className="enq-secondary-btn"
              onClick={resetDemoEnquiries}
            >
              Load Sample Enquiries
            </button>
          )}
        </div>
      </div>

      {/* Honest Data Source Notice */}
      <div className="enquiries-notice" role="note">
        <span className="enquiries-notice-badge">Local Mode</span>
        <p>
          No backend enquiry API is connected yet. Enquiries shown here combine
          in-session buyer visit requests with local browser-stored demo
          enquiries so you can test status updates.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="enquiries-summary-grid">
        {FILTERS.map((item) => {
          let count = combinedEnquiries.length;
          if (item !== "All") {
            count = combinedEnquiries.filter((e) => e.status === item).length;
          }
          const cardClass = `enq-stat-card enq-stat-${item.toLowerCase()}${
            statusFilter === item ? " is-active" : ""
          }`;

          return (
            <button
              type="button"
              key={item}
              className={cardClass}
              onClick={() => setStatusFilter(item)}
            >
              <span>{item === "All" ? "Total Enquiries" : item}</span>
              <strong>{count}</strong>
            </button>
          );
        })}
      </div>

      {/* Search & Status Filters */}
      <div className="enquiries-controls">
        <div className="enq-search-wrap">
          <span className="enq-search-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            className="enq-search-input"
            placeholder="Search by buyer name, phone, email, property, or message..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search buyer enquiries"
          />
          {search && (
            <button
              type="button"
              className="enq-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div
          className="enq-filter-pills"
          role="group"
          aria-label="Filter enquiries by status"
        >
          {FILTERS.map((filterItem) => (
            <button
              type="button"
              key={filterItem}
              className={
                statusFilter === filterItem
                  ? "enq-filter-pill is-active"
                  : "enq-filter-pill"
              }
              onClick={() => setStatusFilter(filterItem)}
            >
              {filterItem}
            </button>
          ))}
        </div>
      </div>

      {/* Enquiries Table */}
      {filteredEnquiries.length === 0 ? (
        <div className="enquiries-empty">
          <div className="enquiries-empty-icon" aria-hidden="true">💬</div>
          <h2>No Buyer Enquiries Found</h2>
          <p>
            {combinedEnquiries.length === 0
              ? "There are currently no enquiries in your inbox."
              : "No enquiries match your current search or status filter."}
          </p>
        </div>
      ) : (
        <div className="enquiries-table-card">
          <div className="enquiries-table-scroll">
            <table className="enquiries-table">
              <thead>
                <tr>
                  <th>Buyer Name</th>
                  <th>Contact Details</th>
                  <th>Interested Property</th>
                  <th>Enquiry Message</th>
                  <th>Enquiry Date</th>
                  <th>Enquiry Status</th>
                  <th className="th-enq-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnquiries.map((enquiry) => {
                  const matchedProp = findSellerProperty(enquiry.propertyId);
                  const statusClass = String(enquiry.status || "New").toLowerCase();

                  return (
                    <tr key={enquiry.id}>
                      <td>
                        <div className="enq-buyer-cell">
                          <strong>{enquiry.buyerName}</strong>
                          {enquiry.isDemo && (
                            <span className="enq-demo-tag">Sample</span>
                          )}
                          {enquiry.source === "visit" && (
                            <span className="enq-visit-tag">Visit Request</span>
                          )}
                        </div>
                      </td>

                      <td>
                        <div className="enq-contact-cell">
                          {enquiry.buyerEmail && (
                            <span>{enquiry.buyerEmail}</span>
                          )}
                          {enquiry.buyerPhone && (
                            <span className="enq-phone">
                              {enquiry.buyerPhone}
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        {matchedProp ? (
                          <button
                            type="button"
                            className="enq-property-link"
                            onClick={() =>
                              navigate(`/seller/properties/${matchedProp.id}`)
                            }
                          >
                            {enquiry.propertyTitle}
                          </button>
                        ) : (
                          <span className="enq-property-text">
                            {enquiry.propertyTitle}
                          </span>
                        )}
                      </td>

                      <td>
                        <p
                          className="enq-message-preview"
                          title={enquiry.message}
                        >
                          {enquiry.message}
                        </p>
                      </td>

                      <td className="enq-date-cell">
                        {formatShortDate(enquiry.date)}
                      </td>

                      <td>
                        <span className={`enq-status-badge ${statusClass}`}>
                          {enquiry.status}
                        </span>
                      </td>

                      <td className="td-enq-actions">
                        <div className="enq-actions-group">
                          <button
                            type="button"
                            className="enq-view-btn"
                            onClick={() => setSelectedEnquiryId(enquiry.id)}
                          >
                            View
                          </button>

                          <select
                            className="enq-status-select"
                            aria-label={`Update status for ${enquiry.buyerName}`}
                            value={enquiry.status}
                            onChange={(event) =>
                              handleStatusChange(enquiry, event.target.value)
                            }
                          >
                            {ENQUIRY_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <div
          className="enq-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enq-detail-title"
          onClick={() => setSelectedEnquiryId(null)}
        >
          <div
            className="enq-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="enq-modal-header">
              <div>
                <span
                  className={`enq-status-badge ${String(
                    selectedEnquiry.status || "New"
                  ).toLowerCase()}`}
                >
                  {selectedEnquiry.status}
                </span>
                <h2 id="enq-detail-title">{selectedEnquiry.buyerName}</h2>
              </div>
              <button
                type="button"
                className="enq-modal-close"
                onClick={() => setSelectedEnquiryId(null)}
                aria-label="Close enquiry details"
              >
                ✕
              </button>
            </div>

            <div className="enq-modal-body">
              <div className="enq-detail-grid">
                <div className="enq-detail-item">
                  <span>Email</span>
                  <strong>{selectedEnquiry.buyerEmail || "Not provided"}</strong>
                </div>
                <div className="enq-detail-item">
                  <span>Phone</span>
                  <strong>{selectedEnquiry.buyerPhone || "Not provided"}</strong>
                </div>
                <div className="enq-detail-item">
                  <span>Interested Property</span>
                  <strong>{selectedEnquiry.propertyTitle}</strong>
                </div>
                <div className="enq-detail-item">
                  <span>Enquiry Date</span>
                  <strong>{formatShortDate(selectedEnquiry.date)}</strong>
                </div>
              </div>

              <div className="enq-detail-message">
                <span>Enquiry Message</span>
                <p>{selectedEnquiry.message}</p>
              </div>

              <div className="enq-detail-status-bar">
                <label htmlFor="enq-modal-status">Update Status</label>
                <div className="enq-modal-status-pills">
                  {ENQUIRY_STATUSES.map((st) => (
                    <button
                      type="button"
                      key={st}
                      className={
                        selectedEnquiry.status === st
                          ? "enq-modal-status-btn is-active"
                          : "enq-modal-status-btn"
                      }
                      onClick={() => handleStatusChange(selectedEnquiry, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="enq-modal-footer">
              <button
                type="button"
                className="enq-modal-done"
                onClick={() => setSelectedEnquiryId(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default BuyerEnquiries;
