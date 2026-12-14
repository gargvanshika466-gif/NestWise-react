import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSeller } from "../../Content/SellerContext";
import { useToast } from "../../context/ToastContext";
import { AMENITY_OPTIONS, PROPERTY_TYPES } from "../../store/sharedProperties";
import { PROPERTY_STATUSES, getPropertyImages } from "./sellerHelpers";
import "./PublishProperty.css";

const INITIAL_FORM = {
  title: "",
  type: "",
  listingType: "rent",
  rent: "",
  salePrice: "",
  securityDeposit: "",
  description: "",
  image: "",
  images: [],
  city: "",
  location: "",
  address: "",
  landmark: "",
  bedrooms: "",
  bathrooms: "",
  area: "",
  furnishing: "",
  floor: "",
  amenities: [],
  status: "Published",
};

function createInitialFormState(editData) {
  if (!editData) {
    return INITIAL_FORM;
  }
  const existingImages = getPropertyImages(editData);
  return {
    ...INITIAL_FORM,
    ...editData,
    images: existingImages,
    image: existingImages[0] || "",
    amenities: Array.isArray(editData.amenities) ? editData.amenities : [],
    status: editData.status || "Published",
  };
}

// Read a single uploaded File as a base64 Data URL
function readFileAsDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function PublishProperty({ editData = null, onEditDone = null }) {
  const navigate = useNavigate();
  const { addProperty, updateProperty } = useSeller();
  const { showToast } = useToast();

  const isEdit = Boolean(editData);

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(() => createInitialFormState(editData));
  const [errors, setErrors] = useState({});

  const isRent = formData.listingType === "rent";
  const imagesList = Array.isArray(formData.images) ? formData.images : [];

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function handleListingTypeChange(listingType) {
    setFormData((prev) => ({ ...prev, listingType }));
    setErrors((prev) => ({ ...prev, rent: "", salePrice: "" }));
  }

  function handleToggleAmenity(amenity) {
    const current = Array.isArray(formData.amenities) ? formData.amenities : [];
    let updated;
    if (current.includes(amenity)) {
      updated = current.filter((item) => item !== amenity);
    } else {
      updated = [...current, amenity];
    }
    setFormData((prev) => ({ ...prev, amenities: updated }));
  }

  async function handleImageChange(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    if (validFiles.length === 0) {
      setErrors((prev) => ({
        ...prev,
        image: "Please select valid image files (JPG, PNG, WEBP).",
      }));
      return;
    }

    const uploadedUrls = [];
    for (const file of validFiles.slice(0, 6)) {
      const dataUrl = await readFileAsDataURL(file);
      if (dataUrl) {
        uploadedUrls.push(dataUrl);
      }
    }

    setFormData((prev) => {
      const merged = [...(prev.images || []), ...uploadedUrls].slice(0, 6);
      return {
        ...prev,
        images: merged,
        image: merged[0] || "",
      };
    });
    setErrors((prev) => ({ ...prev, image: "" }));
    event.target.value = "";
  }

  function handleRemoveImage(indexToRemove) {
    setFormData((prev) => {
      const nextImages = (prev.images || []).filter(
        (_, idx) => idx !== indexToRemove
      );
      return {
        ...prev,
        images: nextImages,
        image: nextImages[0] || "",
      };
    });
  }

  function validateStep1() {
    const newErrors = {};
    const title = formData.title.trim();

    if (!title) {
      newErrors.title = "Property title is required.";
    } else if (title.length < 3) {
      newErrors.title = "Property title must be at least 3 characters.";
    }

    if (!formData.type) {
      newErrors.type = "Property type is required.";
    }

    if (isRent) {
      if (formData.rent === "" || formData.rent === null) {
        newErrors.rent = "Monthly rent is required.";
      } else if (Number(formData.rent) <= 0) {
        newErrors.rent = "Monthly rent must be greater than zero.";
      }
      if (
        formData.securityDeposit !== "" &&
        Number(formData.securityDeposit) < 0
      ) {
        newErrors.securityDeposit = "Security deposit cannot be negative.";
      }
    } else {
      if (formData.salePrice === "" || formData.salePrice === null) {
        newErrors.salePrice = "Sale price is required.";
      } else if (Number(formData.salePrice) <= 0) {
        newErrors.salePrice = "Sale price must be greater than zero.";
      }
    }

    return newErrors;
  }

  function validateStep2() {
    const newErrors = {};
    if (!formData.city.trim()) {
      newErrors.city = "City is required.";
    }
    if (!formData.location.trim()) {
      newErrors.location = "Area / Locality is required.";
    }
    return newErrors;
  }

  function validateStep3() {
    const newErrors = {};
    if (formData.bedrooms !== "" && Number(formData.bedrooms) < 0) {
      newErrors.bedrooms = "Bedrooms cannot be negative.";
    }
    if (formData.bathrooms !== "" && Number(formData.bathrooms) < 0) {
      newErrors.bathrooms = "Bathrooms cannot be negative.";
    }
    if (formData.area !== "" && Number(formData.area) <= 0) {
      newErrors.area = "Area must be greater than zero.";
    }
    return newErrors;
  }

  function handleNext() {
    let newErrors = {};
    if (step === 1) newErrors = validateStep1();
    if (step === 2) newErrors = validateStep2();

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setStep((prev) => prev + 1);
  }

  function handleBack() {
    setErrors({});
    setStep((prev) => prev - 1);
  }

  function buildPropertyPayload(forcedStatus) {
    const finalImages = Array.isArray(formData.images) ? formData.images : [];
    return {
      ...formData,
      title: formData.title.trim(),
      city: formData.city.trim(),
      location: formData.location.trim(),
      address: formData.address.trim(),
      landmark: formData.landmark.trim(),
      description: formData.description.trim(),
      images: finalImages,
      image: finalImages[0] || formData.image || "",
      status: forcedStatus || formData.status || "Published",
    };
  }

  function handleSaveDraft() {
    const step1Errors = validateStep1();
    if (Object.keys(step1Errors).length > 0) {
      setErrors(step1Errors);
      setStep(1);
      return;
    }

    const payload = buildPropertyPayload("Draft");
    if (isEdit) {
      updateProperty(editData.id, payload);
      showToast(`Saved "${payload.title}" as Draft`, "warning");
      if (onEditDone) {
        onEditDone();
        return;
      }
    } else {
      addProperty(payload);
      showToast(`Saved "${payload.title}" as Draft`, "warning");
    }
    navigate("/seller/properties");
  }

  function handlePublish() {
    const step1Errors = validateStep1();
    const step2Errors = validateStep2();
    const step3Errors = validateStep3();
    const allErrors = { ...step1Errors, ...step2Errors, ...step3Errors };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (Object.keys(step1Errors).length > 0) setStep(1);
      else if (Object.keys(step2Errors).length > 0) setStep(2);
      else setStep(3);
      return;
    }

    let targetStatus = "Published";
    if (formData.status === "Pending" || formData.status === "Draft") {
      targetStatus = formData.status;
    }

    const payload = buildPropertyPayload(targetStatus);
    if (isEdit) {
      updateProperty(editData.id, payload);
      showToast(`Updated "${payload.title}"`);
      if (onEditDone) {
        onEditDone();
        return;
      }
    } else {
      addProperty(payload);
      showToast(`Published "${payload.title}"!`);
    }
    navigate("/seller/properties");
  }

  function handleCancel() {
    if (onEditDone) {
      onEditDone();
    } else {
      navigate("/seller/dashboard");
    }
  }

  function getStepCircleClass(stepNum) {
    if (step === stepNum) return "step-circle step-active";
    if (step > stepNum) return "step-circle step-done";
    return "step-circle";
  }

  const steps = [
    { num: 1, label: "Basic Information" },
    { num: 2, label: "Photos & Location" },
    { num: 3, label: "Details & Amenities" },
  ];

  return (
    <section className="publish-property">
      <div className="publish-header">
        <h1>{isEdit ? "Edit Property" : "Publish Property"}</h1>
        <p>
          {isEdit
            ? "Update your property details, photos, and status below."
            : "Fill in your property details across three quick steps to list on NestWise."}
        </p>
      </div>

      {/* Step Progress Indicator */}
      <div className="step-progress">
        {steps.map((s, idx) => (
          <div key={s.num} className="step-progress-item">
            <button
              type="button"
              className={getStepCircleClass(s.num)}
              onClick={() => {
                if (s.num < step || isEdit) {
                  setStep(s.num);
                }
              }}
              aria-current={step === s.num ? "step" : undefined}
            >
              {step > s.num ? "✓" : s.num}
            </button>
            <span
              className={
                step === s.num ? "step-label step-label-active" : "step-label"
              }
            >
              {s.label}
            </span>
            {idx < steps.length - 1 && (
              <div
                className={step > s.num ? "step-line step-line-done" : "step-line"}
              />
            )}
          </div>
        ))}
      </div>

      {/* ===== STEP 1: Basic Information ===== */}
      {step === 1 && (
        <div className="form-section">
          <h2>Basic Information</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="pp-title">Property Title *</label>
              <input
                id="pp-title"
                type="text"
                name="title"
                placeholder="e.g. Spacious 2BHK Apartment in Model Town"
                value={formData.title}
                onChange={handleChange}
                className={errors.title ? "input-error" : ""}
              />
              {errors.title && (
                <span className="field-error">{errors.title}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pp-type">Property Type *</label>
              <select
                id="pp-type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                className={errors.type ? "input-error" : ""}
              >
                <option value="">Select Type</option>
                {PROPERTY_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.type && <span className="field-error">{errors.type}</span>}
            </div>

            <div className="form-group">
              <label>Listing Type *</label>
              <div className="listing-type-toggle">
                <button
                  type="button"
                  className={
                    formData.listingType === "rent"
                      ? "listing-type-btn listing-type-active"
                      : "listing-type-btn"
                  }
                  onClick={() => handleListingTypeChange("rent")}
                >
                  🏠 For Rent
                </button>
                <button
                  type="button"
                  className={
                    formData.listingType === "sale"
                      ? "listing-type-btn listing-type-active listing-type-sale"
                      : "listing-type-btn"
                  }
                  onClick={() => handleListingTypeChange("sale")}
                >
                  🏷️ For Sale
                </button>
              </div>
            </div>

            {isRent ? (
              <div className="form-group">
                <label htmlFor="pp-rent">Monthly Rent (₹) *</label>
                <input
                  id="pp-rent"
                  type="number"
                  min="1"
                  name="rent"
                  placeholder="e.g. 15000"
                  value={formData.rent}
                  onChange={handleChange}
                  className={errors.rent ? "input-error" : ""}
                />
                {errors.rent && (
                  <span className="field-error">{errors.rent}</span>
                )}
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="pp-sale-price">Sale Price (₹) *</label>
                <input
                  id="pp-sale-price"
                  type="number"
                  min="1"
                  name="salePrice"
                  placeholder="e.g. 8500000"
                  value={formData.salePrice}
                  onChange={handleChange}
                  className={errors.salePrice ? "input-error" : ""}
                />
                {errors.salePrice && (
                  <span className="field-error">{errors.salePrice}</span>
                )}
              </div>
            )}

            {isRent && (
              <div className="form-group">
                <label htmlFor="pp-deposit">Security Deposit (₹)</label>
                <input
                  id="pp-deposit"
                  type="number"
                  min="0"
                  name="securityDeposit"
                  placeholder="e.g. 30000"
                  value={formData.securityDeposit}
                  onChange={handleChange}
                  className={errors.securityDeposit ? "input-error" : ""}
                />
                {errors.securityDeposit && (
                  <span className="field-error">{errors.securityDeposit}</span>
                )}
              </div>
            )}

            <div className="form-group full">
              <label htmlFor="pp-description">Description</label>
              <textarea
                id="pp-description"
                name="description"
                rows="4"
                placeholder="Describe your property — layout, natural light, nearby colleges/offices, highlights..."
                value={formData.description}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===== STEP 2: Photos & Location ===== */}
      {step === 2 && (
        <div className="form-section">
          <h2>Photos &amp; Location</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label>Property Photos (Up to 6 images)</label>
              <div className="image-upload-area">
                {imagesList.length > 0 && (
                  <div className="uploaded-gallery-grid">
                    {imagesList.map((src, idx) => (
                      <div
                        className="uploaded-thumb-card"
                        key={`${src.slice(0, 20)}-${idx}`}
                      >
                        <img
                          src={src}
                          alt={`Property upload ${idx + 1}`}
                          className="uploaded-thumb-img"
                        />
                        {idx === 0 && <span className="cover-badge">Cover</span>}
                        <button
                          type="button"
                          className="remove-image-btn"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {imagesList.length < 6 && (
                  <label
                    className="image-upload-placeholder"
                    htmlFor="property-image-input"
                  >
                    <span className="upload-icon" aria-hidden="true">📷</span>
                    <span>
                      {imagesList.length > 0
                        ? "Add more property photos"
                        : "Click to upload property photos"}
                    </span>
                    <span className="upload-hint">
                      JPG, PNG, WEBP supported · First photo is used as thumbnail
                    </span>
                  </label>
                )}

                <input
                  id="property-image-input"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                />
                {errors.image && (
                  <span className="field-error">{errors.image}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="pp-city">City *</label>
              <input
                id="pp-city"
                type="text"
                name="city"
                placeholder="e.g. Ludhiana"
                value={formData.city}
                onChange={handleChange}
                className={errors.city ? "input-error" : ""}
              />
              {errors.city && (
                <span className="field-error">{errors.city}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pp-location">Area / Locality *</label>
              <input
                id="pp-location"
                type="text"
                name="location"
                placeholder="e.g. Model Town"
                value={formData.location}
                onChange={handleChange}
                className={errors.location ? "input-error" : ""}
              />
              {errors.location && (
                <span className="field-error">{errors.location}</span>
              )}
            </div>

            <div className="form-group full">
              <label htmlFor="pp-address">Full Address</label>
              <input
                id="pp-address"
                type="text"
                name="address"
                placeholder="Street, House / Flat No., Sector..."
                value={formData.address}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full">
              <label htmlFor="pp-landmark">Nearby Landmark</label>
              <input
                id="pp-landmark"
                type="text"
                name="landmark"
                placeholder="e.g. Near Civil Hospital"
                value={formData.landmark}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===== STEP 3: Property Details & Amenities ===== */}
      {step === 3 && (
        <div className="form-section">
          <h2>Property Details &amp; Amenities</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="pp-bedrooms">Bedrooms</label>
              <input
                id="pp-bedrooms"
                type="number"
                min="0"
                name="bedrooms"
                placeholder="e.g. 2"
                value={formData.bedrooms}
                onChange={handleChange}
                className={errors.bedrooms ? "input-error" : ""}
              />
              {errors.bedrooms && (
                <span className="field-error">{errors.bedrooms}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pp-bathrooms">Bathrooms</label>
              <input
                id="pp-bathrooms"
                type="number"
                min="0"
                name="bathrooms"
                placeholder="e.g. 2"
                value={formData.bathrooms}
                onChange={handleChange}
                className={errors.bathrooms ? "input-error" : ""}
              />
              {errors.bathrooms && (
                <span className="field-error">{errors.bathrooms}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pp-area">Area (sq.ft)</label>
              <input
                id="pp-area"
                type="number"
                min="1"
                name="area"
                placeholder="e.g. 1200"
                value={formData.area}
                onChange={handleChange}
                className={errors.area ? "input-error" : ""}
              />
              {errors.area && <span className="field-error">{errors.area}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="pp-floor">Floor</label>
              <input
                id="pp-floor"
                type="text"
                name="floor"
                placeholder="e.g. 3rd Floor"
                value={formData.floor}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="pp-furnishing">Furnishing</label>
              <select
                id="pp-furnishing"
                name="furnishing"
                value={formData.furnishing}
                onChange={handleChange}
              >
                <option value="">Select Furnishing</option>
                <option value="Fully Furnished">Fully Furnished</option>
                <option value="Semi Furnished">Semi Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="pp-status">Listing Status</label>
              <select
                id="pp-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {PROPERTY_STATUSES.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group full">
              <label>Amenities</label>
              <div className="amenities-picker">
                {AMENITY_OPTIONS.map((amenity) => {
                  const selected = (formData.amenities || []).includes(amenity);
                  return (
                    <button
                      type="button"
                      key={amenity}
                      className={
                        selected
                          ? "amenity-toggle-btn is-selected"
                          : "amenity-toggle-btn"
                      }
                      onClick={() => handleToggleAmenity(amenity)}
                      aria-pressed={selected}
                    >
                      {selected ? "✓ " : "+ "}
                      {amenity}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={handleCancel}>
          {isEdit ? "← Cancel" : "Cancel"}
        </button>

        <div className="form-actions-right">
          {step > 1 && (
            <button type="button" className="btn-back" onClick={handleBack}>
              ← Back
            </button>
          )}

          {step < 3 && (
            <button type="button" className="btn-next" onClick={handleNext}>
              Next →
            </button>
          )}

          {step === 3 && (
            <>
              <button
                type="button"
                className="btn-draft"
                onClick={handleSaveDraft}
              >
                Save as Draft
              </button>

              <button
                type="button"
                className="btn-publish"
                onClick={handlePublish}
              >
                {isEdit ? "Save Changes" : "Publish Property"}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default PublishProperty;
