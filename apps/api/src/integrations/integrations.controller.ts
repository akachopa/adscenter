import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { PLATFORM_CAPABILITIES, PLATFORM_META, platformFromSlug, type Platform } from "@adscenter/shared";
import type { Response } from "express";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { ConnectorRegistry } from "../connectors/registry";
import { TokenEncryption } from "../common/encryption";
import { SyncService } from "../sync/sync.service";
import { exchangeMetaCode } from "../connectors/meta.connector";
import { exchangeGoogleCode } from "../connectors/google.connector";
import { exchangeTikTokCode } from "../connectors/tiktok.connector";
import { exchangeLinkedInCode } from "../connectors/linkedin.connector";
import { randomBytes } from "crypto";

@Controller("integrations")
export class IntegrationsController {
  constructor(
    private prisma: PrismaService,
    private registry: ConnectorRegistry,
    private encryption: TokenEncryption,
    private sync: SyncService,
  ) {}

  @UseGuards(JwtGuard)
  @Get()
  async list(@Req() req: any) {
    const workspaceId = req.headers["x-workspace-id"];
    const rows = await this.prisma.integration.findMany({
      where: { workspaceId },
      include: { adAccounts: true, company: true, _count: { select: { syncJobs: true } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({
      ...r,
      accessTokenEncrypted: undefined,
      refreshTokenEncrypted: undefined,
      hasToken: Boolean(r.accessTokenEncrypted),
    }));
  }

  @UseGuards(JwtGuard)
  @Get("catalog")
  catalog() {
    return Object.values(PLATFORM_META).map((p) => ({
      ...p,
      capability: PLATFORM_CAPABILITIES[p.id],
      configured: this.isConfigured(p.id),
    }));
  }

  @UseGuards(JwtGuard)
  @Get("jobs/history")
  history(@Req() req: any) {
    return this.prisma.syncJob.findMany({
      where: { integration: { workspaceId: req.headers["x-workspace-id"] } },
      include: { integration: { select: { platform: true, id: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  @UseGuards(JwtGuard)
  @Get(":id")
  async one(@Param("id") id: string) {
    const r = await this.prisma.integration.findUnique({
      where: { id },
      include: { adAccounts: true, syncJobs: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    if (!r) throw new BadRequestException("Integrasi tidak ditemukan");
    return { ...r, accessTokenEncrypted: undefined, refreshTokenEncrypted: undefined, hasToken: Boolean(r.accessTokenEncrypted) };
  }

  @UseGuards(JwtGuard)
  @Post(":platform/connect")
  async connect(@Req() req: any, @Param("platform") platformSlug: string, @Body() body: { companyId?: string; demo?: boolean }) {
    const platform = (platformFromSlug(platformSlug) || platformSlug.toUpperCase()) as Platform;
    const workspaceId = req.headers["x-workspace-id"];
    if (body.demo || platform === "DEMO" || !this.isConfigured(platform as any)) {
      const integration = await this.prisma.integration.create({
        data: {
          workspaceId,
          companyId: body.companyId,
          platform: platform === "DEMO" ? "META" : (platform as any),
          status: "CONNECTED",
          accessTokenEncrypted: this.encryption.encrypt("demo-token"),
          metadataJson: { demo: true, requestedPlatform: platform },
        },
      });
      const connector = this.sync.connectorFor(integration);
      await this.sync.discoverAndSave(integration.id, connector);
      await this.sync.runInitial(integration.id);
      await this.prisma.auditLog.create({
        data: { workspaceId, userId: req.user.id, action: "integration.connect_demo", resource: integration.id, platform: integration.platform },
      });
      return { mode: "demo", integrationId: integration.id };
    }
    const state = Buffer.from(JSON.stringify({ workspaceId, userId: req.user.id, platform, nonce: randomBytes(8).toString("hex"), companyId: body.companyId })).toString("base64url");
    const url = this.registry.oauthStartUrl(platform as any, state);
    if (!url) throw new BadRequestException("OAuth belum dikonfigurasi untuk platform ini");
    return { mode: "oauth", url };
  }

  @Get(":platform/callback")
  async callback(@Param("platform") platformSlug: string, @Query("code") code: string, @Query("state") state: string, @Res() res: Response) {
    const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8"));
    const platform = (platformFromSlug(platformSlug) || platformSlug.toUpperCase()) as any;
    let tokens: { access_token?: string; accessToken?: string; refresh_token?: string; refreshToken?: string; expires_in?: number } = {};
    if (platform === "META") tokens = await exchangeMetaCode(code);
    else if (platform === "GOOGLE") tokens = await exchangeGoogleCode(code);
    else if (platform === "TIKTOK") tokens = (await exchangeTikTokCode(code)) as any;
    else if (platform === "LINKEDIN") tokens = await exchangeLinkedInCode(code);
    else throw new BadRequestException("Callback platform belum didukung");
    const access = tokens.access_token || tokens.accessToken || "";
    const refresh = tokens.refresh_token || tokens.refreshToken;
    const integration = await this.prisma.integration.create({
      data: {
        workspaceId: parsed.workspaceId,
        companyId: parsed.companyId,
        platform,
        status: "CONNECTED",
        accessTokenEncrypted: this.encryption.encrypt(access),
        refreshTokenEncrypted: refresh ? this.encryption.encrypt(refresh) : undefined,
        tokenExpiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : undefined,
      },
    });
    const connector = this.sync.connectorFor(integration);
    await this.sync.discoverAndSave(integration.id, connector);
    await this.sync.enqueueInitial(integration.id).catch(() => this.sync.runInitial(integration.id));
    const app = process.env.APP_URL || "http://localhost:3000";
    res.redirect(`${app}/app/integrations/${integration.id}?connected=1`);
  }

  @UseGuards(JwtGuard)
  @Post(":id/accounts")
  async selectAccounts(@Param("id") id: string, @Body() body: { accountIds: string[] }) {
    await this.prisma.adAccount.updateMany({ where: { integrationId: id }, data: { selected: false } });
    await this.prisma.adAccount.updateMany({ where: { integrationId: id, id: { in: body.accountIds } }, data: { selected: true } });
    return { ok: true };
  }

  @UseGuards(JwtGuard)
  @Post(":id/sync")
  async syncNow(@Param("id") id: string) {
    await this.sync.runInitial(id);
    this.sync.enqueueInitial(id).catch(() => undefined);
    return { ok: true };
  }

  @UseGuards(JwtGuard)
  @Post(":id/diagnose")
  async diagnose(@Param("id") id: string) {
    const integration = await this.prisma.integration.findUnique({ where: { id }, include: { adAccounts: true } });
    if (!integration) throw new BadRequestException("Tidak ditemukan");
    const connector = this.sync.connectorFor(integration);
    const health = await connector.validateConnection();
    await this.prisma.integration.update({
      where: { id },
      data: { healthStatus: health.status as any, healthScore: health.ok ? 96 : 40, lastSyncAt: new Date() },
    });
    return {
      ...health,
      secretsExposed: false,
      config: {
        platform: integration.platform,
        hasAccessToken: Boolean(integration.accessTokenEncrypted),
        hasRefreshToken: Boolean(integration.refreshTokenEncrypted),
        demo: Boolean((integration.metadataJson as any)?.demo),
      },
    };
  }

  @UseGuards(JwtGuard)
  @Delete(":id")
  async disconnect(@Req() req: any, @Param("id") id: string) {
    const integration = await this.prisma.integration.findUnique({ where: { id } });
    if (!integration) return { ok: true };
    await this.prisma.integration.update({
      where: { id },
      data: { status: "DISCONNECTED", accessTokenEncrypted: null, refreshTokenEncrypted: null },
    });
    await this.prisma.auditLog.create({
      data: { workspaceId: integration.workspaceId, userId: req.user.id, action: "integration.disconnect", resource: id, platform: integration.platform },
    });
    return { ok: true };
  }

  private isConfigured(platform: string) {
    const map: Record<string, string | undefined> = {
      META: process.env.META_APP_ID,
      GOOGLE: process.env.GOOGLE_ADS_CLIENT_ID,
      TIKTOK: process.env.TIKTOK_APP_ID,
      LINKEDIN: process.env.LINKEDIN_CLIENT_ID,
      SHOPEE: process.env.SHOPEE_PARTNER_ID,
      TIKTOK_SHOP: process.env.TIKTOK_SHOP_PARTNER_APP_KEY,
      X: process.env.X_ADS_CLIENT_ID,
      PINTEREST: process.env.PINTEREST_CLIENT_ID,
      SNAPCHAT: process.env.SNAP_CLIENT_ID,
    };
    return Boolean(map[platform]);
  }
}
