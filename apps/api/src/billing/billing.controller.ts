import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { PLANS } from "@adscenter/shared";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";

@Controller("billing")
@UseGuards(JwtGuard)
export class BillingController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async get(@Req() req: any) {
    const workspaceId = req.headers["x-workspace-id"];
    const sub = await this.prisma.subscription.findUnique({ where: { workspaceId } });
    const ws = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    const accounts = await this.prisma.adAccount.count({ where: { integration: { workspaceId } } });
    const companies = await this.prisma.company.count({ where: { workspaceId } });
    const plan = PLANS[ws?.plan || "STARTER"];
    return { subscription: sub, plan, usage: { accounts, companies, accountLimit: plan.adAccounts, companyLimit: plan.companies } };
  }

  @Post("plan")
  async change(@Req() req: any, @Body() body: { plan: "STARTER" | "GROWTH" | "AGENCY" }) {
    const workspaceId = req.headers["x-workspace-id"];
    await this.prisma.workspace.update({ where: { id: workspaceId }, data: { plan: body.plan, agencyMode: body.plan === "AGENCY" } });
    return this.prisma.subscription.upsert({
      where: { workspaceId },
      create: { workspaceId, plan: body.plan, status: "ACTIVE" },
      update: { plan: body.plan, status: "ACTIVE" },
    });
  }
}
