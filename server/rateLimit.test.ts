import { describe, expect, it } from "vitest";
import { getRateLimitKey, InMemoryRateLimiter, RATE_LIMIT_MESSAGE } from "./rateLimit";

describe("in-memory private-test rate limiting", () => {
  it("allows requests until the configured window limit is reached", () => {
    const limiter = new InMemoryRateLimiter();
    expect(limiter.check({ key: "ai:user", maxRequests: 2, windowMs: 60_000, now: 1000 }).allowed).toBe(true);
    expect(limiter.check({ key: "ai:user", maxRequests: 2, windowMs: 60_000, now: 2000 }).allowed).toBe(true);
    expect(limiter.check({ key: "ai:user", maxRequests: 2, windowMs: 60_000, now: 3000 }).allowed).toBe(false);
  });

  it("resets after the time window", () => {
    const limiter = new InMemoryRateLimiter();
    expect(limiter.check({ key: "cron:ip", maxRequests: 1, windowMs: 1000, now: 1000 }).allowed).toBe(true);
    expect(limiter.check({ key: "cron:ip", maxRequests: 1, windowMs: 1000, now: 1500 }).allowed).toBe(false);
    expect(limiter.check({ key: "cron:ip", maxRequests: 1, windowMs: 1000, now: 2500 }).allowed).toBe(true);
  });

  it("uses a stable hash for bearer tokens without storing the token itself", () => {
    const key = getRateLimitKey({
      ip: "127.0.0.1",
      headers: { authorization: "Bearer secret-access-token" } as any,
    }, "storage-write");

    expect(key).toContain("storage-write:token:");
    expect(key).not.toContain("secret-access-token");
  });

  it("exposes the safe Norwegian error message", () => {
    expect(RATE_LIMIT_MESSAGE).toBe("For mange forespørsler på kort tid. Prøv igjen litt senere.");
  });
});
