import "../load-env";
import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtGuard } from "../common/jwt.guard";
import { DemoSeedService } from "../demo/demo-seed.service";
import { ConnectorRegistry } from "../connectors/registry";
import { SyncService } from "../sync/sync.service";
import { BullModule } from "@nestjs/bullmq";
import { QUEUE_NAMES } from "../sync/queues";

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_ACCESS_SECRET || "dev-access",
      signOptions: { expiresIn: (process.env.JWT_ACCESS_EXPIRES as any) || "15m" },
    }),
    BullModule.registerQueue(...QUEUE_NAMES.map((name) => ({ name }))),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtGuard, DemoSeedService, ConnectorRegistry, SyncService],
  exports: [AuthService, JwtGuard],
})
export class AuthModule {}
