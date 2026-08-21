import { Controller, Get, Patch, Param, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("notifications")
@UseGuards(JwtGuard)
export class NotificationsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: "desc" }, take: 30 });
  }

  @Patch(":id/read")
  read(@Param("id") id: string) {
    return this.prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  }

  @Get("preferences")
  async prefs(@Req() req: any) {
    const workspaceId = req.headers["x-workspace-id"];
    return (
      (await this.prisma.notificationPreference.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: req.user.id } },
      })) || { criticalOnly: false, warnings: true, dailyDigest: true }
    );
  }
}
