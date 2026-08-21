import { Body, Controller, Get, Patch, Req, UseGuards, ForbiddenException } from "@nestjs/common";
import { PLATFORM_CAPABILITIES, PLATFORM_META } from "@adscenter/shared";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("admin")
@UseGuards(JwtGuard)
export class AdminController {
  constructor(private prisma: PrismaService) {}

  private assert(req: any) {
    if (!req.user.isPlatformAdmin) throw new ForbiddenException("Hanya platform admin");
  }

  @Get("platforms")
  platforms(@Req() req: any) {
    this.assert(req);
    return Object.values(PLATFORM_META).map((p) => ({
      ...p,
      capability: PLATFORM_CAPABILITIES[p.id],
      env: maskEnv(p.id),
    }));
  }

  @Get("versions")
  versions(@Req() req: any) {
    this.assert(req);
    return this.prisma.platformApiVersion.findMany({ orderBy: { effectiveAt: "desc" } });
  }

  @Patch("versions")
  addVersion(@Req() req: any, @Body() body: any) {
    this.assert(req);
    return this.prisma.platformApiVersion.create({
      data: { platform: body.platform, version: body.version, status: body.status || "ACTIVE", notes: body.notes },
    });
  }
}

function maskEnv(platform: string) {
  const keys: Record<string, string[]> = {
    META: ["META_APP_ID", "META_GRAPH_API_VERSION"],
    GOOGLE: ["GOOGLE_ADS_CLIENT_ID", "GOOGLE_ADS_API_VERSION"],
    TIKTOK: ["TIKTOK_APP_ID", "TIKTOK_API_VERSION"],
    LINKEDIN: ["LINKEDIN_CLIENT_ID", "LINKEDIN_API_VERSION"],
    SHOPEE: ["SHOPEE_PARTNER_ID"],
    TIKTOK_SHOP: ["TIKTOK_SHOP_PARTNER_APP_KEY", "TIKTOK_SHOP_ADS_ENABLED"],
    X: ["X_ADS_CLIENT_ID"],
    PINTEREST: ["PINTEREST_CLIENT_ID"],
    SNAPCHAT: ["SNAP_CLIENT_ID"],
  };
  const out: Record<string, string> = {};
  for (const k of keys[platform] || []) {
    const v = process.env[k];
    out[k] = v ? `${v.slice(0, 4)}…` : "(kosong)";
  }
  return out;
}
