import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from "class-validator";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { JwtGuard } from "../common/jwt.guard";

class RegisterDto {
  @IsString() name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsOptional() @IsString() workspaceName?: string;
  @IsOptional() @IsBoolean() seedDemo?: boolean;
}
class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  private setCookies(res: Response, access: string, refresh: string) {
    res.cookie("access_token", access, { ...cookieOpts, maxAge: 15 * 60 * 1000 });
    res.cookie("refresh_token", refresh, { ...cookieOpts, maxAge: 30 * 86400000 });
  }

  @Post("register")
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const out = await this.auth.register(dto);
    this.setCookies(res, out.accessToken, out.refreshToken);
    return { user: out.user, workspace: out.workspace };
  }

  @Post("login")
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const out = await this.auth.login(dto.email, dto.password);
    this.setCookies(res, out.accessToken, out.refreshToken);
    return { user: out.user, workspaces: out.workspaces };
  }

  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refresh_token);
    res.clearCookie("access_token", { path: "/" });
    res.clearCookie("refresh_token", { path: "/" });
    return { ok: true };
  }

  @Post("refresh")
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const out = await this.auth.refresh(req.cookies?.refresh_token);
    this.setCookies(res, out.accessToken, out.refreshToken);
    return { ok: true };
  }

  @UseGuards(JwtGuard)
  @Get("me")
  me(@Req() req: any) {
    return this.auth.me(req.user.id);
  }
}
