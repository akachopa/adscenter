import { deriveMetrics } from "@adscenter/shared";
import { ConnectorError, type AdsConnector, type ConnectorContext, type CanonicalMetricRow } from "./types";
import { fetchJson } from "./http";

function version() {
  return process.env.META_GRAPH_API_VERSION || "v21.0";
}

function graph(path: string, token: string, params: Record<string, string> = {}) {
  const u = new URL(`https://graph.facebook.com/${version()}${path}`);
  u.searchParams.set("access_token", token);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.toString();
}

export class MetaConnector implements AdsConnector {
  platform = "META" as const;
  constructor(private ctx: ConnectorContext) {}

  private token() {
    if (!this.ctx.accessToken) throw new ConnectorError("AUTH_EXPIRED", "Token Meta tidak ada");
    return this.ctx.accessToken;
  }

  async validateConnection() {
    const start = Date.now();
    const checks: Array<{ name: string; ok: boolean; detail?: string }> = [];
    try {
      const { data } = await fetchJson<{ id: string; name?: string }>(graph("/me", this.token(), { fields: "id,name" }));
      checks.push({ name: "token", ok: true, detail: data.id });
      const acc = await this.listAccounts();
      checks.push({ name: "ad_account", ok: acc.length > 0, detail: `${acc.length} akun` });
      if (acc[0]) {
        const camps = await fetchJson<{ data: unknown[] }>(
          graph(`/act_${acc[0].externalId.replace(/^act_/, "")}/campaigns`, this.token(), { limit: "1" }),
        );
        checks.push({ name: "campaign", ok: true, detail: `${camps.data.data?.length || 0}` });
      }
      return { ok: checks.every((c) => c.ok), status: "HEALTHY" as const, checks, latencyMs: Date.now() - start };
    } catch (e) {
      checks.push({ name: "error", ok: false, detail: String(e) });
      return { ok: false, status: "FAILED" as const, checks, latencyMs: Date.now() - start };
    }
  }

  async listAccounts() {
    const { data } = await fetchJson<{ data: Array<{ id: string; name: string; currency?: string; timezone_name?: string; account_status?: number }> }>(
      graph("/me/adaccounts", this.token(), { fields: "id,name,currency,timezone_name,account_status", limit: "100" }),
    );
    return (data.data || []).map((a) => ({
      externalId: a.id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone_name,
      status: a.account_status === 1 ? "ACTIVE" : "DISABLED",
    }));
  }

  async syncCampaigns(accountId: string) {
    const id = accountId.startsWith("act_") ? accountId : `act_${accountId}`;
    const { data } = await fetchJson<{ data: any[] }>(
      graph(`/${id}/campaigns`, this.token(), {
        fields: "id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time,buying_type",
        limit: "200",
      }),
    );
    const items = (data.data || []).map((c) => ({
      externalId: String(c.id),
      name: c.name,
      objective: c.objective,
      status: c.status,
      buyingType: c.buying_type,
      dailyBudget: c.daily_budget ? Number(c.daily_budget) / 100 : null,
      lifetimeBudget: c.lifetime_budget ? Number(c.lifetime_budget) / 100 : null,
      startAt: c.start_time ? new Date(c.start_time) : null,
      endAt: c.stop_time ? new Date(c.stop_time) : null,
      raw: c,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAdGroups(accountId: string) {
    const id = accountId.startsWith("act_") ? accountId : `act_${accountId}`;
    const { data } = await fetchJson<{ data: any[] }>(
      graph(`/${id}/adsets`, this.token(), {
        fields: "id,name,status,campaign_id,optimization_goal,daily_budget,billing_event",
        limit: "200",
      }),
    );
    const items = (data.data || []).map((g) => ({
      campaignExternalId: String(g.campaign_id),
      externalId: String(g.id),
      name: g.name,
      status: g.status,
      optimizationGoal: g.optimization_goal,
      budget: g.daily_budget ? Number(g.daily_budget) / 100 : null,
      raw: g,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncAds(accountId: string) {
    const id = accountId.startsWith("act_") ? accountId : `act_${accountId}`;
    const { data } = await fetchJson<{ data: any[] }>(
      graph(`/${id}/ads`, this.token(), {
        fields: "id,name,status,adset_id,creative{id,title,body,thumbnail_url,object_story_spec}",
        limit: "200",
      }),
    );
    const items = (data.data || []).map((a) => ({
      adGroupExternalId: String(a.adset_id),
      externalId: String(a.id),
      name: a.name,
      status: a.status,
      creative: a.creative
        ? {
            externalId: String(a.creative.id),
            title: a.creative.title,
            body: a.creative.body,
            thumbnailUrl: a.creative.thumbnail_url,
          }
        : undefined,
      raw: a,
    }));
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async syncCreatives() {
    return { received: 0, inserted: 0, updated: 0 };
  }

  async syncMetrics(input: { accountId: string; from: Date; to: Date }) {
    const id = input.accountId.startsWith("act_") ? input.accountId : `act_${input.accountId}`;
    const { data } = await fetchJson<{ data: any[] }>(
      graph(`/${id}/insights`, this.token(), {
        level: "campaign",
        time_increment: "1",
        time_range: JSON.stringify({
          since: input.from.toISOString().slice(0, 10),
          until: input.to.toISOString().slice(0, 10),
        }),
        fields:
          "campaign_id,date_start,impressions,reach,frequency,clicks,inline_link_clicks,spend,cpm,cpc,ctr,actions,action_values,purchase_roas",
        limit: "500",
      }),
    );
    const items: CanonicalMetricRow[] = (data.data || []).map((r) => {
      const actions: Array<{ action_type: string; value: string }> = r.actions || [];
      const values: Array<{ action_type: string; value: string }> = r.action_values || [];
      const pick = (arr: typeof actions, keys: string[]) => {
        const hit = arr.find((a) => keys.includes(a.action_type));
        return hit ? Number(hit.value) : null;
      };
      const conversions = pick(actions, ["purchase", "omni_purchase", "offsite_conversion.fb_pixel_purchase", "lead"]);
      const conversionValue = pick(values, ["purchase", "omni_purchase", "offsite_conversion.fb_pixel_purchase"]);
      const roasArr = r.purchase_roas as Array<{ value: string }> | undefined;
      return {
        ...deriveMetrics({
          spend: r.spend != null ? Number(r.spend) : null,
          impressions: r.impressions != null ? Number(r.impressions) : null,
          reach: r.reach != null ? Number(r.reach) : null,
          frequency: r.frequency != null ? Number(r.frequency) : null,
          clicks: r.clicks != null ? Number(r.clicks) : null,
          linkClicks: r.inline_link_clicks != null ? Number(r.inline_link_clicks) : null,
          ctr: r.ctr != null ? Number(r.ctr) : null,
          cpc: r.cpc != null ? Number(r.cpc) : null,
          cpm: r.cpm != null ? Number(r.cpm) : null,
          conversions,
          conversionValue,
          purchases: pick(actions, ["purchase", "omni_purchase"]),
          leads: pick(actions, ["lead", "omni_lead"]),
          roas: roasArr?.[0] ? Number(roasArr[0].value) : null,
        }),
        entityType: "CAMPAIGN",
        entityExternalId: String(r.campaign_id),
        date: r.date_start,
        raw: r,
      };
    });
    return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
  }

  async refreshAuth() {
    if (!this.ctx.accessToken || !process.env.META_APP_ID || !process.env.META_APP_SECRET) {
      throw new ConnectorError("AUTH_EXPIRED", "Tidak bisa refresh token Meta");
    }
    const { data } = await fetchJson<{ access_token: string; expires_in?: number }>(
      graph("/oauth/access_token", this.ctx.accessToken, {
        grant_type: "fb_exchange_token",
        client_id: process.env.META_APP_ID,
        client_secret: process.env.META_APP_SECRET,
        fb_exchange_token: this.ctx.accessToken,
      }),
    );
    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : undefined,
    };
  }
}

export async function exchangeMetaCode(code: string) {
  const v = version();
  const u = new URL(`https://graph.facebook.com/${v}/oauth/access_token`);
  u.searchParams.set("client_id", process.env.META_APP_ID || "");
  u.searchParams.set("client_secret", process.env.META_APP_SECRET || "");
  u.searchParams.set("redirect_uri", process.env.META_REDIRECT_URI || "");
  u.searchParams.set("code", code);
  const { data } = await fetchJson<{ access_token: string; expires_in?: number }>(u.toString());
  return data;
}
