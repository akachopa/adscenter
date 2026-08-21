export const PLATFORMS = [
  "META",
  "GOOGLE",
  "TIKTOK",
  "LINKEDIN",
  "SHOPEE",
  "TIKTOK_SHOP",
  "X",
  "PINTEREST",
  "SNAPCHAT",
  "DEMO",
] as const;

export type Platform = (typeof PLATFORMS)[number];

export type IntegrationAvailability =
  | "AVAILABLE"
  | "APPROVAL_REQUIRED"
  | "REGION_LIMITED"
  | "PARTNER_DEPENDENT"
  | "NOT_AVAILABLE";

export const PLATFORM_META: Record<
  Exclude<Platform, "DEMO">,
  {
    id: Exclude<Platform, "DEMO">;
    name: string;
    shortName: string;
    group: "recommended" | "marketplace" | "professional" | "other";
    color: string;
    docsUrl: string;
    slug: string;
  }
> = {
  META: {
    id: "META",
    name: "Meta Ads",
    shortName: "Meta",
    group: "recommended",
    color: "#1877F2",
    docsUrl: "https://developers.facebook.com/docs/marketing-api",
    slug: "meta",
  },
  GOOGLE: {
    id: "GOOGLE",
    name: "Google Ads",
    shortName: "Google",
    group: "recommended",
    color: "#4285F4",
    docsUrl: "https://developers.google.com/google-ads/api/docs/start",
    slug: "google",
  },
  TIKTOK: {
    id: "TIKTOK",
    name: "TikTok Ads",
    shortName: "TikTok",
    group: "recommended",
    color: "#111111",
    docsUrl: "https://business-api.tiktok.com/portal/docs",
    slug: "tiktok",
  },
  LINKEDIN: {
    id: "LINKEDIN",
    name: "LinkedIn Ads",
    shortName: "LinkedIn",
    group: "professional",
    color: "#0A66C2",
    docsUrl: "https://learn.microsoft.com/en-us/linkedin/marketing/",
    slug: "linkedin",
  },
  SHOPEE: {
    id: "SHOPEE",
    name: "Shopee Ads",
    shortName: "Shopee",
    group: "marketplace",
    color: "#EE4D2D",
    docsUrl: "https://open.shopee.com/documents",
    slug: "shopee",
  },
  TIKTOK_SHOP: {
    id: "TIKTOK_SHOP",
    name: "Tokopedia / TikTok Shop",
    shortName: "TikTok Shop",
    group: "marketplace",
    color: "#00F2EA",
    docsUrl: "https://partner.tiktokshop.com/docv2/page/67c82d1b586e1402b11d4c0f",
    slug: "tiktok-shop",
  },
  X: {
    id: "X",
    name: "X Ads",
    shortName: "X",
    group: "other",
    color: "#000000",
    docsUrl: "https://developer.x.com/en/docs/x-ads-api",
    slug: "x",
  },
  PINTEREST: {
    id: "PINTEREST",
    name: "Pinterest Ads",
    shortName: "Pinterest",
    group: "other",
    color: "#E60023",
    docsUrl: "https://developers.pinterest.com/docs/api/v5/",
    slug: "pinterest",
  },
  SNAPCHAT: {
    id: "SNAPCHAT",
    name: "Snapchat Ads",
    shortName: "Snapchat",
    group: "other",
    color: "#FFFC00",
    docsUrl: "https://marketingapi.snapchat.com/docs/",
    slug: "snapchat",
  },
};

export function platformFromSlug(slug: string): Platform | undefined {
  const found = Object.values(PLATFORM_META).find((p) => p.slug === slug);
  return found?.id;
}
