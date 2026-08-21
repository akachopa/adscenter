import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BullModule } from "@nestjs/bullmq";
import { ScheduleModule } from "@nestjs/schedule";
import { PrismaModule } from "./prisma.module";
import { SyncProcessor } from "./sync/sync.processor";
import { SyncService } from "./sync/sync.service";
import { ConnectorRegistry } from "./connectors/registry";
import { AlertsService } from "./alerts/alerts.service";
import { AiService } from "./ai/ai.service";
import { QUEUE_NAMES } from "./sync/queues";
import { CronService } from "./sync/cron.service";

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ["../../.env", ".env"] }),
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL || "redis://127.0.0.1:6379" },
    }),
    BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name }))),
  ],
  providers: [
    ConnectorRegistry,
    SyncService,
    SyncProcessor,
    AlertsService,
    AiService,
    CronService,
  ],
})
export class WorkerModule {}
