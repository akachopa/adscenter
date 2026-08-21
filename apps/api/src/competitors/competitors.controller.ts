import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { ConnectorRegistry } from "../connectors/registry";
import { ConnectorError } from "../connectors/types";

@Controller("competitors")
@UseGuards(JwtGuard)
export class CompetitorsController {
  constructor(
    private prisma: PrismaService,
    private registry: ConnectorRegistry,
  ) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.competitorWatchlist.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      include: { _count: { select: { ads: true } } },
    });
  }

  @Post()
  create(@Req() req: any, @Body() body: any) {
    return this.prisma.competitorWatchlist.create({
      data: {
        workspaceId: req.headers["x-workspace-id"],
        platform: body.platform,
        name: body.name,
        advertiserName: body.advertiserName,
        advertiserExternalId: body.advertiserExternalId,
        keyword: body.keyword,
        country: body.country || "ID",
        notes: body.notes,
      },
    });
  }

  @Get(":id/ads")
  ads(@Param("id") id: string) {
    return this.prisma.competitorAd.findMany({ where: { watchlistId: id }, orderBy: { lastSeenAt: "desc" } });
  }

  @Post(":id/sync")
  async sync(@Param("id") id: string) {
    const wl = await this.prisma.competitorWatchlist.findUnique({ where: { id } });
    if (!wl) return { ok: false };
    const pub = this.registry.createPublic(wl.platform);
    if (!pub) return { ok: false, error: "NOT_AVAILABLE", message: "Platform ini tidak punya public competitor API resmi." };
    try {
      const ads = await pub.searchAds({
        advertiserId: wl.advertiserExternalId || undefined,
        keyword: wl.keyword || wl.advertiserName,
        country: wl.country,
      });
      for (const ad of ads) {
        await this.prisma.competitorAd.upsert({
          where: { watchlistId_externalId: { watchlistId: id, externalId: ad.externalId } },
          create: {
            watchlistId: id,
            platform: wl.platform,
            externalId: ad.externalId,
            advertiserName: ad.advertiserName,
            title: ad.title,
            body: ad.body,
            cta: ad.cta,
            creativeType: ad.creativeType,
            creativeUrl: ad.creativeUrl,
            snapshotUrl: ad.snapshotUrl,
            country: ad.country,
            metadataJson: ad.metadata as any,
          },
          update: { lastSeenAt: new Date(), title: ad.title, body: ad.body },
        });
      }
      return { ok: true, count: ads.length };
    } catch (e) {
      const code = e instanceof ConnectorError ? e.code : "UNKNOWN";
      return { ok: false, error: code, message: String(e) };
    }
  }
}
