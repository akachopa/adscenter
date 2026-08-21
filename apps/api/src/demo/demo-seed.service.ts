import { Injectable } from "@nestjs/common";
import { Platform } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { TokenEncryption } from "../common/encryption";
import { SyncService } from "../sync/sync.service";

const DEMO_ACCOUNTS: Array<{ platform: Platform; externalId: string; name: string }> = [
  { platform: "META", externalId: "act_demo_meta_kopi", name: "Kopi Senja — Meta" },
  { platform: "GOOGLE", externalId: "act_demo_google_kopi", name: "Kopi Senja — Google" },
  { platform: "TIKTOK", externalId: "act_demo_tiktok_kopi", name: "Kopi Senja — TikTok" },
];

@Injectable()
export class DemoSeedService {
  constructor(
    private prisma: PrismaService,
    private encryption: TokenEncryption,
    private sync: SyncService,
  ) {}

  async seedWorkspace(workspaceId: string, userId: string) {
    const company = await this.prisma.company.create({
      data: {
        workspaceId,
        name: "Kopi Senja",
        industry: "F&B / D2C",
        country: "ID",
        currency: "IDR",
        timezone: "Asia/Jakarta",
        brands: { create: { name: "Kopi Senja Cold Brew", domain: "kopisenja.id" } },
      },
    });
    await this.prisma.workspace.update({
      where: { id: workspaceId },
      data: { monthlyBudget: 45_000_000, agencyMode: false },
    });
    await this.prisma.budget.create({
      data: { workspaceId, scopeType: "WORKSPACE", amount: 45_000_000, period: "MONTHLY" },
    });

    for (const acc of DEMO_ACCOUNTS) {
      const integration = await this.prisma.integration.create({
        data: {
          workspaceId,
          companyId: company.id,
          platform: acc.platform,
          status: "CONNECTED",
          availabilityStatus: "AVAILABLE",
          accessTokenEncrypted: this.encryption.encrypt("demo-token-not-a-secret-placeholder"),
          metadataJson: { demo: true, accountExternalId: acc.externalId },
          healthStatus: "HEALTHY",
          healthScore: 96,
        },
      });
      await this.prisma.adAccount.create({
        data: {
          integrationId: integration.id,
          platform: acc.platform,
          externalId: acc.externalId,
          name: acc.name,
          currency: "IDR",
          timezone: "Asia/Jakarta",
          status: "ACTIVE",
          selected: true,
        },
      });
      await this.sync.runInitial(integration.id);
    }

    await this.seedExtras(workspaceId, userId);
  }

  private async seedExtras(workspaceId: string, userId: string) {
    const rules = [
      { name: "Spend tanpa konversi", metric: "conversions", operator: "eq", threshold: 0, minimumSpend: 1_000_000, window: "1d" },
      { name: "ROAS di bawah 1.5", metric: "roas", operator: "lt", threshold: 1.5, minimumSpend: 500_000, window: "1d" },
      { name: "CPA tinggi", metric: "cpa", operator: "gt", threshold: 250_000, minimumSpend: 500_000, window: "1d" },
      { name: "CTR turun tajam", metric: "ctr_drop_pct", operator: "gt", threshold: 30, window: "7d" },
      { name: "Integrasi stale", metric: "hours_since_sync", operator: "gt", threshold: 3, window: "1h" },
    ];
    for (const r of rules) {
      await this.prisma.alertRule.create({ data: { workspaceId, ...r } });
    }
    await this.prisma.alert.createMany({
      data: [
        { workspaceId, severity: "CRITICAL", title: "Meta Retargeting spend tanpa purchase", message: "Campaign Meta • Retargeting menelan biaya di atas ambang tanpa purchase dalam 24 jam terakhir." },
        { workspaceId, severity: "WARNING", title: "TikTok ASC frequency naik", message: "Frequency naik bersamaan CTR menurun — indikasi creative fatigue." },
        { workspaceId, severity: "WARNING", title: "Google PMax CPA di atas target", message: "CPA PMax 18% di atas 7 hari sebelumnya." },
        { workspaceId, severity: "INFO", title: "Search Brand ROAS sehat", message: "Campaign brand search tetap efisien." },
        { workspaceId, severity: "INFO", title: "Sync demo selesai", message: "Tiga platform demo berhasil disinkronkan 90 hari." },
      ],
    });

    const now = new Date();
    const start = new Date(now.getTime() - 7 * 86400000);
    await this.prisma.aiInsight.createMany({
      data: [
        { workspaceId, type: "DAILY_BRIEF", severity: "INFO", periodStart: start, periodEnd: now, title: "Brief harian", summary: "Spend terkonsentrasi di TikTok ASC dan Google PMax. ROAS Meta retargeting perlu perhatian.", model: "rules-engine", evidenceJson: [{ k: "focus", v: "TikTok + PMax" }] },
        { workspaceId, type: "ROAS_DROP", severity: "WARNING", periodStart: start, periodEnd: now, title: "ROAS Meta retargeting turun", summary: "CTR turun sementara CPC naik — pola fatigue.", recommendationJson: ["Rotate creative UGC", "Kunci audience 7d"] },
        { workspaceId, type: "HIGH_PERFORMER", severity: "INFO", periodStart: start, periodEnd: now, title: "Spark Ads UGC unggul", summary: "Hook Diskon 30% memberi CPA terendah di TikTok.", recommendationJson: ["Scale budget 15%"] },
        { workspaceId, type: "BUDGET_RISK", severity: "WARNING", periodStart: start, periodEnd: now, title: "Pacing bulanan agresif", summary: "Projected month-end spend melebihi budget workspace jika velocity sama." },
        { workspaceId, type: "CREATIVE_FATIGUE", severity: "WARNING", periodStart: start, periodEnd: now, title: "Creative fatigue retargeting", summary: "Frequency > 3 dan CTR turun > 20% vs minggu lalu." },
        { workspaceId, type: "PLATFORM_SHIFT", severity: "INFO", periodStart: start, periodEnd: now, title: "Pergeseran mix ke TikTok", summary: "Share of spend TikTok naik dibanding Google." },
        { workspaceId, type: "CPA_SPIKE", severity: "WARNING", periodStart: start, periodEnd: now, title: "CPA PMax naik", summary: "Search term non-brand mulai mahal." },
        { workspaceId, type: "NO_CONVERSION_SPEND", severity: "CRITICAL", periodStart: start, periodEnd: now, title: "Leads campaign paused", summary: "Campaign reseller Meta paused, spend tersisa di sales objective." },
        { workspaceId, type: "TRACKING_ISSUE", severity: "INFO", periodStart: start, periodEnd: now, title: "Tracking demo sehat", summary: "Tidak ada spend tanpa impression pada data demo." },
        { workspaceId, type: "PERFORMANCE_GROWTH", severity: "INFO", periodStart: start, periodEnd: now, title: "Search Brand stabil", summary: "Google Search Brand menjaga efisiensi." },
      ],
    });

    const wl = await this.prisma.competitorWatchlist.create({
      data: {
        workspaceId,
        platform: "META",
        name: "Kompetitor kedai kopi D2C",
        advertiserName: "Janji Jiwa Ads",
        keyword: "kopi cold brew",
        country: "ID",
      },
    });
    await this.prisma.competitorWatchlist.createMany({
      data: [
        { workspaceId, platform: "TIKTOK", name: "TikTok kopi viral", advertiserName: "Kopi Kenangan", keyword: "kopi", country: "EU", status: "ACTIVE" },
        { workspaceId, platform: "GOOGLE", name: "Search kopi Jakarta", advertiserName: "Starbucks", keyword: "beli kopi online", country: "EEA", status: "ACTIVE" },
      ],
    });
    await this.prisma.competitorAd.createMany({
      data: [
        { watchlistId: wl.id, platform: "META", externalId: "comp_1", advertiserName: "Janji Jiwa", title: "Beli 1 gratis 1", body: "Promo weekend cold brew.", cta: "SHOP_NOW", creativeType: "IMAGE", firstSeenAt: new Date(Date.now() - 20 * 86400000), country: "ID" },
        { watchlistId: wl.id, platform: "META", externalId: "comp_2", advertiserName: "Janji Jiwa", title: "Langganan kopi kantor", body: "Paket kantor 20 botol.", cta: "LEARN_MORE", creativeType: "VIDEO", firstSeenAt: new Date(Date.now() - 8 * 86400000), country: "ID" },
      ],
    });

    await this.prisma.landingPage.create({
      data: { workspaceId, url: "https://kopisenja.id/cold-brew", title: "Cold Brew Kopi Senja", metaDescription: "Single origin Nusantara", statusCode: 200, hash: "demo" },
    });
    await this.prisma.notification.create({
      data: { userId, title: "Workspace siap", body: "Data demo 3 platform sudah masuk. Jelajahi dashboard." , href: "/app" },
    });
    await this.prisma.auditLog.create({
      data: { workspaceId, userId, action: "workspace.seed_demo", resource: "workspace" },
    });
  }
}
