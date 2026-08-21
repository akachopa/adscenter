import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { num0 } from "../common/util";

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  async evaluateWorkspace(workspaceId: string) {
    const rules = await this.prisma.alertRule.findMany({ where: { workspaceId, enabled: true } });
    const to = new Date();
    const from = new Date(to.getTime() - 86400000);
    const agg = await this.prisma.metricDaily.aggregate({
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from, lte: to } },
      _sum: { spend: true, conversions: true, conversionValue: true, clicks: true, impressions: true },
    });
    const spend = num0(agg._sum.spend);
    const conversions = num0(agg._sum.conversions);
    const value = num0(agg._sum.conversionValue);
    const clicks = num0(agg._sum.clicks);
    const impressions = num0(agg._sum.impressions);
    const roas = spend ? value / spend : 0;
    const cpa = conversions ? spend / conversions : spend;
    const ctr = impressions ? (clicks / impressions) * 100 : 0;
    const stale = await this.prisma.integration.findMany({
      where: { workspaceId, status: { not: "DISCONNECTED" } },
    });
    const hoursSince = stale.map((s) => (s.lastSyncAt ? (Date.now() - s.lastSyncAt.getTime()) / 3600000 : 99));
    const maxHours = hoursSince.length ? Math.max(...hoursSince) : 0;

    const created: any[] = [];
    for (const rule of rules) {
      const metricMap: Record<string, number> = {
        conversions,
        spend,
        roas,
        cpa,
        ctr,
        hours_since_sync: maxHours,
        ctr_drop_pct: 0,
      };
      const val = metricMap[rule.metric] ?? 0;
      if (rule.minimumSpend && spend < Number(rule.minimumSpend)) continue;
      const th = Number(rule.threshold);
      let hit = false;
      if (rule.operator === "gt") hit = val > th;
      if (rule.operator === "lt") hit = val < th;
      if (rule.operator === "eq") hit = val === th;
      if (rule.operator === "gte") hit = val >= th;
      if (rule.operator === "lte") hit = val <= th;
      if (!hit) continue;
      const exists = await this.prisma.alert.findFirst({
        where: { alertRuleId: rule.id, triggeredAt: { gte: from } },
      });
      if (exists) continue;
      created.push(
        await this.prisma.alert.create({
          data: {
            workspaceId,
            alertRuleId: rule.id,
            severity: rule.metric === "conversions" || rule.metric === "hours_since_sync" ? "CRITICAL" : "WARNING",
            title: rule.name,
            message: `${rule.metric} ${rule.operator} ${th}. Nilai saat ini: ${val.toFixed(2)}`,
            contextJson: { spend, conversions, roas, cpa },
          },
        }),
      );
    }

    const tracking = await this.prisma.metricDaily.findMany({
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from } },
      take: 500,
    });
    for (const row of tracking) {
      const spendR = num0(row.spend);
      const imp = num0(row.impressions);
      const clk = num0(row.clicks);
      if (spendR > 0 && imp === 0) {
        await this.prisma.aiInsight.create({
          data: {
            workspaceId,
            type: "TRACKING_ISSUE",
            severity: "WARNING",
            periodStart: from,
            periodEnd: to,
            title: "Spend tanpa impression",
            summary: `Entity ${row.entityId} punya spend tanpa impression — kemungkinan tracking, bukan performa bisnis.`,
          },
        });
      }
      if (clk > imp && imp > 0) {
        await this.prisma.aiInsight.create({
          data: {
            workspaceId,
            type: "TRACKING_ISSUE",
            severity: "WARNING",
            periodStart: from,
            periodEnd: to,
            title: "Clicks > impressions",
            summary: `Entity ${row.entityId} — data tidak konsisten.`,
          },
        });
      }
    }
    return created;
  }
}
