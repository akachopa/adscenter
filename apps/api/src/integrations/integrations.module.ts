import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { IntegrationsController } from "./integrations.controller";
import { ConnectorRegistry } from "../connectors/registry";
import { SyncService } from "../sync/sync.service";
import { QUEUE_NAMES } from "../sync/queues";

@Module({
  imports: [BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name })))],
  controllers: [IntegrationsController],
  providers: [ConnectorRegistry, SyncService],
  exports: [ConnectorRegistry, SyncService],
})
export class IntegrationsModule {}
