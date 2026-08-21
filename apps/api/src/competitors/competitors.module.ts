import { Module } from "@nestjs/common";
import { CompetitorsController } from "./competitors.controller";
import { ConnectorRegistry } from "../connectors/registry";

@Module({
  controllers: [CompetitorsController],
  providers: [ConnectorRegistry],
})
export class CompetitorsModule {}
