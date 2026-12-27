export function formatPrice(value) {
  const amount = Number(value ?? 0);
  return `$${(Number.isFinite(amount) ? amount : 0).toFixed(2)}`;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function normalizeRole(role) {
  if (role === "vendor" || role === "seller") return "seller";
  if (role === "admin") return "admin";
  return "customer";
}

export function roleLabel(role) {
  const normalized = normalizeRole(role);
  if (normalized === "seller") return "Seller";
  if (normalized === "admin") return "Admin";
  return "Customer";
}

export function isSellerRole(role) {
  return normalizeRole(role) === "seller";
}

export function dashboardPathForRole(role) {
  const normalized = normalizeRole(role);
  if (normalized === "admin") return "/dashboard/admin";
  if (normalized === "seller") return "/dashboard/seller";
  return "/dashboard/customer";
}
