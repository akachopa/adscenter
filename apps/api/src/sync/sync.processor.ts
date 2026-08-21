import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { Logger } from "@nestjs/common";
import { SyncService } from "./sync.service";
import { AlertsService } from "../alerts/alerts.service";
import { AiService } from "../ai/ai.service";
import { PrismaService } from "../prisma.service";

@Processor("integration.sync.entities")
export class SyncProcessor extends WorkerHost {
  private log = new Logger(SyncProcessor.name);
  constructor(
    private sync: SyncService,
    private alerts: AlertsService,
    private ai: AiService,
    private prisma: PrismaService,
  ) {
    super();
  }

  async process(job: Job<{ integrationId?: string; workspaceId?: string }>) {
    this.log.log(`job ${job.name} ${job.id}`);
    if (job.name === "initial" && job.data.integrationId) {
      await this.sync.runInitial(job.data.integrationId);
      const integ = await this.prisma.integration.findUnique({ where: { id: job.data.integrationId } });
      if (integ) {
        await this.alerts.evaluateWorkspace(integ.workspaceId);
        await this.ai.generateDailyBrief(integ.workspaceId);
      }
    }
    if (job.name === "incremental" && job.data.integrationId) {
      await this.sync.runInitial(job.data.integrationId);
    }
  }
}
