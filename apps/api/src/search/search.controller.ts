import { Controller, Get, Query, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("search")
@UseGuards(JwtGuard)
export class SearchController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async search(@Req() req: any, @Query("q") q: string) {
    const workspaceId = req.headers["x-workspace-id"];
    if (!q) return { campaigns: [], ads: [], companies: [], competitors: [] };
    const [campaigns, ads, companies, competitors] = await Promise.all([
      this.prisma.campaign.findMany({
        where: { name: { contains: q, mode: "insensitive" }, adAccount: { integration: { workspaceId } } },
        take: 10,
      }),
      this.prisma.ad.findMany({
        where: { name: { contains: q, mode: "insensitive" }, adGroup: { campaign: { adAccount: { integration: { workspaceId } } } } },
        take: 10,
      }),
      this.prisma.company.findMany({ where: { workspaceId, name: { contains: q, mode: "insensitive" } }, take: 5 }),
      this.prisma.competitorWatchlist.findMany({
        where: { workspaceId, OR: [{ name: { contains: q, mode: "insensitive" } }, { advertiserName: { contains: q, mode: "insensitive" } }] },
        take: 5,
      }),
    ]);
    return { campaigns, ads, companies, competitors };
  }
}
