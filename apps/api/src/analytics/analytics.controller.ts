import { Controller, Get, Param, Query, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { num, num0 } from "../common/util";
import { deriveMetrics, type CanonicalMetrics } from "@adscenter/shared";

@Controller()
@UseGuards(JwtGuard)
export class AnalyticsController {
  constructor(private prisma: PrismaService) {}

  private range(q: { from?: string; to?: string }) {
    const to = q.to ? new Date(q.to) : new Date();
    const from = q.from ? new Date(q.from) : new Date(to.getTime() - 29 * 86400000);
    return { from, to };
  }

  private ws(req: any) {
    return req.headers["x-workspace-id"] as string;
  }

  @Get("analytics/overview")
  async overview(@Req() req: any, @Query() q: any) {
    const { from, to } = this.range(q);
    const prevTo = new Date(from.getTime() - 86400000);
    const prevFrom = new Date(prevTo.getTime() - (to.getTime() - from.getTime()));
    const workspaceId = this.ws(req);
    const [current, previous, series, platforms, lastSync, activeCamps] = await Promise.all([
      this.agg(workspaceId, from, to, q.platform, q.companyId),
      this.agg(workspaceId, prevFrom, prevTo, q.platform, q.companyId),
      this.series(workspaceId, from, to, q.platform),
      this.byPlatform(workspaceId, from, to),
      this.prisma.integration.findFirst({ where: { workspaceId }, orderBy: { lastSyncAt: "desc" } }),
      this.prisma.campaign.count({ where: { status: "ACTIVE", adAccount: { integration: { workspaceId } } } }),
    ]);
    const freshness = lastSync?.lastSyncAt
      ? Date.now() - lastSync.lastSyncAt.getTime() < 2 * 3600000
        ? "Fresh"
        : Date.now() - lastSync.lastSyncAt.getTime() < 12 * 3600000
          ? "Delayed"
          : "Stale"
      : "Syncing";
    return {
      current,
      previous,
      delta: delta(current, previous),
      series,
      platforms,
      activeCampaigns: activeCamps,
      lastUpdated: lastSync?.lastSyncAt,
      freshness,
    };
  }

  @Get("analytics/platforms")
  platforms(@Req() req: any, @Query() q: any) {
    const { from, to } = this.range(q);
    return this.byPlatform(this.ws(req), from, to);
  }

  @Get("analytics/live")
  async live(@Req() req: any) {
    const workspaceId = this.ws(req);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const rows = await this.prisma.metricDaily.findMany({
      where: { workspaceId, entityType: "CAMPAIGN", date: today },
      include: { campaign: { include: { adAccount: true } } },
    });
    return rows.map((r) => ({
      platform: r.platform,
      campaignId: r.campaignId,
      campaign: r.campaign?.name,
      status: r.campaign?.status,
      spend: num(r.spend),
      conversions: num(r.conversions),
      cpa: num(r.cpa),
      roas: num(r.roas),
      lastSync: r.updatedAt,
    }));
  }

  @Get("analytics/campaigns")
  async campaigns(@Req() req: any, @Query() q: any) {
    const { from, to } = this.range(q);
    const workspaceId = this.ws(req);
    const metrics = await this.prisma.metricDaily.groupBy({
      by: ["campaignId", "platform"],
      where: {
        workspaceId,
        entityType: "CAMPAIGN",
        date: { gte: from, lte: to },
        campaignId: { not: null },
        ...(q.platform ? { platform: q.platform } : {}),
      },
      _sum: {
        spend: true,
        impressions: true,
        clicks: true,
        conversions: true,
        conversionValue: true,
        reach: true,
        leads: true,
        purchases: true,
      },
    });
    const ids = metrics.map((m) => m.campaignId!).filter(Boolean);
    const camps = await this.prisma.campaign.findMany({
      where: { id: { in: ids } },
      include: { adAccount: { include: { integration: { include: { company: true } } } } },
    });
    const map = new Map(camps.map((c) => [c.id, c]));
    return metrics
      .map((m) => {
        const c = map.get(m.campaignId!);
        const metrics = deriveMetrics({
          spend: num(m._sum.spend),
          impressions: num(m._sum.impressions),
          clicks: num(m._sum.clicks),
          conversions: num(m._sum.conversions),
          conversionValue: num(m._sum.conversionValue),
          reach: num(m._sum.reach),
          leads: num(m._sum.leads),
          purchases: num(m._sum.purchases),
        });
        return {
          id: m.campaignId,
          platform: m.platform,
          name: c?.name,
          status: c?.status,
          objective: c?.objective,
          dailyBudget: num(c?.dailyBudget),
          company: c?.adAccount.integration.company?.name,
          account: c?.adAccount.name,
          ...metrics,
        };
      })
      .sort((a, b) => (b.spend || 0) - (a.spend || 0));
  }

  @Get("campaigns/:id")
  async campaignDetail(@Param("id") id: string, @Query() q: any) {
    const { from, to } = this.range(q);
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        adAccount: { include: { integration: { include: { company: true } } } },
        adGroups: { include: { ads: { include: { creative: true } } } },
        changes: { orderBy: { detectedAt: "desc" }, take: 20 },
      },
    });
    const series = await this.prisma.metricDaily.findMany({
      where: { campaignId: id, entityType: "CAMPAIGN", date: { gte: from, lte: to } },
      orderBy: { date: "asc" },
    });
    const totals = deriveMetrics(
      series.reduce(
        (a, r) => ({
          spend: num0(a.spend) + num0(r.spend),
          impressions: num0(a.impressions) + num0(r.impressions),
          clicks: num0(a.clicks) + num0(r.clicks),
          conversions: num0(a.conversions) + num0(r.conversions),
          conversionValue: num0(a.conversionValue) + num0(r.conversionValue),
        }),
        {} as CanonicalMetrics,
      ),
    );
    return { campaign, totals, series: series.map((s) => ({ date: s.date, ...pick(s) })) };
  }

  @Get("analytics/ad-groups")
  async adGroups(@Req() req: any, @Query() q: any) {
    return this.entityTable(this.ws(req), "AD_GROUP", q);
  }

  @Get("analytics/ads")
  async ads(@Req() req: any, @Query() q: any) {
    return this.entityTable(this.ws(req), "AD", q);
  }

  @Get("analytics/creatives")
  async creatives(@Req() req: any, @Query() q: any) {
    const workspaceId = this.ws(req);
    const { from, to } = this.range(q);
    const ads = await this.prisma.ad.findMany({
      where: { creativeId: { not: null }, adGroup: { campaign: { adAccount: { integration: { workspaceId } } } } },
      include: { creative: true, adGroup: { include: { campaign: true } }, metrics: { where: { date: { gte: from, lte: to }, entityType: "AD" } } },
      take: 200,
    });
    return ads.map((a) => {
      const m = deriveMetrics(
        a.metrics.reduce(
          (acc, r) => ({
            spend: num0(acc.spend) + num0(r.spend),
            impressions: num0(acc.impressions) + num0(r.impressions),
            clicks: num0(acc.clicks) + num0(r.clicks),
            conversions: num0(acc.conversions) + num0(r.conversions),
            conversionValue: num0(acc.conversionValue) + num0(r.conversionValue),
          }),
          {} as CanonicalMetrics,
        ),
      );
      return {
        id: a.creative?.id,
        adId: a.id,
        platform: a.adGroup.campaign.platform,
        campaign: a.adGroup.campaign.name,
        name: a.name,
        ...a.creative,
        ...m,
      };
    });
  }

  @Get("analytics/budget")
  async budget(@Req() req: any) {
    const workspaceId = this.ws(req);
    const ws = await this.prisma.workspace.findUnique({ where: { id: workspaceId }, include: { budgets: true } });
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
    const day = now.getUTCDate();
    const spend = await this.prisma.metricDaily.aggregate({
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: start, lte: now } },
      _sum: { spend: true },
    });
    const actual = num0(spend._sum.spend);
    const monthly = num0(ws?.monthlyBudget) || num0(ws?.budgets.find((b) => b.scopeType === "WORKSPACE")?.amount);
    const expected = monthly ? (monthly * day) / daysInMonth : 0;
    const projected = day ? (actual / day) * daysInMonth : 0;
    const variance = monthly ? projected - monthly : 0;
    let status: "ON_TRACK" | "UNDERSPEND" | "OVERSPEND" | "CRITICAL" = "ON_TRACK";
    if (monthly && projected > monthly * 1.15) status = "CRITICAL";
    else if (monthly && projected > monthly * 1.05) status = "OVERSPEND";
    else if (monthly && projected < monthly * 0.8) status = "UNDERSPEND";
    const byPlatform = await this.byPlatform(workspaceId, start, now);
    return {
      monthly,
      actual,
      expected,
      remaining: monthly ? monthly - actual : null,
      spendVelocity: expected ? actual / expected : null,
      projected,
      variance,
      status,
      byPlatform,
    };
  }

  @Get("landing-pages")
  landingPages(@Req() req: any) {
    return this.prisma.landingPage.findMany({ where: { workspaceId: this.ws(req) } });
  }

  @Get("analytics/export")
  async exportCsv(@Req() req: any, @Query() q: any) {
    const rows = await this.campaigns(req, q);
    const header = "platform,campaign,status,spend,impressions,clicks,conversions,conversion_value,ctr,cpc,cpa,roas";
    const lines = (rows as any[]).map((r) =>
      [r.platform, csv(r.name), r.status, r.spend, r.impressions, r.clicks, r.conversions, r.conversionValue, r.ctr, r.cpc, r.cpa, r.roas].join(","),
    );
    return { csv: [header, ...lines].join("\n") };
  }

  private async agg(workspaceId: string, from: Date, to: Date, platform?: string, _companyId?: string): Promise<CanonicalMetrics> {
    const r = await this.prisma.metricDaily.aggregate({
      where: {
        workspaceId,
        entityType: "CAMPAIGN",
        date: { gte: from, lte: to },
        ...(platform ? { platform: platform as any } : {}),
      },
      _sum: {
        spend: true,
        impressions: true,
        clicks: true,
        conversions: true,
        conversionValue: true,
        reach: true,
        leads: true,
        purchases: true,
        videoViews: true,
      },
    });
    return deriveMetrics({
      spend: num(r._sum.spend),
      impressions: num(r._sum.impressions),
      clicks: num(r._sum.clicks),
      conversions: num(r._sum.conversions),
      conversionValue: num(r._sum.conversionValue),
      reach: num(r._sum.reach),
      leads: num(r._sum.leads),
      purchases: num(r._sum.purchases),
      videoViews: num(r._sum.videoViews),
    });
  }

  private async series(workspaceId: string, from: Date, to: Date, platform?: string) {
    const rows = await this.prisma.metricDaily.groupBy({
      by: ["date"],
      where: {
        workspaceId,
        entityType: "CAMPAIGN",
        date: { gte: from, lte: to },
        ...(platform ? { platform: platform as any } : {}),
      },
      _sum: { spend: true, conversionValue: true, conversions: true, clicks: true, impressions: true },
      orderBy: { date: "asc" },
    });
    return rows.map((r) =>
      deriveMetrics({
        spend: num(r._sum.spend),
        conversionValue: num(r._sum.conversionValue),
        conversions: num(r._sum.conversions),
        clicks: num(r._sum.clicks),
        impressions: num(r._sum.impressions),
      }) && {
        date: r.date,
        ...deriveMetrics({
          spend: num(r._sum.spend),
          conversionValue: num(r._sum.conversionValue),
          conversions: num(r._sum.conversions),
          clicks: num(r._sum.clicks),
          impressions: num(r._sum.impressions),
        }),
      },
    );
  }

  private async byPlatform(workspaceId: string, from: Date, to: Date) {
    const rows = await this.prisma.metricDaily.groupBy({
      by: ["platform"],
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from, lte: to } },
      _sum: { spend: true, conversionValue: true, conversions: true, clicks: true, impressions: true },
    });
    return rows.map((r) => ({
      platform: r.platform,
      ...deriveMetrics({
        spend: num(r._sum.spend),
        conversionValue: num(r._sum.conversionValue),
        conversions: num(r._sum.conversions),
        clicks: num(r._sum.clicks),
        impressions: num(r._sum.impressions),
      }),
    }));
  }

  private async entityTable(workspaceId: string, entityType: "AD_GROUP" | "AD", q: any) {
    const { from, to } = this.range(q);
    const grouped = await this.prisma.metricDaily.groupBy({
      by: ["entityId", "platform"],
      where: { workspaceId, entityType, date: { gte: from, lte: to } },
      _sum: { spend: true, impressions: true, clicks: true, conversions: true, conversionValue: true },
    });
    return grouped
      .map((g) => ({
        id: g.entityId,
        platform: g.platform,
        ...deriveMetrics({
          spend: num(g._sum.spend),
          impressions: num(g._sum.impressions),
          clicks: num(g._sum.clicks),
          conversions: num(g._sum.conversions),
          conversionValue: num(g._sum.conversionValue),
        }),
      }))
      .sort((a, b) => (b.spend || 0) - (a.spend || 0));
  }
}

function pick(s: any) {
  return {
    spend: num(s.spend),
    impressions: num(s.impressions),
    clicks: num(s.clicks),
    conversions: num(s.conversions),
    conversionValue: num(s.conversionValue),
    roas: num(s.roas),
    cpa: num(s.cpa),
    ctr: num(s.ctr),
  };
}

function delta(cur: CanonicalMetrics, prev: CanonicalMetrics) {
  const keys: (keyof CanonicalMetrics)[] = ["spend", "conversionValue", "conversions", "roas", "cpa", "clicks", "ctr"];
  const out: Record<string, number | null> = {};
  for (const k of keys) {
    const a = cur[k];
    const b = prev[k];
    if (a == null || b == null || b === 0) out[k] = null;
    else out[k] = ((a - b) / Math.abs(b)) * 100;
  }
  return out;
}

function csv(v: unknown) {
  const s = String(v ?? "");
  if (s.includes(",") || s.includes('"')) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
