export function cn(...a: Array<string | false | null | undefined>) {
  return a.filter(Boolean).join(" ");
}

export function idr(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function num(n?: number | null, d = 2) {
  if (n == null || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: d }).format(n);
}

export function pct(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function freshnessLabel(v?: string | null) {
  return v || "—";
}

export const PLATFORM_COLOR: Record<string, string> = {
  META: "#1877F2",
  GOOGLE: "#4285F4",
  TIKTOK: "#69C9D0",
  LINKEDIN: "#0A66C2",
  SHOPEE: "#EE4D2D",
  TIKTOK_SHOP: "#00F2EA",
  X: "#888",
  PINTEREST: "#E60023",
  SNAPCHAT: "#FFFC00",
  DEMO: "#c8f542",
};
