import { FALLBACK_PROPERTY_IMAGE } from "../../store/sharedProperties";

export const PROPERTY_PLACEHOLDER_IMAGE = FALLBACK_PROPERTY_IMAGE;

export const PROPERTY_STATUSES = ["Published", "Pending", "Draft"];

export function getStatusSlug(status) {
  const normalized = String(status || "Draft").trim().toLowerCase();
  if (normalized === "published" || normalized === "pending" || normalized === "draft") {
    return normalized;
  }
  return "draft";
}

export function formatPropertyPrice(property) {
  if (!property) return "—";
  if (property.listingType === "sale") {
    const amount = Number(property.salePrice ?? property.price);
    return Number.isFinite(amount) && amount > 0
      ? `₹${amount.toLocaleString("en-IN")}`
      : "Price on request";
  }
  const rent = Number(property.rent ?? property.price);
  return Number.isFinite(rent) && rent > 0
    ? `₹${rent.toLocaleString("en-IN")}/mo`
    : "Rent on request";
}

export function formatPropertyLocation(property) {
  if (!property) return "Location not specified";
  const joined = [property.location, property.city].filter(Boolean).join(", ");
  return joined || "Location not specified";
}

export function getPropertyImages(property) {
  if (!property) return [];
  const list = [];
  if (Array.isArray(property.images)) {
    property.images.forEach((src) => {
      if (src && !list.includes(src)) list.push(src);
    });
  }
  if (property.image && !list.includes(property.image)) {
    list.unshift(property.image);
  }
  return list;
}

export function formatShortDate(isoOrDate) {
  if (!isoOrDate) return "Recently";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return String(isoOrDate);
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
