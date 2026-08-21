import { ConnectorError, type AdsConnector, type ConnectorContext } from "./types";

export class TikTokShopConnector implements AdsConnector {
  platform = "TIKTOK_SHOP" as const;
  constructor(private ctx: ConnectorContext) {}

  async validateConnection() {
    const ads = process.env.TIKTOK_SHOP_ADS_ENABLED === "true";
    return {
      ok: Boolean(this.ctx.accessToken),
      status: ads ? ("HEALTHY" as const) : ("DEGRADED" as const),
      checks: [
        { name: "partner_auth", ok: Boolean(this.ctx.accessToken) },
        { name: "legacy_tokopedia", ok: true, detail: "Legacy Open API tidak digunakan" },
        { name: "ads_module", ok: ads, detail: ads ? "enabled" : "TIKTOK_SHOP_ADS_ENABLED=false" },
      ],
    };
  }

  async listAccounts() {
    const storeId = String(this.ctx.metadata?.storeId || this.ctx.externalBusinessId || "store_demo");
    const market = String(this.ctx.metadata?.market || "ID");
    return [
      {
        externalId: storeId,
        name: `TikTok Shop / Tokopedia (${market})`,
        currency: "IDR",
        timezone: "Asia/Jakarta",
        status: "ACTIVE",
        metadata: { market, mapping: "tiktok_shop_partner" },
      },
    ];
  }

  async syncCampaigns() {
    if (process.env.TIKTOK_SHOP_ADS_ENABLED !== "true") {
      throw new ConnectorError("PARTNER_REQUIRED", "Modul ads TikTok Shop dimatikan sampai entitlement tersedia");
    }
    return { items: [], result: { received: 0, inserted: 0, updated: 0 } };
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
    return { items: [], result: { received: 0, inserted: 0, updated: 0 } };
  }
}
