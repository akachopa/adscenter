import { ConnectorError, type ConnectorContext, type PublicAd, type PublicAdsConnector, type SearchAdsInput, type SearchAdvertiserInput } from "../types";
import { fetchJson } from "../http";

export class MetaPublicConnector implements PublicAdsConnector {
  platform = "META" as const;
  constructor(private ctx: ConnectorContext) {}
  async searchAdvertisers(input: { query: string }) {
    if (!this.ctx.accessToken) throw new ConnectorError("PERMISSION_MISSING", "Token Ad Library diperlukan");
    const v = process.env.META_GRAPH_API_VERSION || "v21.0";
    const u = new URL(`https://graph.facebook.com/${v}/ads_archive`);
    u.searchParams.set("search_terms", input.query);
    u.searchParams.set("ad_reached_countries", "ID");
    u.searchParams.set("ad_type", "ALL");
    u.searchParams.set("fields", "page_id,page_name");
    u.searchParams.set("access_token", this.ctx.accessToken);
    const { data } = await fetchJson<{ data?: any[] }>(u.toString());
    const uniq = new Map<string, { name: string; externalId: string }>();
    for (const a of data.data || []) {
      if (a.page_id) uniq.set(a.page_id, { name: a.page_name, externalId: a.page_id });
    }
    return [...uniq.values()];
  }
  async searchAds(input: { advertiserId?: string; keyword?: string; country?: string }) {
    if (!this.ctx.accessToken) throw new ConnectorError("PERMISSION_MISSING", "Token Ad Library diperlukan");
    const v = process.env.META_GRAPH_API_VERSION || "v21.0";
    const u = new URL(`https://graph.facebook.com/${v}/ads_archive`);
    if (input.keyword) u.searchParams.set("search_terms", input.keyword);
    if (input.advertiserId) u.searchParams.set("search_page_ids", JSON.stringify([input.advertiserId]));
    u.searchParams.set("ad_reached_countries", input.country || "ID");
    u.searchParams.set("ad_active_status", "ALL");
    u.searchParams.set(
      "fields",
      "id,ad_creation_time,ad_creative_body,ad_creative_link_title,ad_snapshot_url,page_name,ad_delivery_start_time,ad_delivery_stop_time,publisher_platforms",
    );
    u.searchParams.set("access_token", this.ctx.accessToken);
    const { data } = await fetchJson<{ data?: any[] }>(u.toString());
    return (data.data || []).map(
      (a): PublicAd => ({
        externalId: a.id,
        advertiserName: a.page_name,
        title: a.ad_creative_link_title,
        body: a.ad_creative_body,
        snapshotUrl: a.ad_snapshot_url,
        startAt: a.ad_delivery_start_time,
        endAt: a.ad_delivery_stop_time,
        metadata: { publisher_platforms: a.publisher_platforms, ad_creation_time: a.ad_creation_time },
      }),
    );
  }
  async getAdDetails(id: string) {
    const ads = await this.searchAds({ keyword: id });
    return ads[0] || null;
  }
}

export class GooglePublicConnector implements PublicAdsConnector {
  platform = "GOOGLE" as const;
  constructor(_ctx: ConnectorContext) {}
  async searchAdvertisers(_input: SearchAdvertiserInput): Promise<{ name: string; externalId: string }[]> {
    throw new ConnectorError("REGION_UNSUPPORTED", "Google Ads Transparency API utamanya untuk iklan EEA, bukan janji coverage Indonesia");
  }
  async searchAds(_input: SearchAdsInput): Promise<PublicAd[]> {
    throw new ConnectorError("REGION_UNSUPPORTED", "Google competitor ads REGION_LIMITED (EEA)");
  }
  async getAdDetails() {
    return null;
  }
}

export class TikTokPublicConnector implements PublicAdsConnector {
  platform = "TIKTOK" as const;
  constructor(_ctx: ConnectorContext) {}
  async searchAdvertisers(_input: SearchAdvertiserInput): Promise<{ name: string; externalId: string }[]> {
    throw new ConnectorError("REGION_UNSUPPORTED", "TikTok Commercial Content API saat ini berfokus pada data iklan EU/EEA");
  }
  async searchAds(input: SearchAdsInput): Promise<PublicAd[]> {
    const c = (input.country || "").toUpperCase();
    if (c && !["EU", "EEA", "DE", "FR", "NL", "IT", "ES"].includes(c)) {
      throw new ConnectorError("REGION_UNSUPPORTED", "Competitor TikTok Indonesia tidak otomatis tersedia");
    }
    throw new ConnectorError("REGION_UNSUPPORTED", "Commercial Content API region-limited");
  }
  async getAdDetails() {
    return null;
  }
}

export class LinkedInPublicConnector implements PublicAdsConnector {
  platform = "LINKEDIN" as const;
  constructor(_ctx: ConnectorContext) {}
  async searchAdvertisers(_input: SearchAdvertiserInput): Promise<{ name: string; externalId: string }[]> {
    throw new ConnectorError("PERMISSION_MISSING", "LinkedIn Ad Library API membutuhkan approval terpisah. Gunakan https://www.linkedin.com/ad-library/");
  }
  async searchAds(_input: SearchAdsInput): Promise<PublicAd[]> {
    throw new ConnectorError("PERMISSION_MISSING", "Competitor LinkedIn: APPROVAL_REQUIRED");
  }
  async getAdDetails() {
    return null;
  }
}

export class SnapPublicConnector implements PublicAdsConnector {
  platform = "SNAPCHAT" as const;
  constructor(private ctx: ConnectorContext) {}
  async searchAdvertisers(_input: SearchAdvertiserInput): Promise<{ name: string; externalId: string }[]> {
    throw new ConnectorError("REGION_UNSUPPORTED", "Snap Ads Gallery berfokus pada iklan yang delivered di EU 12 bulan terakhir");
  }
  async searchAds(input: SearchAdsInput): Promise<PublicAd[]> {
    if ((input.country || "ID") !== "EU") {
      throw new ConnectorError("REGION_UNSUPPORTED", "Snap Ads Gallery API coverage EU-limited");
    }
    const { data } = await fetchJson<{ ads?: any[] }>("https://adsapi.snapchat.com/v1/adsgallery/ads", {
      headers: this.ctx.accessToken ? { authorization: `Bearer ${this.ctx.accessToken}` } : {},
    });
    return (data.ads || []).map(
      (a: any): PublicAd => ({
        externalId: a.id,
        advertiserName: a.advertiser_name,
        startAt: a.start_time,
        endAt: a.end_time,
        creativeUrl: a.preview_url,
        country: "EU",
      }),
    );
  }
  async getAdDetails(id: string) {
    const ads = await this.searchAds({ country: "EU" });
    return ads.find((a) => a.externalId === id) || null;
  }
}
