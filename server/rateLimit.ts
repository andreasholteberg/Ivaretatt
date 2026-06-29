import { createHash } from "node:crypto";
import type { Request } from "express";

export const RATE_LIMIT_MESSAGE = "For mange forespørsler på kort tid. Prøv igjen litt senere.";

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  key: string;
  maxRequests: number;
  windowMs: number;
  now?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  check(options: RateLimitOptions): RateLimitResult {
    const now = options.now ?? Date.now();
    const key = options.key || "anonymous";
    const existing = this.buckets.get(key);
    const bucket = !existing || existing.resetAt <= now
      ? { count: 0, resetAt: now + options.windowMs }
      : existing;

    bucket.count += 1;
    this.buckets.set(key, bucket);

    return {
      allowed: bucket.count <= options.maxRequests,
      remaining: Math.max(0, options.maxRequests - bucket.count),
      resetAt: bucket.resetAt,
    };
  }

  reset(): void {
    this.buckets.clear();
  }
}

function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}

export function getRateLimitKey(request: Pick<Request, "headers" | "ip">, scope: string): string {
  const authorization = request.headers.authorization;
  const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  const identity = bearer ? `token:${hashToken(bearer)}` : `ip:${request.ip || "unknown"}`;
  return `${scope}:${identity}`;
}
