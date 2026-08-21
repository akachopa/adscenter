import { Injectable } from "@nestjs/common";
import type { Platform } from "@adscenter/shared";
import { DemoAdsConnector } from "./demo.connector";
import { MetaConnector } from "./meta.connector";
import { GoogleAdsConnector } from "./google.connector";
import { TikTokConnector } from "./tiktok.connector";
import { LinkedInConnector } from "./linkedin.connector";
import { ShopeeConnector } from "./shopee.connector";
import { TikTokShopConnector } from "./tiktok-shop.connector";
import { XAdsConnector } from "./x.connector";
import { PinterestConnector } from "./pinterest.connector";
import { SnapchatConnector } from "./snapchat.connector";
import type { AdsConnector, ConnectorContext, PublicAdsConnector } from "./types";
import { MetaPublicConnector } from "./public/meta.public";
import { GooglePublicConnector } from "./public/google.public";
import { TikTokPublicConnector } from "./public/tiktok.public";
import { LinkedInPublicConnector } from "./public/linkedin.public";
import { SnapPublicConnector } from "./public/snap.public";

@Injectable()
export class ConnectorRegistry {
  createOwned(platform: Platform, ctx: ConnectorContext): AdsConnector {
    switch (platform) {
      case "DEMO":
        return new DemoAdsConnector(ctx);
      case "META":
        return new MetaConnector(ctx);
      case "GOOGLE":
        return new GoogleAdsConnector(ctx);
      case "TIKTOK":
        return new TikTokConnector(ctx);
      case "LINKEDIN":
        return new LinkedInConnector(ctx);
      case "SHOPEE":
        return new ShopeeConnector(ctx);
      case "TIKTOK_SHOP":
        return new TikTokShopConnector(ctx);
      case "X":
        return new XAdsConnector(ctx);
      case "PINTEREST":
        return new PinterestConnector(ctx);
      case "SNAPCHAT":
        return new SnapchatConnector(ctx);
      default:
        return new DemoAdsConnector(ctx);
    }
  }

  createPublic(platform: Platform, ctx: ConnectorContext = {}): PublicAdsConnector | null {
    switch (platform) {
      case "META":
        return new MetaPublicConnector(ctx);
      case "GOOGLE":
        return new GooglePublicConnector(ctx);
      case "TIKTOK":
        return new TikTokPublicConnector(ctx);
      case "LINKEDIN":
        return new LinkedInPublicConnector(ctx);
      case "SNAPCHAT":
        return new SnapPublicConnector(ctx);
      default:
        return null;
    }
  }

  oauthStartUrl(platform: Platform, state: string): string | null {
    const appUrl = (path: string, params: Record<string, string>) => {
      const u = new URL(path);
      Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
      return u.toString();
    };
    switch (platform) {
      case "META": {
        if (!process.env.META_APP_ID) return null;
        const v = process.env.META_GRAPH_API_VERSION || "v21.0";
        return appUrl(`https://www.facebook.com/${v}/dialog/oauth`, {
          client_id: process.env.META_APP_ID,
          redirect_uri: process.env.META_REDIRECT_URI || "",
          scope: "ads_read,business_management",
          state,
        });
      }
      case "GOOGLE": {
        if (!process.env.GOOGLE_ADS_CLIENT_ID) return null;
        return appUrl("https://accounts.google.com/o/oauth2/v2/auth", {
          client_id: process.env.GOOGLE_ADS_CLIENT_ID,
          redirect_uri: process.env.GOOGLE_ADS_REDIRECT_URI || "",
          response_type: "code",
          access_type: "offline",
          prompt: "consent",
          scope: "https://www.googleapis.com/auth/adwords",
          state,
        });
      }
      case "TIKTOK": {
        if (!process.env.TIKTOK_APP_ID) return null;
        return appUrl("https://business-api.tiktok.com/portal/auth", {
          app_id: process.env.TIKTOK_APP_ID,
          redirect_uri: process.env.TIKTOK_REDIRECT_URI || "",
          state,
        });
      }
      case "LINKEDIN": {
        if (!process.env.LINKEDIN_CLIENT_ID) return null;
        return appUrl("https://www.linkedin.com/oauth/v2/authorization", {
          response_type: "code",
          client_id: process.env.LINKEDIN_CLIENT_ID,
          redirect_uri: process.env.LINKEDIN_REDIRECT_URI || "",
          scope: "r_ads r_ads_reporting",
          state,
        });
      }
      case "PINTEREST": {
        if (!process.env.PINTEREST_CLIENT_ID) return null;
        return appUrl("https://www.pinterest.com/oauth/", {
          client_id: process.env.PINTEREST_CLIENT_ID,
          redirect_uri: process.env.PINTEREST_REDIRECT_URI || "",
          response_type: "code",
          scope: "ads:read",
          state,
        });
      }
      case "SNAPCHAT": {
        if (!process.env.SNAP_CLIENT_ID) return null;
        return appUrl("https://accounts.snapchat.com/login/oauth2/authorize", {
          client_id: process.env.SNAP_CLIENT_ID,
          redirect_uri: process.env.SNAP_REDIRECT_URI || "",
          response_type: "code",
          scope: "snapchat-marketing-api",
          state,
        });
      }
      case "X": {
        if (!process.env.X_ADS_CLIENT_ID) return null;
        return appUrl("https://twitter.com/i/oauth2/authorize", {
          response_type: "code",
          client_id: process.env.X_ADS_CLIENT_ID,
          redirect_uri: process.env.X_ADS_REDIRECT_URI || "",
          scope: "tweet.read users.read offline.access",
          state,
          code_challenge: "challenge",
          code_challenge_method: "plain",
        });
      }
      case "SHOPEE": {
        if (!process.env.SHOPEE_PARTNER_ID) return null;
        const ts = Math.floor(Date.now() / 1000);
        return appUrl("https://partner.shopeemobile.com/api/v2/shop/auth_partner", {
          partner_id: process.env.SHOPEE_PARTNER_ID,
          timestamp: String(ts),
          redirect: process.env.SHOPEE_REDIRECT_URI || "",
        });
      }
      case "TIKTOK_SHOP": {
        if (!process.env.TIKTOK_SHOP_PARTNER_APP_KEY) return null;
        return appUrl("https://auth.tiktok-shops.com/oauth/authorize", {
          app_key: process.env.TIKTOK_SHOP_PARTNER_APP_KEY,
          state,
        });
      }
      default:
        return null;
    }
  }
}
