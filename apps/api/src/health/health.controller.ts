import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../prisma.service";

@Controller("health")
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async health() {
    let db = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = true;
    } catch {
      db = false;
    }
    return { ok: db, db, redis: Boolean(process.env.REDIS_URL), ts: new Date().toISOString() };
  }
}
