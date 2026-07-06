import type { AiFeature, AiProviderName } from "./types";

export type AiUsageStatus = "success" | "fallback" | "limited" | "error";

export interface AiUsageRecord {
  organizationId: string;
  feature: AiFeature;
  provider: AiProviderName;
  model: string;
  timestamp: string;
  status: AiUsageStatus;
  estimatedInputTokens?: number;
  estimatedOutputTokens?: number;
}

export interface AiUsageLimitResult {
  allowed: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsed: number;
  monthlyUsed: number;
}

export function estimateTokens(value: string): number {
  return Math.max(1, Math.ceil(value.length / 4));
}

function startOfDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function startOfMonth(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function parseLimit(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export function getAiUsageLimits(environment: {
  AI_DAILY_ORG_LIMIT?: string;
  AI_MONTHLY_ORG_LIMIT?: string;
}) {
  return {
    dailyLimit: parseLimit(environment.AI_DAILY_ORG_LIMIT, 20),
    monthlyLimit: parseLimit(environment.AI_MONTHLY_ORG_LIMIT, 100),
  };
}

export class InMemoryAiUsageStore {
  private records: AiUsageRecord[] = [];

  checkLimit(input: {
    organizationId: string;
    dailyLimit: number;
    monthlyLimit: number;
    now?: Date;
  }): AiUsageLimitResult {
    const now = input.now || new Date();
    const dayStart = startOfDay(now);
    const monthStart = startOfMonth(now);
    const scoped = this.records.filter((record) => record.organizationId === input.organizationId);
    const dailyUsed = scoped.filter((record) => Date.parse(record.timestamp) >= dayStart).length;
    const monthlyUsed = scoped.filter((record) => Date.parse(record.timestamp) >= monthStart).length;
    return {
      allowed: dailyUsed < input.dailyLimit && monthlyUsed < input.monthlyLimit,
      dailyLimit: input.dailyLimit,
      monthlyLimit: input.monthlyLimit,
      dailyUsed,
      monthlyUsed,
    };
  }

  record(record: AiUsageRecord): void {
    this.records.push(record);
    if (this.records.length > 20_000) {
      this.records = this.records.slice(-10_000);
    }
  }

  getRecords(): AiUsageRecord[] {
    return [...this.records];
  }

  clear(): void {
    this.records = [];
  }
}

export const aiUsageStore = new InMemoryAiUsageStore();
