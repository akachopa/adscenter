import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { num0 } from "../common/util";
import { deriveMetrics } from "@adscenter/shared";

@Injectable()
export class AiService {
  constructor(private prisma: PrismaService) {}

  async tools(workspaceId: string) {
    const to = new Date();
    const from = new Date(to.getTime() - 7 * 86400000);
    const prevFrom = new Date(from.getTime() - 7 * 86400000);
    const current = await this.agg(workspaceId, from, to);
    const previous = await this.agg(workspaceId, prevFrom, from);
    const platforms = await this.prisma.metricDaily.groupBy({
      by: ["platform"],
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from, lte: to } },
      _sum: { spend: true, conversionValue: true, conversions: true, clicks: true, impressions: true },
    });
    const camps = await this.prisma.metricDaily.groupBy({
      by: ["campaignId", "platform"],
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from, lte: to }, campaignId: { not: null } },
      _sum: { spend: true, conversions: true, conversionValue: true, clicks: true, impressions: true },
    });
    const ids = camps.map((c) => c.campaignId!);
    const names = await this.prisma.campaign.findMany({ where: { id: { in: ids } } });
    const nmap = new Map(names.map((c) => [c.id, c]));
    const rankings = camps
      .map((c) => ({
        id: c.campaignId,
        name: nmap.get(c.campaignId!)?.name,
        platform: c.platform,
        ...deriveMetrics({
          spend: num0(c._sum.spend),
          conversions: num0(c._sum.conversions),
          conversionValue: num0(c._sum.conversionValue),
          clicks: num0(c._sum.clicks),
          impressions: num0(c._sum.impressions),
        }),
      }))
      .sort((a, b) => (b.spend || 0) - (a.spend || 0));
    return {
      get_overview_metrics: current,
      compare_periods: { current, previous },
      get_platform_breakdown: platforms.map((p) => ({
        platform: p.platform,
        ...deriveMetrics({
          spend: num0(p._sum.spend),
          conversionValue: num0(p._sum.conversionValue),
          conversions: num0(p._sum.conversions),
          clicks: num0(p._sum.clicks),
          impressions: num0(p._sum.impressions),
        }),
      })),
      get_campaign_rankings: rankings.slice(0, 8),
      get_budget_pacing: await this.pacing(workspaceId),
    };
  }

  async chat(workspaceId: string, message: string, userId?: string) {
    const evidence = await this.tools(workspaceId);
    const { current, previous } = evidence.compare_periods as any;
    const pct = (a?: number, b?: number) => (a != null && b ? ((a - b) / Math.abs(b)) * 100 : null);
    const facts = [
      `Spend 7h: ${fmt(current.spend)} (Δ ${pct(current.spend, previous.spend)?.toFixed(1)}%)`,
      `Nilai konversi: ${fmt(current.conversionValue)}`,
      `ROAS: ${current.roas?.toFixed(2)} (sebelumnya ${previous.roas?.toFixed(2)})`,
      `CPA: ${fmt(current.cpa)}`,
      ...(evidence.get_platform_breakdown as any[]).map(
        (p) => `${p.platform}: spend ${fmt(p.spend)}, ROAS ${p.roas?.toFixed(2) ?? "—"}`,
      ),
    ];
    const recs = [
      "Jangan jumlahkan ROAS lintas platform secara naif — ini Platform ROAS, bukan blended CRM.",
      "AI bersifat read-only: tidak bisa pause campaign atau ubah budget tanpa alur approval di masa depan.",
    ];
    const worst = (evidence.get_campaign_rankings as any[]).filter((c) => (c.roas || 0) < 1.2).slice(0, 3);
    if (worst.length) recs.unshift(`Periksa campaign: ${worst.map((w) => w.name).join(", ")}`);

    let answer = `Berdasarkan metrik terstruktur (bukan raw dump):\n\n${facts.map((f) => `• ${f}`).join("\n")}\n\nRekomendasi:\n${recs.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;

    if (process.env.OPENAI_API_KEY) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
            temperature: 0.2,
            messages: [
              {
                role: "system",
                content:
                  "Kamu AI Ads Analyst AdsCenter. Hanya gunakan evidence JSON. Jangan klaim kausal pasti. Rekomendasi read-only. Bahasa Indonesia.",
              },
              { role: "user", content: `${message}\n\nEVIDENCE:\n${JSON.stringify(evidence).slice(0, 12000)}` },
            ],
          }),
        });
        const json = await res.json();
        if (json.choices?.[0]?.message?.content) answer = json.choices[0].message.content;
      } catch {
        /* fallback template */
      }
    }

    const chat = await this.prisma.aiChat.create({
      data: {
        workspaceId,
        userId,
        title: message.slice(0, 80),
        messages: [
          { role: "user", content: message },
          { role: "assistant", content: answer, evidence },
        ] as any,
      },
    });
    return { id: chat.id, answer, evidence };
  }

  async generateDailyBrief(workspaceId: string) {
    const evidence = await this.tools(workspaceId);
    const cur = evidence.get_overview_metrics as any;
    const platforms = evidence.get_platform_breakdown as any[];
    const summary = `Spend ${fmt(cur.spend)}. Nilai ${fmt(cur.conversionValue)}. ROAS ${cur.roas?.toFixed(2) ?? "—"}. Mix: ${platforms.map((p) => p.platform).join(", ")}.`;
    return this.prisma.aiInsight.create({
      data: {
        workspaceId,
        type: "DAILY_BRIEF",
        severity: "INFO",
        periodStart: new Date(Date.now() - 7 * 86400000),
        periodEnd: new Date(),
        title: "Performance Today",
        summary,
        evidenceJson: evidence as any,
        recommendationJson: ["Review campaign ROAS terendah", "Cek pacing budget", "Putar creative yang fatigue"],
        model: process.env.OPENAI_API_KEY ? process.env.OPENAI_MODEL : "evidence-template",
      },
    });
  }

  private async agg(workspaceId: string, from: Date, to: Date) {
    const r = await this.prisma.metricDaily.aggregate({
      where: { workspaceId, entityType: "CAMPAIGN", date: { gte: from, lte: to } },
      _sum: { spend: true, conversionValue: true, conversions: true, clicks: true, impressions: true },
    });
    return deriveMetrics({
      spend: num0(r._sum.spend),
      conversionValue: num0(r._sum.conversionValue),
      conversions: num0(r._sum.conversions),
      clicks: num0(r._sum.clicks),
      impressions: num0(r._sum.impressions),
    });
  }

  private async pacing(workspaceId: string) {
    const ws = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    return { monthlyBudget: ws?.monthlyBudget };
  }
}

function fmt(n?: number | null) {
  if (n == null) return "—";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}
