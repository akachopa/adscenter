import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma.service";

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    private jwt: JwtService,
    private prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const token = this.extract(req);
    if (!token) throw new UnauthorizedException("Sesi tidak valid");
    try {
      const payload = await this.jwt.verifyAsync(token);
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user) throw new UnauthorizedException();
      req.user = user;
      req.jwt = payload;
      return true;
    } catch {
      throw new UnauthorizedException("Sesi kedaluwarsa");
    }
  }

  private extract(req: { cookies?: Record<string, string>; headers?: Record<string, string> }) {
    if (req.cookies?.access_token) return req.cookies.access_token;
    const h = req.headers?.authorization || "";
    if (h.startsWith("Bearer ")) return h.slice(7);
    return null;
  }
}
