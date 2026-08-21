import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("reports")
@UseGuards(JwtGuard)
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.scheduledReport.findMany({ where: { workspaceId: req.headers["x-workspace-id"] } });
  }

  @Post()
  create(@Req() req: any, @Body() body: any) {
    return this.prisma.scheduledReport.create({
      data: {
        workspaceId: req.headers["x-workspace-id"],
        name: body.name,
        cadence: body.cadence || "WEEKLY",
        recipients: body.recipients || [],
      },
    });
  }
}
