import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Permission, can as roleCan } from "@adscenter/shared";
import { PrismaService } from "../prisma.service";

export const PERMISSION_KEY = "permission";
export const RequirePermission = (p: Permission) => SetMetadata(PERMISSION_KEY, p);

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new ForbiddenException();
    const workspaceId =
      req.headers["x-workspace-id"] ||
      req.query.workspaceId ||
      req.body?.workspaceId;
    if (!workspaceId) throw new ForbiddenException("Workspace belum dipilih");
    const member = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: user.id } },
    });
    if (!member && !user.isPlatformAdmin) throw new ForbiddenException("Tidak punya akses workspace");
    req.workspaceId = workspaceId;
    req.membership = member;
    req.role = member?.role || (user.isPlatformAdmin ? "OWNER" : "VIEWER");
    const perm = this.reflector.getAllAndOverride<Permission>(PERMISSION_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (perm && !user.isPlatformAdmin && !roleCan(req.role, perm)) {
      throw new ForbiddenException("Izin tidak cukup");
    }
    return true;
  }
}
