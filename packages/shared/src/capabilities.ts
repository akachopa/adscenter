import type { IntegrationAvailability, Platform } from "./platforms";

export interface PlatformCapability {
  platform: Exclude<Platform, "DEMO">;
  ownedAds: IntegrationAvailability;
  reporting: IntegrationAvailability;
  writeCampaign: IntegrationAvailability;
  competitorAds: IntegrationAvailability;
  oauth: boolean;
  supportsWebhooks: boolean;
  supportsAsyncReport: boolean;
  supportsCreative: boolean;
  supportsRevenueValue: boolean;
  supportedRegions?: string[];
  csvFallback: boolean;
  mvpPriority: "P0" | "P1" | "P2";
  notes: string;
}

export const PLATFORM_CAPABILITIES: Record<
  Exclude<Platform, "DEMO">,
  PlatformCapability
> = {
  META: {
    platform: "META",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "AVAILABLE",
    oauth: true,
    supportsWebhooks: true,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P0",
    notes: "Ad Library tersedia. Write campaign membutuhkan ads_management.",
  },
  GOOGLE: {
    platform: "GOOGLE",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "REGION_LIMITED",
    oauth: true,
    supportsWebhooks: false,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    supportedRegions: ["EEA"],
    csvFallback: true,
    mvpPriority: "P0",
    notes: "Competitor Transparency API utamanya untuk iklan di EEA. Cost dalam micros.",
  },
  TIKTOK: {
    platform: "TIKTOK",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "REGION_LIMITED",
    oauth: true,
    supportsWebhooks: true,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    supportedRegions: ["EU", "EEA"],
    csvFallback: true,
    mvpPriority: "P0",
    notes: "Commercial Content API saat ini berfokus pada data iklan EU/EEA.",
  },
  LINKEDIN: {
    platform: "LINKEDIN",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "APPROVAL_REQUIRED",
    oauth: true,
    supportsWebhooks: false,
    supportsAsyncReport: false,
    supportsCreative: true,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P1",
    notes: "Ad Library publik tersedia. External API competitor membutuhkan approval.",
  },
  SHOPEE: {
    platform: "SHOPEE",
    ownedAds: "PARTNER_DEPENDENT",
    reporting: "PARTNER_DEPENDENT",
    writeCampaign: "PARTNER_DEPENDENT",
    competitorAds: "NOT_AVAILABLE",
    oauth: true,
    supportsWebhooks: true,
    supportsAsyncReport: false,
    supportsCreative: false,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P1",
    notes: "API tersedia, tetapi fitur Ads/AMS dapat memerlukan akses atau eligibility pada akun Shopee.",
  },
  TIKTOK_SHOP: {
    platform: "TIKTOK_SHOP",
    ownedAds: "PARTNER_DEPENDENT",
    reporting: "PARTNER_DEPENDENT",
    writeCampaign: "NOT_AVAILABLE",
    competitorAds: "NOT_AVAILABLE",
    oauth: true,
    supportsWebhooks: true,
    supportsAsyncReport: false,
    supportsCreative: false,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P1",
    notes: "Tokopedia Open API lama sudah dihentikan. Gunakan TikTok Shop Partner Center.",
  },
  X: {
    platform: "X",
    ownedAds: "APPROVAL_REQUIRED",
    reporting: "APPROVAL_REQUIRED",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "NOT_AVAILABLE",
    oauth: true,
    supportsWebhooks: false,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P2",
    notes: "Akses Ads API tidak otomatis dari subscription X API standar.",
  },
  PINTEREST: {
    platform: "PINTEREST",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "NOT_AVAILABLE",
    oauth: true,
    supportsWebhooks: false,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    csvFallback: true,
    mvpPriority: "P2",
    notes: "Token user harus punya role yang sesuai pada ad account.",
  },
  SNAPCHAT: {
    platform: "SNAPCHAT",
    ownedAds: "AVAILABLE",
    reporting: "AVAILABLE",
    writeCampaign: "APPROVAL_REQUIRED",
    competitorAds: "REGION_LIMITED",
    oauth: true,
    supportsWebhooks: false,
    supportsAsyncReport: true,
    supportsCreative: true,
    supportsRevenueValue: true,
    supportedRegions: ["EU"],
    csvFallback: true,
    mvpPriority: "P2",
    notes: "Ads Gallery API berfokus pada iklan yang delivered di EU dalam 12 bulan terakhir.",
  },
};

export function getCapability(platform: Exclude<Platform, "DEMO">) {
  return PLATFORM_CAPABILITIES[platform];
}
