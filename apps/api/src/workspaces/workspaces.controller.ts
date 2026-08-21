import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { IsOptional, IsString } from "class-validator";
import { JwtGuard } from "../common/jwt.guard";
import { PrismaService } from "../prisma.service";
import { slugify } from "../common/util";

class CreateCompanyDto {
  @IsString() name: string;
  @IsOptional() @IsString() industry?: string;
  @IsOptional() @IsString() country?: string;
}
class InviteDto {
  @IsString() email: string;
  @IsOptional() @IsString() role?: string;
}

@Controller()
@UseGuards(JwtGuard)
export class WorkspacesController {
  constructor(private prisma: PrismaService) {}

  @Get("workspaces")
  async list(@Req() req: any) {
    const rows = await this.prisma.workspaceMember.findMany({
      where: { userId: req.user.id },
      include: { workspace: true },
    });
    return rows.map((r) => ({ ...r.workspace, role: r.role }));
  }

  @Post("workspaces")
  async create(@Req() req: any, @Body() body: { name: string }) {
    let slug = slugify(body.name);
    let i = 1;
    while (await this.prisma.workspace.findUnique({ where: { slug } })) slug = `${slugify(body.name)}-${i++}`;
    return this.prisma.workspace.create({
      data: {
        name: body.name,
        slug,
        members: { create: { userId: req.user.id, role: "OWNER" } },
        subscription: { create: { plan: "STARTER", status: "TRIALING" } },
      },
    });
  }

  @Get("workspaces/current")
  async current(@Req() req: any) {
    const id = req.headers["x-workspace-id"];
    if (!id) return null;
    const ws = await this.prisma.workspace.findUnique({
      where: { id },
      include: { companies: { include: { brands: true } }, subscription: true, _count: { select: { integrations: true } } },
    });
    const member = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: id, userId: req.user.id } },
    });
    return { ...ws, role: member?.role };
  }

  @Patch("workspaces/current")
  async update(@Req() req: any, @Body() body: any) {
    const id = req.headers["x-workspace-id"];
    return this.prisma.workspace.update({
      where: { id },
      data: {
        name: body.name,
        timezone: body.timezone,
        defaultCurrency: body.defaultCurrency,
        monthlyBudget: body.monthlyBudget,
        agencyMode: body.agencyMode,
      },
    });
  }

  @Get("workspaces/current/members")
  members(@Req() req: any) {
    return this.prisma.workspaceMember.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });
  }

  @Post("workspaces/current/invites")
  async invite(@Req() req: any, @Body() dto: InviteDto) {
    const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
    return this.prisma.invitation.create({
      data: {
        workspaceId: req.headers["x-workspace-id"],
        email: dto.email.toLowerCase(),
        role: (dto.role as any) || "VIEWER",
        token,
        expiresAt: new Date(Date.now() + 7 * 86400000),
        invitedById: req.user.id,
      },
    });
  }

  @Get("companies")
  companies(@Req() req: any) {
    return this.prisma.company.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      include: { brands: true },
      orderBy: { createdAt: "asc" },
    });
  }

  @Post("companies")
  createCompany(@Req() req: any, @Body() dto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: { workspaceId: req.headers["x-workspace-id"], name: dto.name, industry: dto.industry, country: dto.country || "ID" },
    });
  }

  @Post("companies/:id/brands")
  brand(@Param("id") id: string, @Body() body: { name: string; domain?: string }) {
    return this.prisma.brand.create({ data: { companyId: id, name: body.name, domain: body.domain } });
  }

  @Get("audit-logs")
  logs(@Req() req: any, @Query("limit") limit?: string) {
    return this.prisma.auditLog.findMany({
      where: { workspaceId: req.headers["x-workspace-id"] },
      orderBy: { createdAt: "desc" },
      take: Number(limit) || 50,
    });
  }
}
