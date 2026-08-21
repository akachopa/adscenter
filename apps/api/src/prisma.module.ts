import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";
import { TokenEncryption } from "./common/encryption";

@Global()
@Module({
  providers: [PrismaService, TokenEncryption],
  exports: [PrismaService, TokenEncryption],
})
export class PrismaModule {}
