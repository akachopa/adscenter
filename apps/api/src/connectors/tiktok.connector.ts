import { deriveMetrics } from "@adscenter/shared";
import { ConnectorError, type AdsConnector, type CanonicalMetricRow, type ConnectorContext } from "./types";
import { fetchJson } from "./http";

function version() {
  return process.env.TIKTOK_API_VERSION || "v1.3";
}

function base() {
  return `https://business-api.tiktok.com/open_api/${version()}`;
}

export class TikTokConnector implements AdsConnector {
  platform = "TIKTOK" as const;
  constructor(private ctx: ConnectorContext) {}

  private headers() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token TikTok tidak ada");
    return { "Access-Token": this.ctx.accessToken, "Content-Type": "application/json" };
  }

  async validateConnection() {
    const start = Date.now();
    try {
      const acc = await this.listAccounts();
      return {
        ok: true,
        status: "HEALTHY" as const,
        checks: [{ name: "token", ok: true }, { name: "advertiser", ok: acc.length > 0, detail: String(acc.length) }],
        latencyMs: Date.now() - start,
      };
    } catch (e) {
      return { ok: false, status: "FAILED" as const, checks: [{ name: "error", ok: false, detail: String(e) }], latencyMs: Date.now() - start };
    }
  }

  async listAccounts() {
    const { data } = await fetchJson<{ data?: { list?: any[] } }>(`${base()}/oauth2/advertiser/get/`, {
      headers: this.headers(),
    });
    return (data.data?.list || []).map((a: any) => ({
      externalId: String(a.advertiser_id),
      name: a.advertiser_name,
      currency: a.currency,
      timezone: a.timezone,
      status: "ACTIVE",
    }));
  }

  async syncCampaigns(accountId: string) {
    const { data } = await fetchJson<{ data?: { list?: any[] } }>(`${base()}/campaign/get/`, {
      method: "GET",
      headers: this.headers(),
      // GET with query
    });
    const u = new URL(`${base()}/campaign/get/`);
    u.searchParams.set("advertiser_id", accountId);
    u.searchParams.set("page_size", "100");
    const res = await fetchJson<{ data?: { list?: any[] } }>(u.toString(), { headers: this.headers() });
    const items = (res.data.data?.list || data.data?.list || []).map((c: any) => ({
      externalId: String(c.campaign_id),
      name: c.campaign_name,
      objective: c.objective_type,
      status: c.operation_status || c.status,
      dailyBudget: c.budget != null ? Number(c.budget) : null,
      raw: c,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAdGroups(accountId: string) {
    const u = new URL(`${base()}/adgroup/get/`);
    u.searchParams.set("advertiser_id", accountId);
    u.searchParams.set("page_size", "100");
    const { data } = await fetchJson<{ data?: { list?: any[] } }>(u.toString(), { headers: this.headers() });
    const items = (data.data?.list || []).map((g: any) => ({
      campaignExternalId: String(g.campaign_id),
      externalId: String(g.adgroup_id),
      name: g.adgroup_name,
      status: g.operation_status || g.status,
      budget: g.budget != null ? Number(g.budget) : null,
      raw: g,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAds(accountId: string) {
    const u = new URL(`${base()}/ad/get/`);
    u.searchParams.set("advertiser_id", accountId);
    u.searchParams.set("page_size", "100");
    const { data } = await fetchJson<{ data?: { list?: any[] } }>(u.toString(), { headers: this.headers() });
    const items = (data.data?.list || []).map((a: any) => ({
      adGroupExternalId: String(a.adgroup_id),
      externalId: String(a.ad_id),
      name: a.ad_name,
      status: a.operation_status || a.status,
      landingPageUrl: a.landing_page_url,
      raw: a,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }

  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const { data } = await fetchJson<{ data?: { list?: any[] } }>(`${base()}/report/integrated/get/`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        advertiser_id: input.accountId,
        report_type: "BASIC",
        dimensions: ["campaign_id", "stat_time_day"],
        data_level: "AUCTION_CAMPAIGN",
        start_date: input.from.toISOString().slice(0, 10),
        end_date: input.to.toISOString().slice(0, 10),
        metrics: [
          "spend",
          "impressions",
          "clicks",
          "ctr",
          "cpc",
          "cpm",
          "conversion",
          "cost_per_conversion",
          "complete_payment",
          "total_complete_payment_rate",
          "video_play_actions",
        ],
        page_size: 1000,
      }),
    });
    const items: CanonicalMetricRow[] = (data.data?.list || []).map((r: any) => {
      const m = r.metrics || r;
      return {
        ...deriveMetrics({
          spend: m.spend != null ? Number(m.spend) : null,
          impressions: m.impressions != null ? Number(m.impressions) : null,
          clicks: m.clicks != null ? Number(m.clicks) : null,
          ctr: m.ctr != null ? Number(m.ctr) : null,
          cpc: m.cpc != null ? Number(m.cpc) : null,
          cpm: m.cpm != null ? Number(m.cpm) : null,
          conversions: m.conversion != null ? Number(m.conversion) : m.complete_payment != null ? Number(m.complete_payment) : null,
          cpa: m.cost_per_conversion != null ? Number(m.cost_per_conversion) : null,
          conversionValue: m.total_complete_payment_rate != null ? Number(m.total_complete_payment_rate) : null,
          videoViews: m.video_play_actions != null ? Number(m.video_play_actions) : null,
        }),
        entityType: "CAMPAIGN",
        entityExternalId: String(r.dimensions?.campaign_id || r.campaign_id),
        date: String(r.dimensions?.stat_time_day || r.stat_time_day).slice(0, 10),
        raw: m,
      };
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
}

export async function exchangeTikTokCode(code: string) {
  const { data } = await fetchJson<{ data?: { access_token: string; refresh_token?: string } }>(
    `https://business-api.tiktok.com/open_api/${version()}/oauth2/access_token/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        app_id: process.env.TIKTOK_APP_ID,
        secret: process.env.TIKTOK_APP_SECRET,
        auth_code: code,
      }),
    },
  );
  if (!data.data?.access_token) throw new ConnectorError("AUTH_EXPIRED", "Gagal tukar kode TikTok");
  return data.data;
}
