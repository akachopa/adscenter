import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { AlertsService } from "./alerts.service";

@Controller()
@UseGuards(JwtGuard)
export class AlertsController {
  constructor(
    private prisma: PrismaService,
    private alerts: AlertsService,
  ) {}

  @Get("alerts")
  list(@Req() req: any) {
    return this.prisma.alert.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      orderBy: { triggeredAt: "desc" },
      take: 100,
    });
  }

  @Patch("alerts/:id/ack")
  ack(@Param("id") id: string) {
    return this.prisma.alert.update({ where: { id }, data: { acknowledgedAt: new Date() } });
  }

  @Get("alert-rules")
  rules(@Req() req: any) {
    return this.prisma.alertRule.findMany({ where: { workspaceId: req.headers["x-workspace-id"] } });
  }

  @Post("alert-rules")
  create(@Req() req: any, @Body() body: any) {
    return this.prisma.alertRule.create({
      data: {
        workspaceId: req.headers["x-workspace-id"],
        name: body.name,
        metric: body.metric,
        operator: body.operator,
        threshold: body.threshold,
        window: body.window || "1d",
        minimumSpend: body.minimumSpend,
        channelsJson: body.channels || ["in_app"],
      },
    });
  }

  @Post("alerts/evaluate")
  evaluate(@Req() req: any) {
    return this.alerts.evaluateWorkspace(req.headers["x-workspace-id"]);
  }
}
