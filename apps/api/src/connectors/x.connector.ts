import { deriveMetrics, microsToAmount } from "@adscenter/shared";
import { ConnectorError, type AdsConnector, type CanonicalMetricRow, type ConnectorContext } from "./types";
import { fetchJson } from "./http";

export class XAdsConnector implements AdsConnector {
  platform = "X" as const;
  constructor(private ctx: ConnectorContext) {}
  private h() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token X tidak ada");
    return { authorization: `Bearer ${this.ctx.accessToken}` };
  }
  async validateConnection() {
    try {
      const acc = await this.listAccounts();
      return { ok: acc.length > 0, status: "HEALTHY" as const, checks: [{ name: "accounts", ok: acc.length > 0 }] };
    } catch (e) {
      return { ok: false, status: "AUTH_REQUIRED" as const, checks: [{ name: "error", ok: false, detail: String(e) }] };
    }
  }
  async listAccounts() {
    const { data } = await fetchJson<{ data?: any[] }>("https://ads-api.x.com/12/accounts", { headers: this.h() });
    return (data.data || []).map((a: any) => ({
      externalId: a.id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone,
      status: a.deleted ? "DELETED" : "ACTIVE",
    }));
  }
  async syncCampaigns(accountId: string) {
    const { data } = await fetchJson<{ data?: any[] }>(`https://ads-api.x.com/12/accounts/${accountId}/campaigns`, { headers: this.h() });
    const items = (data.data || []).map((c: any) => ({
      externalId: c.id,
      name: c.name,
      objective: c.objective,
      status: c.entity_status,
      dailyBudget: c.daily_budget_amount_local_micro ? microsToAmount(c.daily_budget_amount_local_micro) : null,
      raw: c,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAdGroups(accountId: string) {
    const { data } = await fetchJson<{ data?: any[] }>(`https://ads-api.x.com/12/accounts/${accountId}/line_items`, { headers: this.h() });
    const items = (data.data || []).map((g: any) => ({
      campaignExternalId: g.campaign_id,
      externalId: g.id,
      name: g.name,
      status: g.entity_status,
      raw: g,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAds() {
    return { items: [], result: { received: 0, inserted: 0, updated: 0 } };
  }
  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }
  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const { data } = await fetchJson<{ data?: any[] }>(
      `https://ads-api.x.com/12/stats/accounts/${input.accountId}?entity=CAMPAIGN&granularity=DAY&start_time=${input.from.toISOString()}&end_time=${input.to.toISOString()}&metric_groups=ENGAGEMENT,BILLING`,
      { headers: this.h() },
    );
    const items: CanonicalMetricRow[] = [];
    for (const row of data.data || []) {
      items.push({
        ...deriveMetrics({
          spend: row.billed_charge_local_micro ? microsToAmount(row.billed_charge_local_micro) : null,
          impressions: row.impressions,
          clicks: row.clicks,
        }),
        entityType: "CAMPAIGN",
        entityExternalId: String(row.id),
        date: (row.start_time || input.from.toISOString()).slice(0, 10),
        raw: row,
      });
    }
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
}

export class PinterestConnector implements AdsConnector {
  platform = "PINTEREST" as const;
  constructor(private ctx: ConnectorContext) {}
  private h() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token Pinterest tidak ada");
    return { authorization: `Bearer ${this.ctx.accessToken}` };
  }
  async validateConnection() {
    try {
      const acc = await this.listAccounts();
      return { ok: acc.length > 0, status: "HEALTHY" as const, checks: [{ name: "ad_accounts", ok: acc.length > 0 }] };
    } catch (e) {
      return { ok: false, status: "FAILED" as const, checks: [{ name: "error", ok: false, detail: String(e) }] };
    }
  }
  async listAccounts() {
    const { data } = await fetchJson<{ items?: any[] }>("https://api.pinterest.com/v5/ad_accounts", { headers: this.h() });
    return (data.items || []).map((a: any) => ({
      externalId: a.id,
      name: a.name,
      currency: a.currency,
      timezone: a.country,
      status: "ACTIVE",
    }));
  }
  async syncCampaigns(accountId: string) {
    const { data } = await fetchJson<{ items?: any[] }>(`https://api.pinterest.com/v5/ad_accounts/${accountId}/campaigns`, { headers: this.h() });
    const items = (data.items || []).map((c: any) => ({
      externalId: c.id,
      name: c.name,
      objective: c.objective_type,
      status: c.status,
      dailyBudget: c.daily_spend_cap ? Number(c.daily_spend_cap) / 1_000_000 : null,
      raw: c,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAdGroups(accountId: string) {
    const { data } = await fetchJson<{ items?: any[] }>(`https://api.pinterest.com/v5/ad_accounts/${accountId}/ad_groups`, { headers: this.h() });
    const items = (data.items || []).map((g: any) => ({
      campaignExternalId: g.campaign_id,
      externalId: g.id,
      name: g.name,
      status: g.status,
      raw: g,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAds(accountId: string) {
    const { data } = await fetchJson<{ items?: any[] }>(`https://api.pinterest.com/v5/ad_accounts/${accountId}/ads`, { headers: this.h() });
    const items = (data.items || []).map((a: any) => ({
      adGroupExternalId: a.ad_group_id,
      externalId: a.id,
      name: a.name || a.id,
      status: a.status,
      landingPageUrl: a.destination_url,
      raw: a,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }
  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const { data } = await fetchJson<any[]>(
      `https://api.pinterest.com/v5/ad_accounts/${input.accountId}/campaigns/analytics?start_date=${input.from.toISOString().slice(0, 10)}&end_date=${input.to.toISOString().slice(0, 10)}&granularity=DAY&columns=SPEND_IN_DOLLAR,IMPRESSION_1,CLICKTHROUGH_1,TOTAL_CONVERSIONS,TOTAL_CONVERSION_VALUE`,
      { headers: this.h() },
    );
    const items: CanonicalMetricRow[] = (Array.isArray(data) ? data : []).flatMap((row: any) => {
      const days = row.daily_metrics || [row];
      return days.map((d: any) => ({
        ...deriveMetrics({
          spend: d.SPEND_IN_DOLLAR ?? d.spend_in_dollar,
          impressions: d.IMPRESSION_1 ?? d.impression_1,
          clicks: d.CLICKTHROUGH_1 ?? d.clickthrough_1,
          conversions: d.TOTAL_CONVERSIONS ?? d.total_conversions,
          conversionValue: d.TOTAL_CONVERSION_VALUE ?? d.total_conversion_value,
        }),
        entityType: "CAMPAIGN" as const,
        entityExternalId: String(row.CAMPAIGN_ID || row.campaign_id || row.id),
        date: String(d.DATE || d.date || input.from.toISOString().slice(0, 10)).slice(0, 10),
        raw: d,
      }));
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
}

export class SnapchatConnector implements AdsConnector {
  platform = "SNAPCHAT" as const;
  constructor(private ctx: ConnectorContext) {}
  private h() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token Snapchat tidak ada");
    return { authorization: `Bearer ${this.ctx.accessToken}` };
  }
  async validateConnection() {
    try {
      const acc = await this.listAccounts();
      return { ok: acc.length > 0, status: "HEALTHY" as const, checks: [{ name: "adaccounts", ok: acc.length > 0 }] };
    } catch (e) {
      return { ok: false, status: "FAILED" as const, checks: [{ name: "error", ok: false, detail: String(e) }] };
    }
  }
  async listAccounts() {
    const { data } = await fetchJson<{ adaccounts?: any[] }>("https://adsapi.snapchat.com/v1/me/adaccounts", { headers: this.h() });
    return (data.adaccounts || []).map((w: any) => {
      const a = w.adaccount || w;
      return { externalId: a.id, name: a.name, currency: a.currency, timezone: a.timezone, status: a.status };
    });
  }
  async syncCampaigns(accountId: string) {
    const { data } = await fetchJson<{ campaigns?: any[] }>(`https://adsapi.snapchat.com/v1/adaccounts/${accountId}/campaigns`, { headers: this.h() });
    const items = (data.campaigns || []).map((w: any) => {
      const c = w.campaign || w;
      return { externalId: c.id, name: c.name, objective: c.objective, status: c.status, dailyBudget: c.daily_budget_micro ? Number(c.daily_budget_micro) / 1_000_000 : null, raw: c };
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAdGroups(accountId: string) {
    const { data } = await fetchJson<{ adsquads?: any[] }>(`https://adsapi.snapchat.com/v1/adaccounts/${accountId}/adsquads`, { headers: this.h() });
    const items = (data.adsquads || []).map((w: any) => {
      const g = w.adsquad || w;
      return { campaignExternalId: g.campaign_id, externalId: g.id, name: g.name, status: g.status, raw: g };
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncAds(accountId: string) {
    const { data } = await fetchJson<{ ads?: any[] }>(`https://adsapi.snapchat.com/v1/adaccounts/${accountId}/ads`, { headers: this.h() });
    const items = (data.ads || []).map((w: any) => {
      const a = w.ad || w;
      return { adGroupExternalId: a.ad_squad_id, externalId: a.id, name: a.name, status: a.status, raw: a };
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }
  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const { data } = await fetchJson<{ timeseries_stats?: any[] }>(
      `https://adsapi.snapchat.com/v1/adaccounts/${input.accountId}/stats?granularity=DAY&start_time=${input.from.toISOString()}&end_time=${input.to.toISOString()}&fields=impressions,swipes,spend,conversion_purchases,conversion_purchases_value`,
      { headers: this.h() },
    );
    const items: CanonicalMetricRow[] = [];
    for (const block of data.timeseries_stats || []) {
      for (const point of block.timeseries || []) {
        const s = point.stats || {};
        items.push({
          ...deriveMetrics({
            spend: s.spend != null ? Number(s.spend) / 1_000_000 : null,
            impressions: s.impressions,
            clicks: s.swipes,
            conversions: s.conversion_purchases,
            conversionValue: s.conversion_purchases_value != null ? Number(s.conversion_purchases_value) / 1_000_000 : null,
          }),
          entityType: "ACCOUNT",
          entityExternalId: input.accountId,
          date: String(point.start_time || "").slice(0, 10),
          raw: s,
        });
      }
    }
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }
}
