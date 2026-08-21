import { deriveMetrics } from "@adscenter/shared";
import type {
  AdsConnector,
  CanonicalAd,
  CanonicalAdGroup,
  CanonicalCampaign,
  CanonicalMetricRow,
  ConnectionHealth,
  ConnectorContext,
  ExternalAdAccount,
  MetricsSyncInput,
  SyncResult,
} from "./types";

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const ACCOUNTS: ExternalAdAccount[] = [
  { externalId: "act_demo_meta_kopi", name: "Kopi Senja — Meta", currency: "IDR", timezone: "Asia/Jakarta", status: "ACTIVE" },
  { externalId: "act_demo_google_kopi", name: "Kopi Senja — Google", currency: "IDR", timezone: "Asia/Jakarta", status: "ACTIVE" },
  { externalId: "act_demo_tiktok_kopi", name: "Kopi Senja — TikTok", currency: "IDR", timezone: "Asia/Jakarta", status: "ACTIVE" },
];

const CAMPAIGNS: Array<CanonicalCampaign & { account: string; platformBias: number }> = [
  { account: "act_demo_meta_kopi", platformBias: 1, externalId: "c_meta_prospect", name: "Meta • Prospecting — Kopi Cold Brew", objective: "OUTCOME_SALES", status: "ACTIVE", buyingType: "AUCTION", dailyBudget: 750000 },
  { account: "act_demo_meta_kopi", platformBias: 1, externalId: "c_meta_retarget", name: "Meta • Retargeting — Katalog 7D", objective: "OUTCOME_SALES", status: "ACTIVE", buyingType: "AUCTION", dailyBudget: 450000 },
  { account: "act_demo_meta_kopi", platformBias: 1, externalId: "c_meta_leads", name: "Meta • Leads — Reseller", objective: "OUTCOME_LEADS", status: "PAUSED", buyingType: "AUCTION", dailyBudget: 250000 },
  { account: "act_demo_google_kopi", platformBias: 0.85, externalId: "c_g_search_brand", name: "Google • Search Brand", objective: "SALES", status: "ACTIVE", dailyBudget: 500000 },
  { account: "act_demo_google_kopi", platformBias: 0.85, externalId: "c_g_pmax", name: "Google • PMax — Catalog", objective: "SALES", status: "ACTIVE", dailyBudget: 800000 },
  { account: "act_demo_google_kopi", platformBias: 0.85, externalId: "c_g_demand_gen", name: "Google • Demand Gen — YouTube", objective: "SALES", status: "ACTIVE", dailyBudget: 300000 },
  { account: "act_demo_tiktok_kopi", platformBias: 1.15, externalId: "c_tt_spark", name: "TikTok • Spark Ads — UGC", objective: "WEB_CONVERSIONS", status: "ACTIVE", dailyBudget: 600000 },
  { account: "act_demo_tiktok_kopi", platformBias: 1.15, externalId: "c_tt_asc", name: "TikTok • ASC — Broad", objective: "WEB_CONVERSIONS", status: "ACTIVE", dailyBudget: 900000 },
];

export class DemoAdsConnector implements AdsConnector {
  platform = "DEMO" as const;
  constructor(private ctx: ConnectorContext) {}

  async validateConnection(): Promise<ConnectionHealth> {
    return {
      ok: true,
      status: "HEALTHY",
      latencyMs: 12,
      checks: [
        { name: "credential", ok: true, detail: "Demo mode" },
        { name: "token", ok: true },
        { name: "account", ok: true },
        { name: "campaign", ok: true },
        { name: "report", ok: true },
      ],
    };
  }

  async listAccounts() {
    const only = this.ctx.metadata?.accountExternalId as string | undefined;
    if (only) return ACCOUNTS.filter((a) => a.externalId === only);
    return ACCOUNTS;
  }

  private campaignsFor(accountId: string) {
    return CAMPAIGNS.filter((c) => c.account === accountId);
  }

  async syncCampaigns(accountId: string) {
    const items = this.campaignsFor(accountId);
    return { items, result: ok(items.length) };
  }

  async syncAdGroups(accountId: string) {
    const items: CanonicalAdGroup[] = [];
    for (const c of this.campaignsFor(accountId)) {
      for (let i = 1; i <= 3; i++) {
        items.push({
          campaignExternalId: c.externalId,
          externalId: `${c.externalId}_ag_${i}`,
          name: `${c.name.split("•")[0]} Ad Set ${i}`,
          status: i === 3 && c.status !== "PAUSED" ? "ACTIVE" : c.status,
          optimizationGoal: c.objective,
          bidStrategy: "LOWEST_COST",
          budget: (c.dailyBudget || 0) / 3,
        });
      }
    }
    return { items, result: ok(items.length) };
  }

  async syncAds(accountId: string) {
    const { items: groups } = await this.syncAdGroups(accountId);
    const hooks = ["Diskon 30%", "Gratis Ongkir", "Rasa Baru Matcha", "Testimoni Barista"];
    const items: CanonicalAd[] = [];
    groups.forEach((g, gi) => {
      for (let i = 1; i <= 3; i++) {
        const hook = hooks[(gi + i) % hooks.length];
        items.push({
          adGroupExternalId: g.externalId,
          externalId: `${g.externalId}_ad_${i}`,
          name: `${hook} #${i}`,
          status: "ACTIVE",
          landingPageUrl: "https://kopisenja.id/cold-brew",
          creative: {
            externalId: `cr_${g.externalId}_${i}`,
            type: i === 1 ? "VIDEO" : "IMAGE",
            title: hook,
            body: `${hook} — kopi single origin Nusantara. Order hari ini.`,
            cta: "SHOP_NOW",
            thumbnailUrl: `https://picsum.photos/seed/${g.externalId}${i}/400/400`,
            destinationUrl: "https://kopisenja.id/cold-brew",
          },
        });
      }
    });
    return { items, result: ok(items.length) };
  }

  async syncCreatives() {
    return ok(30);
  }

  async syncMetrics(input: MetricsSyncInput) {
    const camps = this.campaignsFor(input.accountId);
    const { items: ads } = await this.syncAds(input.accountId);
    const { items: groups } = await this.syncAdGroups(input.accountId);
    const rows: CanonicalMetricRow[] = [];
    const from = new Date(input.from);
    const to = new Date(input.to);
    for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
      const date = d.toISOString().slice(0, 10);
      const dow = d.getUTCDay();
      const weekend = dow === 0 || dow === 6 ? 0.75 : 1;
      const trend = 1 + (d.getTime() - from.getTime()) / (1000 * 60 * 60 * 24) / 400;
      for (const c of camps) {
        const rng = mulberry32(hash(c.externalId + date));
        const fatigue = c.externalId.includes("retarget") ? 1.08 : 1;
        const spend = Math.round(c.dailyBudget! * weekend * trend * (0.82 + rng() * 0.35) * c.platformBias);
        const cpmIdr = 18000 + rng() * 22000;
        const impressions = Math.max(0, Math.round((spend / cpmIdr) * 1000));
        const ctrRate = (0.009 + rng() * 0.016) / fatigue;
        const clicks = Math.round(impressions * ctrRate);
        const cvr = c.objective?.includes("LEAD") ? 0.08 + rng() * 0.06 : 0.018 + rng() * 0.025;
        const conversions = Math.round(clicks * cvr * (c.status === "PAUSED" ? 0 : 1));
        const aov = 95000 + rng() * 55000;
        const conversionValue = c.objective?.includes("LEAD") ? 0 : conversions * aov;
        const reach = Math.round(impressions / (1.15 + rng() * 0.9));
        const row = deriveMetrics({
          spend,
          impressions,
          reach,
          clicks,
          linkClicks: Math.round(clicks * 0.85),
          conversions: c.objective?.includes("LEAD") ? Math.round(conversions * 1.4) : conversions,
          conversionValue: c.objective?.includes("LEAD") ? conversions * 0 : conversionValue,
          leads: c.objective?.includes("LEAD") ? conversions : Math.round(conversions * 0.2),
          purchases: c.objective?.includes("LEAD") ? 0 : conversions,
          videoViews: Math.round(impressions * (0.2 + rng() * 0.25)),
        });
        rows.push({
          ...row,
          entityType: "CAMPAIGN",
          entityExternalId: c.externalId,
          date,
          currency: "IDR",
          sourceTimezone: "Asia/Jakarta",
          raw: { demo: true },
        });
      }
      for (const g of groups) {
        const parent = rows.find((r) => r.entityExternalId === g.campaignExternalId && r.date === date);
        if (!parent?.spend) continue;
        const share = 1 / 3;
        rows.push({
          ...deriveMetrics({
            spend: (parent.spend || 0) * share,
            impressions: (parent.impressions || 0) * share,
            clicks: (parent.clicks || 0) * share,
            conversions: (parent.conversions || 0) * share,
            conversionValue: (parent.conversionValue || 0) * share,
          }),
          entityType: "AD_GROUP",
          entityExternalId: g.externalId,
          date,
          currency: "IDR",
        });
      }
      for (const ad of ads) {
        const parent = rows.find((r) => r.entityExternalId === ad.adGroupExternalId && r.date === date);
        if (!parent?.spend) continue;
        rows.push({
          ...deriveMetrics({
            spend: (parent.spend || 0) / 3,
            impressions: (parent.impressions || 0) / 3,
            clicks: (parent.clicks || 0) / 3,
            conversions: (parent.conversions || 0) / 3,
            conversionValue: (parent.conversionValue || 0) / 3,
          }),
          entityType: "AD",
          entityExternalId: ad.externalId,
          date,
          currency: "IDR",
        });
      }
    }
    return { items: rows, result: ok(rows.length) };
  }
}

function ok(n: number): SyncResult {
  return { received: n, inserted: n, updated: 0 };
}
