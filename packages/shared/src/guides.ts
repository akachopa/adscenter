import { PLATFORM_CAPABILITIES } from "./capabilities";
import type { Platform } from "./platforms";

export interface GuideStep {
  title: string;
  body: string;
}

export interface PlatformGuide {
  slug: string;
  platform: Exclude<Platform, "DEMO">;
  hero: string;
  summary: string;
  estimatedSetup: "Mudah" | "Sedang" | "Kompleks";
  ownedVsCompetitor: { owned: string; competitor: string };
  whatYouGet: string[];
  requirements: string[];
  credentials: string[];
  permissions: string[];
  steps: GuideStep[];
  syncedData: string[];
  syncFrequency: string;
  limitations: string[];
  howToCheck: string[];
  commonErrors: string[];
  disconnect: string;
  officialDocs: { label: string; url: string }[];
  diagnosticChecks: string[];
}

export const GUIDES: Record<Exclude<Platform, "DEMO">, PlatformGuide> = {
  META: {
    slug: "meta",
    platform: "META",
    hero: "Hubungkan Meta Business dan Ad Account untuk memantau campaign, ads, creative, dan insights.",
    summary: "Marketing API + Ads Insights. Competitor via Ad Library sesuai kebijakan yang berlaku.",
    estimatedSetup: "Sedang",
    ownedVsCompetitor: {
      owned: "AVAILABLE — campaign, ad set, ads, creative, insights",
      competitor: "AVAILABLE / policy dependent — Meta Ad Library",
    },
    whatYouGet: [
      "Business & Ad Account",
      "Campaign, Ad Set, Ad, Creative",
      "Insights harian: spend, impression, click, conversion, ROAS",
      "Breakdown sesuai ketersediaan objective",
    ],
    requirements: [
      "Meta Business Manager",
      "Minimal satu Ad Account yang bisa diakses",
      "User login punya izin ads_read pada akun tersebut",
    ],
    credentials: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI", "META_GRAPH_API_VERSION"],
    permissions: ["ads_read (wajib MVP)", "business_management (disarankan)", "ads_management (hanya jika write di masa depan)"],
    steps: [
      { title: "Siapkan akun", body: "Pastikan memiliki Meta Business / Ad Account." },
      { title: "Connect Meta", body: "Klik Hubungkan Meta di Integrasi." },
      { title: "Login", body: "Masuk dengan akun yang mempunyai akses ke Ad Account." },
      { title: "Permission", body: "Berikan permission yang diminta. MVP bersifat read-only." },
      { title: "Pilih Business", body: "Pilih Business Manager yang relevan." },
      { title: "Pilih Ad Account", body: "Centang akun yang ingin dipantau." },
      { title: "Start Sync", body: "Sistem menarik 30 hari terakhir, lalu backfill sesuai paket." },
    ],
    syncedData: ["campaigns", "adsets", "ads", "creatives", "insights"],
    syncFrequency: "Hari ini setiap 30–60 menit; 7 hari terakhir setiap 6 jam; rekonsiliasi harian untuk data lama.",
    limitations: [
      "Ketersediaan field insights bergantung objective campaign.",
      "Write/pause campaign tidak diaktifkan di MVP.",
      "Jangan hardcode versi Graph API — diatur lewat META_GRAPH_API_VERSION.",
    ],
    howToCheck: ["Authentication", "Token", "Ad Account Access", "Campaign Read", "Insights Read"],
    commonErrors: ["TOKEN_EXPIRED", "PERMISSION_DENIED", "RATE_LIMIT", "ACCOUNT_NOT_FOUND"],
    disconnect: "Disconnect di AdsCenter, lalu cabut app di Meta Business Integrations jika perlu.",
    officialDocs: [
      { label: "Marketing API", url: "https://developers.facebook.com/docs/marketing-api" },
      { label: "Ads Insights", url: "https://developers.facebook.com/docs/marketing-api/insights" },
      { label: "Ad Library API", url: "https://www.facebook.com/ads/library/api/" },
    ],
    diagnosticChecks: ["credential config", "access token", "ad account", "1 campaign", "1-day insights"],
  },
  GOOGLE: {
    slug: "google",
    platform: "GOOGLE",
    hero: "Tarik performa Google Ads lewat Google Ads API (GAQL Search / SearchStream).",
    summary: "Butuh developer token, OAuth, dan akses ke customer ID. Competitor Transparency API terbatas EEA.",
    estimatedSetup: "Kompleks",
    ownedVsCompetitor: {
      owned: "AVAILABLE — campaign, ad group, ads, search terms, conversions",
      competitor: "REGION_LIMITED — Ads Transparency Center (EEA)",
    },
    whatYouGet: ["Customer & campaign", "Ad group & ads", "Keyword / search term", "Cost (micros → mata uang)", "Conversions & value"],
    requirements: [
      "Google Cloud project + OAuth consent",
      "Google Ads Manager account",
      "Developer token",
      "User punya akses ke Ads account target",
    ],
    credentials: [
      "GOOGLE_ADS_CLIENT_ID",
      "GOOGLE_ADS_CLIENT_SECRET",
      "GOOGLE_ADS_DEVELOPER_TOKEN",
      "GOOGLE_ADS_REDIRECT_URI",
      "GOOGLE_ADS_API_VERSION",
    ],
    permissions: ["https://www.googleapis.com/auth/adwords"],
    steps: [
      { title: "Manager account", body: "Siapkan Google Ads Manager account." },
      { title: "API Center", body: "Dapatkan developer token." },
      { title: "OAuth", body: "Konfigurasikan OAuth client dan redirect URI." },
      { title: "Server credential", body: "Isi credential di environment / Super Admin." },
      { title: "Connect", body: "User klik Hubungkan Google Ads dan memberi consent." },
      { title: "Pilih customer", body: "Sistem membaca accessible customer, user memilih akun." },
      { title: "Tes GAQL", body: "Diagnostik menjalankan query campaign + metrics." },
      { title: "Sync", body: "Normalisasi cost_micros / 1.000.000." },
    ],
    syncedData: ["customer", "campaign", "campaign_budget", "ad_group", "ad_group_ad", "search_term_view", "conversion_action"],
    syncFrequency: "Sama dengan engine sync global. Jangan janjikan near-realtime.",
    limitations: [
      "Developer token pending hanya untuk akun uji.",
      "Competitor API tidak dijanjikan untuk Indonesia.",
      "login-customer-id wajib jika memakai MCC.",
    ],
    howToCheck: ["Developer Token", "OAuth", "Customer ID", "GAQL campaign", "metrics.cost_micros"],
    commonErrors: ["DEVELOPER_TOKEN_PENDING", "PERMISSION_DENIED", "INVALID_DATE_RANGE", "RATE_LIMIT"],
    disconnect: "Disconnect di AdsCenter dan cabut akses di Google Account permissions.",
    officialDocs: [
      { label: "Google Ads API", url: "https://developers.google.com/google-ads/api/docs/start" },
      { label: "GAQL", url: "https://developers.google.com/google-ads/api/docs/query/overview" },
    ],
    diagnosticChecks: ["developer token", "refresh token", "accessible customers", "GAQL 1 hari"],
  },
  TIKTOK: {
    slug: "tiktok",
    platform: "TIKTOK",
    hero: "Pantau TikTok Ads lewat API for Business / Marketing API.",
    summary: "Reporting sync/async. Competitor Commercial Content API region-limited (EU/EEA).",
    estimatedSetup: "Sedang",
    ownedVsCompetitor: {
      owned: "AVAILABLE — advertiser, campaign, ad group, ads, reporting",
      competitor: "REGION_LIMITED — Commercial Content API, data iklan berfokus EU/EEA",
    },
    whatYouGet: ["Advertiser account", "Campaign / ad group / ads", "Creative reports jika entitlement ada", "Conversion & video metrics"],
    requirements: ["TikTok for Business developer account", "Marketing API product aktif", "Redirect URL terdaftar"],
    credentials: ["TIKTOK_APP_ID", "TIKTOK_APP_SECRET", "TIKTOK_REDIRECT_URI", "TIKTOK_API_VERSION"],
    permissions: ["Ads management/read sesuai app", "research.adlib.basic hanya untuk competitor EU"],
    steps: [
      { title: "Developer app", body: "Register app di TikTok for Business." },
      { title: "Marketing API", body: "Aktifkan product Marketing API." },
      { title: "Redirect", body: "Set redirect URL sesuai environment." },
      { title: "Connect", body: "Klik Hubungkan TikTok, authorize." },
      { title: "Pilih advertiser", body: "Pilih advertiser_id yang akan dipantau." },
      { title: "Tes", body: "Jalankan connection test lalu Start Sync." },
    ],
    syncedData: ["advertiser", "campaign", "adgroup", "ad", "basic reports"],
    syncFrequency: "Sync inkremental mengikuti queue. Async report dipoll sampai siap.",
    limitations: [
      "Competitor TikTok Indonesia tidak otomatis tersedia.",
      "Field metrik tergantung objective — dipetakan defensif.",
    ],
    howToCheck: ["OAuth", "advertiser list", "campaign read", "reporting"],
    commonErrors: ["TOKEN_EXPIRED", "RATE_LIMIT", "REPORT_NOT_READY", "PERMISSION_DENIED"],
    disconnect: "Disconnect di AdsCenter, cabut authorized apps di TikTok Business.",
    officialDocs: [{ label: "TikTok API for Business", url: "https://business-api.tiktok.com/portal/docs" }],
    diagnosticChecks: ["app credential", "access token", "advertiser", "1-day report"],
  },
  LINKEDIN: {
    slug: "linkedin",
    platform: "LINKEDIN",
    hero: "LinkedIn Marketing APIs untuk performa account, campaign, dan creative.",
    summary: "Ad Library publik bisa ditautkan. External competitor API dianggap APPROVAL_REQUIRED.",
    estimatedSetup: "Kompleks",
    ownedVsCompetitor: {
      owned: "AVAILABLE — r_ads + r_ads_reporting",
      competitor: "APPROVAL_REQUIRED — Ad Library publik; API external tidak diasumsikan",
    },
    whatYouGet: ["Ad accounts", "Campaign groups & campaigns", "Creatives", "Ad analytics"],
    requirements: ["LinkedIn Developer App", "Akses Marketing Developer Platform", "Organisasi terhubung jika diminta"],
    credentials: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI", "LINKEDIN_API_VERSION"],
    permissions: ["r_ads", "r_ads_reporting", "rw_ads hanya jika write di masa depan"],
    steps: [
      { title: "Buat app", body: "Buat LinkedIn Developer App." },
      { title: "Ajukan akses", body: "Ajukan Marketing Developer Platform." },
      { title: "OAuth", body: "Set redirect dan minta r_ads + r_ads_reporting." },
      { title: "Connect", body: "Hubungkan LinkedIn, pilih Ad Account." },
      { title: "Tes analytics", body: "Jalankan diagnostik Ad Analytics." },
    ],
    syncedData: ["adAccounts", "adCampaignGroups", "adCampaigns", "creatives", "adAnalytics"],
    syncFrequency: "Mengikuti sync engine. Versi API configurable (default 202608).",
    limitations: ["Nama permission bisa berubah saat app review.", "MVP tidak memblokir jika competitor API belum disetujui."],
    howToCheck: ["OAuth", "ad account", "campaign", "ad analytics"],
    commonErrors: ["APP_REVIEW_REQUIRED", "PERMISSION_MISSING", "TOKEN_EXPIRED"],
    disconnect: "Disconnect di AdsCenter dan hapus authorized app di LinkedIn.",
    officialDocs: [
      { label: "LinkedIn Marketing APIs", url: "https://learn.microsoft.com/en-us/linkedin/marketing/" },
      { label: "Ad Library", url: "https://www.linkedin.com/ad-library/" },
    ],
    diagnosticChecks: ["token", "adAccounts", "adAnalytics 1 hari"],
  },
  SHOPEE: {
    slug: "shopee",
    platform: "SHOPEE",
    hero: "Shopee Open Platform / AMS untuk Product Ads dan performa toko, tergantung entitlement.",
    summary: "Tidak ada competitor ads API umum. Fallback resmi: CSV import.",
    estimatedSetup: "Kompleks",
    ownedVsCompetitor: {
      owned: "PARTNER_DEPENDENT — AMS sesuai eligibility",
      competitor: "NOT_AVAILABLE — tidak di-scrape",
    },
    whatYouGet: ["Shop authorization", "Campaign AMS jika aktif", "Performance tracking", "CSV fallback jika AMS tidak ada"],
    requirements: ["Shopee Open Platform partner app", "Partner verification", "Shop dengan akses AMS (opsional)"],
    credentials: ["SHOPEE_PARTNER_ID", "SHOPEE_PARTNER_KEY", "SHOPEE_REDIRECT_URI"],
    permissions: ["Shop auth token", "AMS entitlement terpisah"],
    steps: [
      { title: "Partner app", body: "Buat Partner App di Shopee Open Platform." },
      { title: "Signing", body: "Partner ID/Key dipakai di shared signer — tidak pernah ke browser." },
      { title: "Authorize shop", body: "User mengotorisasi shop_id." },
      { title: "Tes shop", body: "Tes akses toko dasar." },
      { title: "Tes AMS", body: "Jika AMS tidak aktif, aktifkan CSV import." },
    ],
    syncedData: ["shop", "AMS campaigns (jika eligible)", "performance"],
    syncFrequency: "Jika AMS aktif, mengikuti queue. Jika tidak, impor manual/terjadwal.",
    limitations: [
      "API tersedia, tetapi fitur Ads/AMS dapat memerlukan akses atau eligibility pada akun Shopee.",
      "Tidak ada fallback scraping.",
    ],
    howToCheck: ["Shopee Shop Connected", "AMS Access", "Ads Reporting"],
    commonErrors: ["PARTNER_ACCESS_REQUIRED", "TOKEN_EXPIRED", "PERMISSION_DENIED"],
    disconnect: "Revoke shop authorization di Open Platform dan Disconnect di AdsCenter.",
    officialDocs: [{ label: "Shopee Open Platform", url: "https://open.shopee.com/documents" }],
    diagnosticChecks: ["partner signer", "shop token", "AMS capability probe"],
  },
  TIKTOK_SHOP: {
    slug: "tiktok-shop",
    platform: "TIKTOK_SHOP",
    hero: "Tokopedia Open API lama sudah dihentikan. Gunakan TikTok Shop Partner Center.",
    summary: "Commerce analytics partner-dependent. Modul ads hanya jika TIKTOK_SHOP_ADS_ENABLED dan entitlement ada.",
    estimatedSetup: "Kompleks",
    ownedVsCompetitor: {
      owned: "PARTNER_DEPENDENT — analytics; ads feature-gated",
      competitor: "NOT_AVAILABLE",
    },
    whatYouGet: ["Authorization store", "Analytics (global, sesuai changelog)", "Pemetaan Tokopedia Indonesia", "Ads hanya jika entitlement"],
    requirements: ["TikTok Shop Partner Center app", "Authorize seller/store", "Jangan pakai credential legacy developer.tokopedia.com"],
    credentials: ["TIKTOK_SHOP_PARTNER_APP_KEY", "TIKTOK_SHOP_PARTNER_APP_SECRET", "TIKTOK_SHOP_ADS_ENABLED"],
    permissions: ["Partner authorization scopes", "Analytics", "Ads module terpisah"],
    steps: [
      { title: "Daftar partner", body: "Daftar TikTok Shop Partner Center, buat aplikasi." },
      { title: "Authorize", body: "Authorize seller/store." },
      { title: "Detect market", body: "Deteksi store market Indonesia dan mapping Tokopedia/TikTok Shop." },
      { title: "Analytics", body: "Aktifkan Analytics API sesuai scope." },
      { title: "Ads module", body: "Aktifkan hanya jika entitlement tersedia." },
    ],
    syncedData: ["store", "analytics", "ads (optional)"],
    syncFrequency: "Mengikuti worker. Ads sync dimatikan default.",
    limitations: [
      "Jangan anggap semua metrik iklan Tokopedia otomatis tersedia.",
      "Legacy Tokopedia Open API berhenti 30 September 2025.",
    ],
    howToCheck: ["partner auth", "store market", "analytics scope", "ads entitlement"],
    commonErrors: ["PARTNER_REQUIRED", "PERMISSION_MISSING", "REGION_NOT_SUPPORTED"],
    disconnect: "Revoke di Partner Center lalu Disconnect di AdsCenter.",
    officialDocs: [{ label: "TikTok Shop Partner Center", url: "https://partner.tiktokshop.com/" }],
    diagnosticChecks: ["app key", "authorized store", "analytics probe"],
  },
  X: {
    slug: "x",
    platform: "X",
    hero: "X Ads API untuk campaign, line item, creative, dan analytics — butuh approval Ads API.",
    summary: "Tidak dijadikan sumber competitor. Jangan asumsikan X API subscription = Ads API.",
    estimatedSetup: "Kompleks",
    ownedVsCompetitor: {
      owned: "APPROVAL_REQUIRED",
      competitor: "NOT_AVAILABLE",
    },
    whatYouGet: ["Ads account", "Campaign & line items", "Promoted tweets / creatives", "Analytics"],
    requirements: ["Developer project/app", "Ads API access", "OAuth callback"],
    credentials: ["X_ADS_CLIENT_ID", "X_ADS_CLIENT_SECRET", "X_ADS_REDIRECT_URI", "X_ADS_API_VERSION"],
    permissions: ["Ads API scopes sesuai app access"],
    steps: [
      { title: "Developer app", body: "Buat project/app di X Developer Platform." },
      { title: "Ajukan Ads API", body: "Aktifkan akses Ads API yang diperlukan." },
      { title: "Connect", body: "Hubungkan X, temukan ads accounts." },
      { title: "Tes", body: "Tes campaign read dan analytics." },
    ],
    syncedData: ["account", "campaign", "line_item", "creative", "funding_instrument", "analytics"],
    syncFrequency: "Mengikuti queue. Perhatikan unit currency/micros.",
    limitations: ["Competitor crawler tidak dibangun.", "Approval terpisah dari X API biasa."],
    howToCheck: ["OAuth", "ads account", "campaign", "analytics"],
    commonErrors: ["APP_REVIEW_REQUIRED", "PERMISSION_MISSING", "RATE_LIMIT"],
    disconnect: "Disconnect dan cabut app di X Developer settings.",
    officialDocs: [{ label: "X Ads API", url: "https://developer.x.com/en/docs/x-ads-api" }],
    diagnosticChecks: ["token", "accounts", "campaign read"],
  },
  PINTEREST: {
    slug: "pinterest",
    platform: "PINTEREST",
    hero: "Pinterest API v5 untuk ad account, campaign, ad group, ads, dan analytics.",
    summary: "Tidak dijadikan sumber competitor. Scope read: ads:read.",
    estimatedSetup: "Sedang",
    ownedVsCompetitor: {
      owned: "AVAILABLE",
      competitor: "NOT_AVAILABLE",
    },
    whatYouGet: ["Ad accounts", "Campaigns / ad groups / ads", "Ads analytics", "Delivery metrics"],
    requirements: ["Pinterest developer app", "OAuth redirect", "Role yang sesuai pada ad account"],
    credentials: ["PINTEREST_CLIENT_ID", "PINTEREST_CLIENT_SECRET", "PINTEREST_REDIRECT_URI"],
    permissions: ["ads:read"],
    steps: [
      { title: "Buat app", body: "Buat Pinterest developer app dan set redirect." },
      { title: "Scope", body: "Minta ads:read." },
      { title: "Connect", body: "Hubungkan Pinterest, pilih ad account." },
      { title: "Tes", body: "Tes ads analytics lalu sync." },
    ],
    syncedData: ["ad_accounts", "campaigns", "ad_groups", "ads", "ads_analytics"],
    syncFrequency: "Async analytics di-poll jika dipakai.",
    limitations: ["Write tidak diaktifkan MVP.", "Tidak ada competitor crawler."],
    howToCheck: ["OAuth", "ad account role", "analytics"],
    commonErrors: ["PERMISSION_DENIED", "REPORT_NOT_READY", "TOKEN_EXPIRED"],
    disconnect: "Disconnect di AdsCenter, cabut di Pinterest Business.",
    officialDocs: [{ label: "Pinterest API v5", url: "https://developers.pinterest.com/docs/api/v5/" }],
    diagnosticChecks: ["token", "ad_accounts", "ads_analytics"],
  },
  SNAPCHAT: {
    slug: "snapchat",
    platform: "SNAPCHAT",
    hero: "Snapchat Marketing API: Organization → Ad Account → Campaign → Ad Squad → Ad.",
    summary: "Ads Gallery API competitor terbatas iklan EU 12 bulan terakhir.",
    estimatedSetup: "Sedang",
    ownedVsCompetitor: {
      owned: "AVAILABLE / onboarding required",
      competitor: "REGION_LIMITED — Ads Gallery EU",
    },
    whatYouGet: ["Organization & ad account", "Campaign, ad squad, ad, creative", "Stats reporting"],
    requirements: ["Snapchat Business / Ads account", "Developer application", "Role reports/read"],
    credentials: ["SNAP_CLIENT_ID", "SNAP_CLIENT_SECRET", "SNAP_REDIRECT_URI"],
    permissions: ["OAuth Snap Marketing API", "reports/read"],
    steps: [
      { title: "Business account", body: "Siapkan Snapchat Ads account." },
      { title: "Register app", body: "Register API application dan OAuth." },
      { title: "Connect", body: "Discover Organization lalu Ad Account." },
      { title: "Role", body: "Validasi role reports/read." },
      { title: "Tes reporting", body: "Ambil stats 1 hari." },
    ],
    syncedData: ["organization", "adaccount", "campaign", "adsquad", "ad", "creative", "stats"],
    syncFrequency: "Mengikuti sync engine.",
    limitations: ["Cakupan Ads Gallery tidak sama dengan owned Ads API."],
    howToCheck: ["OAuth", "organization", "ad account", "stats"],
    commonErrors: ["PERMISSION_DENIED", "TOKEN_EXPIRED", "REGION_NOT_SUPPORTED"],
    disconnect: "Disconnect dan cabut app di Snap Kit / Business.",
    officialDocs: [
      { label: "Snapchat Marketing API", url: "https://marketingapi.snapchat.com/docs/" },
      { label: "Ads Gallery", url: "https://adsgallery.snapchat.com/" },
    ],
    diagnosticChecks: ["token", "organizations", "adaccounts", "stats"],
  },
};

export function getGuide(platform: Exclude<Platform, "DEMO">) {
  return GUIDES[platform];
}

export function availabilityLabel(value: string) {
  switch (value) {
    case "AVAILABLE":
      return "Tersedia";
    case "APPROVAL_REQUIRED":
      return "Perlu persetujuan";
    case "REGION_LIMITED":
      return "Terbatas region";
    case "PARTNER_DEPENDENT":
      return "Akses partner";
    case "NOT_AVAILABLE":
      return "Tidak tersedia";
    default:
      return value;
  }
}

export { PLATFORM_CAPABILITIES };
