import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { AiService } from "./ai.service";

@Controller()
@UseGuards(JwtGuard)
export class AiController {
  constructor(
    private prisma: PrismaService,
    private ai: AiService,
  ) {}

  @Get("ai/insights")
  insights(@Req() req: any) {
    return this.prisma.aiInsight.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  @Post("ai/insights/generate")
  generate(@Req() req: any) {
    return this.ai.generateDailyBrief(req.headers["x-workspace-id"]);
  }

  @Post("ai/chat")
  chat(@Req() req: any, @Body() body: { message: string }) {
    return this.ai.chat(req.headers["x-workspace-id"], body.message, req.user.id);
  }

  @Get("ai/chats")
  chats(@Req() req: any) {
    return this.prisma.aiChat.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }
}
