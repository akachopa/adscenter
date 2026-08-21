export interface CanonicalMetrics {
  spend?: number | null;
  impressions?: number | null;
  reach?: number | null;
  frequency?: number | null;
  clicks?: number | null;
  linkClicks?: number | null;
  ctr?: number | null;
  cpc?: number | null;
  cpm?: number | null;
  conversions?: number | null;
  conversionValue?: number | null;
  leads?: number | null;
  purchases?: number | null;
  cpa?: number | null;
  roas?: number | null;
  videoViews?: number | null;
}

export function safeDiv(num?: number | null, den?: number | null): number | null {
  if (num == null || den == null || den === 0) return null;
  return num / den;
}

export function deriveMetrics(m: CanonicalMetrics): CanonicalMetrics {
  const ctr =
    m.ctr ??
    (m.clicks != null && m.impressions
      ? (m.clicks / m.impressions) * 100
      : null);
  const cpc = m.cpc ?? safeDiv(m.spend, m.clicks);
  const cpm =
    m.cpm ??
    (m.spend != null && m.impressions
      ? (m.spend / m.impressions) * 1000
      : null);
  const cpa = m.cpa ?? safeDiv(m.spend, m.conversions);
  const roas = m.roas ?? safeDiv(m.conversionValue, m.spend);
  const frequency = m.frequency ?? safeDiv(m.impressions, m.reach);
  return { ...m, ctr, cpc, cpm, cpa, roas, frequency };
}

export function microsToAmount(micros: number | string | null | undefined) {
  if (micros == null) return null;
  const n = typeof micros === "string" ? Number(micros) : micros;
  if (!Number.isFinite(n)) return null;
  return n / 1_000_000;
}

export function sumMetrics(rows: CanonicalMetrics[]): CanonicalMetrics {
  const acc: CanonicalMetrics = {};
  const keys: (keyof CanonicalMetrics)[] = [
    "spend",
    "impressions",
    "reach",
    "clicks",
    "linkClicks",
    "conversions",
    "conversionValue",
    "leads",
    "purchases",
    "videoViews",
  ];
  for (const row of rows) {
    for (const k of keys) {
      const v = row[k];
      if (v == null) continue;
      acc[k] = (acc[k] ?? 0) + v;
    }
  }
  return deriveMetrics(acc);
}
