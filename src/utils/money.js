export function toKobo(naira) {
  const n = typeof naira === "string" ? Number(naira.replace(/[₦,\s]/g, "")) : naira;
  return Math.round(n * 100);
}

export function toNaira(kobo) {
  return (Number(kobo) || 0) / 100;
}

export function formatNaira(kobo, { decimals = true } = {}) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(toNaira(kobo));
}

// Decimals only when there are real kobo: 85000000 -> "₦850,000"
export function formatNairaSmart(kobo) {
  return formatNaira(kobo, { decimals: Number(kobo) % 100 !== 0 });
}

// 6500000 -> "₦65K" (chart axis)
export function formatNairaCompact(kobo) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(toNaira(kobo));
}