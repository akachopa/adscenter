import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { deriveMetrics } from "@adscenter/shared";

@Controller("csv")
@UseGuards(JwtGuard)
export class CsvController {
  constructor(private prisma: PrismaService) {}

  @Post("import")
  async import(@Req() req: any, @Body() body: { filename?: string; rows: any[]; mapping?: Record<string, string> }) {
    const workspaceId = req.headers["x-workspace-id"];
    const rec = await this.prisma.csvImport.create({
      data: { workspaceId, filename: body.filename || "upload.csv", status: "RUNNING", mappingJson: body.mapping as any },
    });
    let n = 0;
    for (const row of body.rows || []) {
      const date = row.date || row.tanggal;
      const platform = String(row.platform || "DEMO").toUpperCase();
      const campaign = row.campaign || row.kampanye || "Imported";
      if (!date) continue;
      const metrics = deriveMetrics({
        spend: num(row.spend || row.biaya),
        impressions: num(row.impressions || row.impresi),
        clicks: num(row.clicks || row.klik),
        conversions: num(row.conversions || row.konversi),
        conversionValue: num(row.conversion_value || row.nilai),
      });
      const acc = await this.prisma.adAccount.findFirst({
        where: { integration: { workspaceId }, platform: platform as any },
      });
      let campaignId: string | undefined;
      if (acc) {
        const c = await this.prisma.campaign.upsert({
          where: { adAccountId_externalId: { adAccountId: acc.id, externalId: `csv_${campaign}` } },
          create: { adAccountId: acc.id, platform: platform as any, externalId: `csv_${campaign}`, name: campaign, status: "ACTIVE" },
          update: { name: campaign },
        });
        campaignId = c.id;
      }
      await this.prisma.metricDaily.upsert({
        where: {
          platform_entityType_entityId_date_breakdownHash: {
            platform: platform as any,
            entityType: "CAMPAIGN",
            entityId: campaignId || `csv_${campaign}`,
            date: new Date(date),
            breakdownHash: "csv",
          },
        },
        create: {
          workspaceId,
          platform: platform as any,
          adAccountId: acc?.id,
          campaignId,
          entityType: "CAMPAIGN",
          entityId: campaignId || `csv_${campaign}`,
          date: new Date(date),
          breakdownHash: "csv",
          spend: metrics.spend,
          impressions: metrics.impressions,
          clicks: metrics.clicks,
          conversions: metrics.conversions,
          conversionValue: metrics.conversionValue,
          ctr: metrics.ctr,
          cpc: metrics.cpc,
          cpm: metrics.cpm,
          cpa: metrics.cpa,
          roas: metrics.roas,
          rawMetricsJson: row,
        },
        update: {
          spend: metrics.spend,
          impressions: metrics.impressions,
          clicks: metrics.clicks,
          conversions: metrics.conversions,
          conversionValue: metrics.conversionValue,
        },
      });
      n++;
    }
    await this.prisma.csvImport.update({ where: { id: rec.id }, data: { status: "SUCCESS", rowsImported: n } });
    return { id: rec.id, imported: n };
  }

  @Get()
  list(@Req() req: any) {
    return this.prisma.csvImport.findMany({ where: { workspaceId: req.headers["x-workspace-id"] }, orderBy: { createdAt: "desc" } });
  }
}

function num(v: unknown) {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}
