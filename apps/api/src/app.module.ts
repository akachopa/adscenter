import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from "@nestjs/bullmq";
import { AuthModule } from "./auth/auth.module";
import { WorkspacesModule } from "./workspaces/workspaces.module";
import { IntegrationsModule } from "./integrations/integrations.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AlertsModule } from "./alerts/alerts.module";
import { AiModule } from "./ai/ai.module";
import { CompetitorsModule } from "./competitors/competitors.module";
import { HelpModule } from "./help/help.module";
import { AdminModule } from "./admin/admin.module";
import { HealthModule } from "./health/health.module";
import { BillingModule } from "./billing/billing.module";
import { CsvModule } from "./csv/csv.module";
import { ReportsModule } from "./reports/reports.module";
import { SearchModule } from "./search/search.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { QUEUE_NAMES } from "./sync/queues";
import { PrismaModule } from "./prisma.module";

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ["../../.env", ".env"] }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
      },
    }),
    BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name }))),
    AuthModule,
    WorkspacesModule,
    IntegrationsModule,
    AnalyticsModule,
    AlertsModule,
    AiModule,
    CompetitorsModule,
    HelpModule,
    AdminModule,
    HealthModule,
    BillingModule,
    CsvModule,
    ReportsModule,
    SearchModule,
    NotificationsModule,
  ],
})
export class AppModule {}
