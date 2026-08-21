import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common";
import { ERROR_KB, GUIDES, PLATFORM_CAPABILITIES, PLATFORM_META, availabilityLabel, platformFromSlug } from "@adscenter/shared";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("help")
export class HelpController {
  constructor(private prisma: PrismaService) {}

  @Get("guides")
  guides() {
    return Object.values(GUIDES).map((g) => ({
      ...g,
      capability: PLATFORM_CAPABILITIES[g.platform],
      meta: PLATFORM_META[g.platform],
      availabilityLabel: availabilityLabel(PLATFORM_CAPABILITIES[g.platform].ownedAds),
    }));
  }

  @Get("guides/:slug")
  one(@Param("slug") slug: string) {
    const platform = platformFromSlug(slug);
    if (!platform || platform === "DEMO") return null;
    return { ...GUIDES[platform], capability: PLATFORM_CAPABILITIES[platform], meta: PLATFORM_META[platform] };
  }

  @Get("errors/:code")
  error(@Param("code") code: string) {
    return ERROR_KB[code] || ERROR_KB.UNKNOWN;
  }

  @UseGuards(JwtGuard)
  @Get("api-status")
  async apiStatus(@Req() req: any) {
    const workspaceId = req.headers["x-workspace-id"];
    const integrations = await this.prisma.integration.findMany({
      where: { workspaceId },
      include: { syncJobs: { orderBy: { createdAt: "desc" }, take: 5 } },
    });
    const since = new Date(Date.now() - 86400000);
    return Promise.all(
      integrations.map(async (i) => {
        const errors24h = await this.prisma.syncJob.count({
          where: { integrationId: i.id, status: "FAILED", createdAt: { gte: since } },
        });
        return {
          id: i.id,
          platform: i.platform,
          connection: i.status,
          authorization: i.accessTokenEncrypted ? "OK" : "MISSING",
          lastSync: i.lastSyncAt,
          apiErrors24h: errors24h,
          tokenExpiry: i.tokenExpiresAt,
          status: i.healthStatus,
          healthScore: i.healthScore,
          lastError: i.lastErrorCode,
        };
      }),
    );
  }

  @Get("changelog")
  changelog() {
    return [
      { date: "2026-08-21", title: "Rilis AdsCenter MVP", body: "Auth, workspace, demo connector, dashboard, panduan 9 platform." },
      { date: "2025-09-30", title: "Tokopedia Open API sunset", body: "Integrasi Tokopedia wajib lewat TikTok Shop Partner Center." },
    ];
  }
}
