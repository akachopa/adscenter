import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PrismaService } from "../prisma.service";
import { AlertsService } from "../alerts/alerts.service";
import { AiService } from "../ai/ai.service";

@Injectable()
export class CronService {
  private log = new Logger(CronService.name);
  constructor(
    private prisma: PrismaService,
    private alerts: AlertsService,
    private ai: AiService,
    @InjectQueue("integration.sync.entities") private q: Queue,
  ) {}

  @Cron("*/30 * * * *")
  async incremental() {
    const list = await this.prisma.integration.findMany({
      where: { status: { in: ["READY", "CONNECTED", "SYNCING"] } },
      take: 50,
    });
    for (const i of list) {
      await this.q.add("incremental", { integrationId: i.id }, { jobId: `inc-${i.id}-${Date.now()}`, removeOnComplete: 50 });
    }
    this.log.log(`queued incremental ${list.length}`);
  }

  @Cron("15 * * * *")
  async evaluateAlerts() {
    const ws = await this.prisma.workspace.findMany({ select: { id: true }, take: 100 });
    for (const w of ws) await this.alerts.evaluateWorkspace(w.id);
  }

  @Cron("0 7 * * *")
  async dailyAi() {
    const ws = await this.prisma.workspace.findMany({ select: { id: true }, take: 100 });
    for (const w of ws) await this.ai.generateDailyBrief(w.id);
  }
}
