import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";
import { Injectable } from "@nestjs/common";

@Injectable()
export class TokenEncryption {
  private readonly key: Buffer;

  constructor() {
    const master = process.env.ENCRYPTION_MASTER_KEY || "dev-only-change-me-please-32b!!";
    this.key =
      master.length === 64 && /^[0-9a-f]+$/i.test(master)
        ? Buffer.from(master, "hex")
        : scryptSync(master, "adscenter-salt", 32);
  }

  encrypt(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, enc]).toString("base64");
  }

  decrypt(payload: string): string {
    const buf = Buffer.from(payload, "base64");
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  }
}
