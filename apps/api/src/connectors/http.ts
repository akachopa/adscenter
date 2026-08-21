import { ConnectorError } from "./types";
import type { ConnectorErrorCode } from "@adscenter/shared";

export async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

function jitter(ms: number) {
  return ms + Math.floor(Math.random() * Math.min(400, ms / 3));
}

export async function fetchJson<T = unknown>(
  url: string,
  init: RequestInit & { retry?: number } = {},
): Promise<{ data: T; status: number; headers: Headers }> {
  const retry = init.retry ?? 4;
  let lastErr: unknown;
  for (let i = 0; i <= retry; i++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: {
          "user-agent": "AdsCenter/1.0",
          ...(init.headers || {}),
        },
      });
      const retryAfter = res.headers.get("retry-after");
      if (res.status === 429 || res.status >= 500) {
        if (i === retry) {
          const text = await res.text();
          throw mapHttpError(res.status, text);
        }
        const wait = retryAfter ? Number(retryAfter) * 1000 : jitter(500 * 2 ** i);
        await sleep(Number.isFinite(wait) ? wait : 1000);
        continue;
      }
      const text = await res.text();
      let data: T;
      try {
        data = text ? (JSON.parse(text) as T) : ({} as T);
      } catch {
        data = { raw: text } as T;
      }
      if (!res.ok) throw mapHttpError(res.status, text);
      return { data, status: res.status, headers: res.headers };
    } catch (e) {
      lastErr = e;
      if (e instanceof ConnectorError && e.code !== "PLATFORM_UNAVAILABLE" && e.code !== "RATE_LIMITED") {
        throw e;
      }
      if (i === retry) break;
      await sleep(jitter(400 * 2 ** i));
    }
  }
  if (lastErr instanceof ConnectorError) throw lastErr;
  throw new ConnectorError("PLATFORM_UNAVAILABLE", String(lastErr));
}

export function mapHttpError(status: number, body: string): ConnectorError {
  const lower = body.toLowerCase();
  let code: ConnectorErrorCode = "UNKNOWN";
  if (status === 401) code = "AUTH_EXPIRED";
  else if (status === 403) code = "PERMISSION_MISSING";
  else if (status === 429) code = "RATE_LIMITED";
  else if (status >= 500) code = "PLATFORM_UNAVAILABLE";
  else if (status === 400) code = "INVALID_REQUEST";
  if (lower.includes("rate limit") || lower.includes("too many")) code = "RATE_LIMITED";
  if (lower.includes("permission") || lower.includes("scope")) code = "PERMISSION_MISSING";
  if (lower.includes("expired")) code = "AUTH_EXPIRED";
  if (lower.includes("revoked")) code = "AUTH_REVOKED";
  if (lower.includes("pending") && lower.includes("token")) code = "DEVELOPER_TOKEN_PENDING";
  if (lower.includes("region") || lower.includes("country")) code = "REGION_UNSUPPORTED";
  return new ConnectorError(code, body.slice(0, 500));
}

export class MemoryRateLimiter {
  private tokens: number;
  private last = Date.now();
  constructor(
    private max: number,
    private refillPerSec: number,
  ) {
    this.tokens = max;
  }
  async canExecute() {
    const now = Date.now();
    const elapsed = (now - this.last) / 1000;
    this.tokens = Math.min(this.max, this.tokens + elapsed * this.refillPerSec);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
  async onSuccess(_headers: Headers) {
    return;
  }
  async onRateLimit(res: Response) {
    const ra = res.headers.get("retry-after");
    const wait = ra ? Number(ra) * 1000 : 5000;
    await sleep(wait);
  }
}

export function hmacSha256Hex(key: string, payload: string) {
  const crypto = require("crypto") as typeof import("crypto");
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}
