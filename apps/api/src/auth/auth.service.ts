import { Injectable, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { PrismaService } from "../prisma.service";
import { slugify } from "../common/util";
import { DemoSeedService } from "../demo/demo-seed.service";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private demo: DemoSeedService,
  ) {}

  async register(input: { name: string; email: string; password: string; workspaceName?: string; seedDemo?: boolean }) {
    const email = input.email.toLowerCase().trim();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new BadRequestException("Email sudah terdaftar");
    const passwordHash = await bcrypt.hash(input.password, 12);
    const admins = (process.env.PLATFORM_ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase());
    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        isPlatformAdmin: admins.includes(email),
      },
    });
    const base = slugify(input.workspaceName || `${input.name}-ads`);
    let slug = base || "workspace";
    let i = 1;
    while (await this.prisma.workspace.findUnique({ where: { slug } })) {
      slug = `${base}-${i++}`;
    }
    const workspace = await this.prisma.workspace.create({
      data: {
        name: input.workspaceName || `${input.name}'s Workspace`,
        slug,
        plan: "GROWTH",
        agencyMode: false,
        members: { create: { userId: user.id, role: "OWNER" } },
        subscription: {
          create: { plan: "GROWTH", status: "TRIALING", trialEndsAt: new Date(Date.now() + 14 * 86400000) },
        },
      },
    });
    const seedDemo = input.seedDemo ?? process.env.ENABLE_DEMO_MODE === "true";
    if (seedDemo) await this.demo.seedWorkspace(workspace.id, user.id);
    const tokens = await this.issue(user.id);
    return { user: this.safe(user), workspace, ...tokens };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user?.passwordHash) throw new UnauthorizedException("Email atau password salah");
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Email atau password salah");
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId: user.id },
      include: { workspace: true },
    });
    const tokens = await this.issue(user.id);
    return { user: this.safe(user), workspaces: memberships.map((m) => ({ ...m.workspace, role: m.role })), ...tokens };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
    });
    return { user: this.safe(user), workspaces: memberships.map((m) => ({ ...m.workspace, role: m.role })) };
  }

  async refresh(raw: string) {
    const tokenHash = createHash("sha256").update(raw).digest("hex");
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) throw new UnauthorizedException("Refresh token tidak valid");
    await this.prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
    return this.issue(row.userId);
  }

  async logout(raw?: string) {
    if (!raw) return;
    const tokenHash = createHash("sha256").update(raw).digest("hex");
    await this.prisma.refreshToken.updateMany({ where: { tokenHash }, data: { revokedAt: new Date() } });
  }

  private async issue(userId: string) {
    const accessToken = await this.jwt.signAsync({ sub: userId });
    const refresh = randomBytes(48).toString("hex");
    const tokenHash = createHash("sha256").update(refresh).digest("hex");
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 30 * 86400000),
      },
    });
    return { accessToken, refreshToken: refresh };
  }

  private safe(user: { id: string; name: string; email: string; avatarUrl: string | null; isPlatformAdmin: boolean }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      isPlatformAdmin: user.isPlatformAdmin,
    };
  }
}
