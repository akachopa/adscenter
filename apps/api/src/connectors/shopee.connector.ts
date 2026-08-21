import { ConnectorError, type AdsConnector, type ConnectorContext } from "./types";
import { fetchJson, hmacSha256Hex } from "./http";

export function shopeeSign(path: string, timestamp: number, accessToken?: string, shopId?: string) {
  const partnerId = process.env.SHOPEE_PARTNER_ID || "";
  const key = process.env.SHOPEE_PARTNER_KEY || "";
  const base = `${partnerId}${path}${timestamp}${accessToken || ""}${shopId || ""}`;
  return hmacSha256Hex(key, base);
}

export class ShopeeConnector implements AdsConnector {
  platform = "SHOPEE" as const;
  constructor(private ctx: ConnectorContext) {}

  private shop() {
    return String(this.ctx.metadata?.shopId || this.ctx.externalBusinessId || "");
  }

  async validateConnection() {
    if (!process.env.SHOPEE_PARTNER_ID) {
      return {
        ok: false,
        status: "FAILED" as const,
        checks: [{ name: "partner_config", ok: false, detail: "SHOPEE_PARTNER_ID belum diisi" }],
      };
    }
    try {
      const acc = await this.listAccounts();
      return {
        ok: true,
        status: "HEALTHY" as const,
        checks: [
          { name: "shop", ok: true },
          { name: "ams", ok: acc.length > 0, detail: "API tersedia, AMS bisa memerlukan eligibility" },
        ],
      };
    } catch (e) {
      return { ok: false, status: "DEGRADED" as const, checks: [{ name: "error", ok: false, detail: String(e) }] };
    }
  }

  async listAccounts() {
    const shopId = this.shop();
    if (!shopId) return [];
    return [{ externalId: shopId, name: `Shopee Shop ${shopId}`, currency: "IDR", timezone: "Asia/Jakarta", status: "ACTIVE" }];
  }

  async syncCampaigns(accountId: string) {
    const ts = Math.floor(Date.now() / 1000);
    const path = "/api/v2/ads/get_product_campaign_id_list";
    const sign = shopeeSign(path, ts, this.ctx.accessToken, accountId);
    try {
      const { data } = await fetchJson<{ response?: { campaign_list?: any[] } }>(
        `https://partner.shopeemobile.com${path}?partner_id=${process.env.SHOPEE_PARTNER_ID}&timestamp=${ts}&sign=${sign}&shop_id=${accountId}&access_token=${this.ctx.accessToken}`,
      );
      const items = (data.response?.campaign_list || []).map((c: any) => ({
        externalId: String(c.campaign_id),
        name: c.campaign_name || `Campaign ${c.campaign_id}`,
        status: c.campaign_status || "ACTIVE",
        raw: c,
      }));
      return { items, result: { received: items.length, inserted: items.length, updated: 0 } };
    } catch (e) {
      throw new ConnectorError("PARTNER_REQUIRED", `AMS tidak tersedia: ${String(e).slice(0, 200)}`);
    }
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
  async syncMetrics() {
    return { items: [], result: { received: 0, inserted: 0, updated: 0, errorCode: "PARTNER_REQUIRED" as const, errorMessage: "Gunakan CSV jika AMS belum eligible" } };
  }
}
