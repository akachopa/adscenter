import { deriveMetrics } from "@adscenter/shared";
import { ConnectorError, type AdsConnector, type CanonicalMetricRow, type ConnectorContext } from "./types";
import { fetchJson } from "./http";

function ver() {
  return process.env.LINKEDIN_API_VERSION || "202608";
}

export class LinkedInConnector implements AdsConnector {
  platform = "LINKEDIN" as const;
  constructor(private ctx: ConnectorContext) {}
  private h() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token LinkedIn tidak ada");
    return {
      authorization: `Bearer ${this.ctx.accessToken}`,
      "Linkedin-Version": ver(),
      "X-Restli-Protocol-Version": "2.0.0",
    };
  }
  async validateConnection() {
    try {
      const acc = await this.listAccounts();
      return { ok: acc.length > 0, status: "HEALTHY" as const, checks: [{ name: "adAccounts", ok: acc.length > 0 }] };
    } catch (e) {
      return { ok: false, status: "FAILED" as const, checks: [{ name: "error", ok: false, detail: String(e) }] };
    }
  }
  async listAccounts() {
    const { data } = await fetchJson<{ elements?: any[] }>("https://api.linkedin.com/rest/adAccounts?q=search&search=(status:(values:List(ACTIVE)))", {
      headers: this.h(),
    });
    return (data.elements || []).map((a) => ({
      externalId: String(a.id),
      name: a.name,
      currency: a.currency,
      status: a.status,
    }));
  }
  async syncCampaigns(accountId: string) {
    const { data } = await fetchJson<{ elements?: any[] }>(
      `https://api.linkedin.com/rest/adCampaigns?q=search&search=(account:(values:List(urn%3Ali%3AsponsoredAccount%3A${accountId})))`,
      { headers: this.h() },
    );
    const items = (data.elements || []).map((c) => ({
      externalId: String(c.id),
      name: c.name,
      objective: c.objectiveType,
      status: c.status,
      dailyBudget: c.dailyBudget?.amount ? Number(c.dailyBudget.amount) / 1_000_000 : null,
      raw: c,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAdGroups() {
    return { items: [], result: { received: 0, inserted: 0, updated: 0 } };
  }
  async syncAds() {
    return { items: [], result: { received: 0, inserted: 0, updated: 0 } };
  }
  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }
  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const { data } = await fetchJson<{ elements?: any[] }>(
      `https://api.linkedin.com/rest/adAnalytics?q=analytics&pivot=CAMPAIGN&timeGranularity=DAILY&dateRange=(start:(year:${input.from.getUTCFullYear()},month:${input.from.getUTCMonth() + 1},day:${input.from.getUTCDate()}),end:(year:${input.to.getUTCFullYear()},month:${input.to.getUTCMonth() + 1},day:${input.to.getUTCDate()}))&accounts=List(urn%3Ali%3AsponsoredAccount%3A${input.accountId})&fields=impressions,clicks,costInLocalCurrency,externalWebsiteConversions,pivotValues,dateRange`,
      { headers: this.h() },
    );
    const items: CanonicalMetricRow[] = (data.elements || []).map((r) => ({
      ...deriveMetrics({
        spend: r.costInLocalCurrency != null ? Number(r.costInLocalCurrency) : null,
        impressions: r.impressions != null ? Number(r.impressions) : null,
        clicks: r.clicks != null ? Number(r.clicks) : null,
        conversions: r.externalWebsiteConversions != null ? Number(r.externalWebsiteConversions) : null,
      }),
      entityType: "CAMPAIGN",
      entityExternalId: String(r.pivotValues?.[0] || "").split(":").pop() || "unknown",
      date: `${r.dateRange?.start?.year}-${String(r.dateRange?.start?.month).padStart(2, "0")}-${String(r.dateRange?.start?.day).padStart(2, "0")}`,
      raw: r,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
}

export async function exchangeLinkedInCode(code: string) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: process.env.LINKEDIN_CLIENT_ID || "",
    client_secret: process.env.LINKEDIN_CLIENT_SECRET || "",
    redirect_uri: process.env.LINKEDIN_REDIRECT_URI || "",
  });
  const { data } = await fetchJson<{ access_token: string; expires_in: number; refresh_token?: string }>(
    "https://www.linkedin.com/oauth/v2/accessToken",
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
  );
  return data;
}
