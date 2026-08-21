import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { PrismaService } from "../prisma.service";
import { AuthService } from "../auth/auth.service";
import { Platform } from "@prisma/client";

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaService);
  const auth = app.get(AuthService);

  const versions: Array<{ platform: Platform; version: string; notes: string }> = [
    { platform: "META", version: process.env.META_GRAPH_API_VERSION || "v21.0", notes: "Graph API configurable" },
    { platform: "GOOGLE", version: process.env.GOOGLE_ADS_API_VERSION || "v21", notes: "Google Ads API" },
    { platform: "TIKTOK", version: process.env.TIKTOK_API_VERSION || "v1.3", notes: "Marketing API" },
    { platform: "LINKEDIN", version: process.env.LINKEDIN_API_VERSION || "202608", notes: "LinkedIn Marketing" },
  ];
  for (const v of versions) {
    await prisma.platformApiVersion.create({ data: v }).catch(() => undefined);
  }

  const demo = await prisma.user.findUnique({ where: { email: "demo@adscenter.local" } });
  if (!demo) {
    await auth.register({
      name: "Demo Owner",
      email: "demo@adscenter.local",
      password: "Demo1234!",
      workspaceName: "Kopi Senja Ads",
      seedDemo: true,
    });
    console.log("Seeded demo@adscenter.local / Demo1234!");
  }

  const admin = await prisma.user.findUnique({ where: { email: "admin@adscenter.local" } });
  if (!admin) {
    await auth.register({
      name: "Platform Admin",
      email: "admin@adscenter.local",
      password: "Admin1234!",
      workspaceName: "AdsCenter Ops",
      seedDemo: false,
    });
    await prisma.user.update({ where: { email: "admin@adscenter.local" }, data: { isPlatformAdmin: true } });
    console.log("Seeded admin@adscenter.local / Admin1234!");
  }

  await app.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
