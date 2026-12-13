export const PROPERTY_PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='260' viewBox='0 0 400 260'%3E%3Crect width='400' height='260' fill='%23F1E7DA'/%3E%3Crect x='145' y='78' width='110' height='92' rx='12' fill='%23E8D4C4'/%3E%3Cpath d='M160 120L200 88L240 120V162H160V120Z' fill='%23B85C38' fill-opacity='0.75'/%3E%3Crect x='190' y='132' width='20' height='30' rx='3' fill='%23FFFDFC'/%3E%3C/svg%3E";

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
    const amount = Number(property.salePrice);
    return Number.isFinite(amount) && amount > 0
      ? `₹${amount.toLocaleString("en-IN")}`
      : "Price on request";
  }
  const rent = Number(property.rent);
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
