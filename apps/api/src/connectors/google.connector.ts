import { deriveMetrics, microsToAmount } from "@adscenter/shared";
import { ConnectorError, type AdsConnector, type CanonicalMetricRow, type ConnectorContext, type ExternalAdAccount } from "./types";
import { fetchJson } from "./http";

function version() {
  return process.env.GOOGLE_ADS_API_VERSION || "v21";
}

export class GoogleAdsConnector implements AdsConnector {
  platform = "GOOGLE" as const;
  constructor(private ctx: ConnectorContext) {}

  private headers() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token Google tidak ada");
    const login = (this.ctx.metadata?.loginCustomerId as string) || "";
    return {
      authorization: `Bearer ${this.ctx.accessToken}`,
      "developer-token": process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
      ...(login ? { "login-customer-id": login.replace(/-/g, "") } : {}),
      "content-type": "application/json",
    };
  }

  private async search(customerId: string, query: string) {
    const id = customerId.replace(/-/g, "");
    const { data } = await fetchJson<{ results?: any[] }>(
      `https://googleads.googleapis.com/${version()}/customers/${id}/googleAds:search`,
      { method: "POST", headers: this.headers(), body: JSON.stringify({ query }) },
    );
    return data.results || [];
  }

  async validateConnection() {
    const start = Date.now();
    try {
      const acc = await this.listAccounts();
      return {
        ok: acc.length > 0,
        status: "HEALTHY" as const,
        checks: [
          { name: "oauth", ok: true },
          { name: "developer_token", ok: Boolean(process.env.GOOGLE_ADS_DEVELOPER_TOKEN) },
          { name: "customers", ok: acc.length > 0, detail: String(acc.length) },
        ],
        latencyMs: Date.now() - start,
      };
    } catch (e) {
      return {
        ok: false,
        status: "FAILED" as const,
        checks: [{ name: "error", ok: false, detail: String(e) }],
        latencyMs: Date.now() - start,
      };
    }
  }

  async listAccounts() {
    const { data } = await fetchJson<{ resourceNames?: string[] }>(
      `https://googleads.googleapis.com/${version()}/customers:listAccessibleCustomers`,
      { method: "GET", headers: this.headers() },
    );
    const ids = (data.resourceNames || []).map((r) => r.split("/")[1]);
    const out: ExternalAdAccount[] = [];
    for (const id of ids) {
      try {
        const rows = await this.search(id, "SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone FROM customer LIMIT 1");
        const c = rows[0]?.customer;
        out.push({
          externalId: id,
          name: c?.descriptiveName || `Google ${id}`,
          currency: c?.currencyCode,
          timezone: c?.timeZone,
          status: "ACTIVE",
        });
      } catch {
        out.push({ externalId: id, name: `Google ${id}`, status: "ACTIVE" });
      }
    }
    return out;
  }

  async syncCampaigns(accountId: string) {
    const rows = await this.search(
      accountId,
      `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign_budget.amount_micros, campaign.start_date, campaign.end_date FROM campaign ORDER BY campaign.id`,
    );
    const items = rows.map((r) => ({
      externalId: String(r.campaign.id),
      name: r.campaign.name,
      objective: r.campaign.advertisingChannelType,
      status: r.campaign.status,
      dailyBudget: microsToAmount(r.campaignBudget?.amountMicros),
      startAt: r.campaign.startDate ? new Date(r.campaign.startDate) : null,
      endAt: r.campaign.endDate ? new Date(r.campaign.endDate) : null,
      raw: r,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAdGroups(accountId: string) {
    const rows = await this.search(
      accountId,
      `SELECT ad_group.id, ad_group.name, ad_group.status, campaign.id FROM ad_group`,
    );
    const items = rows.map((r) => ({
      campaignExternalId: String(r.campaign.id),
      externalId: String(r.adGroup.id),
      name: r.adGroup.name,
      status: r.adGroup.status,
      raw: r,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAds(accountId: string) {
    const rows = await this.search(
      accountId,
      `SELECT ad_group_ad.ad.id, ad_group_ad.ad.name, ad_group_ad.status, ad_group.id, ad_group_ad.ad.final_urls FROM ad_group_ad LIMIT 500`,
    );
    const items = rows.map((r) => ({
      adGroupExternalId: String(r.adGroup.id),
      externalId: String(r.adGroupAd.ad.id),
      name: r.adGroupAd.ad.name || `Ad ${r.adGroupAd.ad.id}`,
      status: r.adGroupAd.status,
      landingPageUrl: r.adGroupAd.ad.finalUrls?.[0],
      raw: r,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }

  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const from = input.from.toISOString().slice(0, 10);
    const to = input.to.toISOString().slice(0, 10);
    const rows = await this.search(
      input.accountId,
      `SELECT campaign.id, segments.date, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value, metrics.video_views FROM campaign WHERE segments.date BETWEEN '${from}' AND '${to}'`,
    );
    const items: CanonicalMetricRow[] = rows.map((r) => ({
      ...deriveMetrics({
        spend: microsToAmount(r.metrics?.costMicros) ?? null,
        impressions: r.metrics?.impressions != null ? Number(r.metrics.impressions) : null,
        clicks: r.metrics?.clicks != null ? Number(r.metrics.clicks) : null,
        conversions: r.metrics?.conversions != null ? Number(r.metrics.conversions) : null,
        conversionValue: r.metrics?.conversionsValue != null ? Number(r.metrics.conversionsValue) : null,
        videoViews: r.metrics?.videoViews != null ? Number(r.metrics.videoViews) : null,
      }),
      entityType: "CAMPAIGN",
      entityExternalId: String(r.campaign.id),
      date: r.segments.date,
      raw: r.metrics,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async refreshAuth() {
    if (!this.ctx.refreshToken) throw new ConnectorError("AUTH_EXPIRED", "Refresh token Google tidak ada");
    const body = new URLSearchParams({
      client_id: process.env.GOOGLE_ADS_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET || "",
      refresh_token: this.ctx.refreshToken,
      grant_type: "refresh_token",
    });
    const { data } = await fetchJson<{ access_token: string; expires_in: number }>("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
    return { accessToken: data.access_token, expiresAt: new Date(Date.now() + data.expires_in * 1000) };
  }
}

export async function exchangeGoogleCode(code: string) {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_ADS_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET || "",
    redirect_uri: process.env.GOOGLE_ADS_REDIRECT_URI || "",
    grant_type: "authorization_code",
  });
  const { data } = await fetchJson<{ access_token: string; refresh_token?: string; expires_in: number }>(
    "https://oauth2.googleapis.com/token",
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
  );
  return data;
}
