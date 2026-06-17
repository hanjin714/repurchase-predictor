import type { MerchantMemory } from "../memory/commerce-memory.js";

export type OutcomeMetric = {
  runId: string;
  repurchaseConversionRate?: number;
  couponUsageRate?: number;
  roi?: number;
  blockedActionCount?: number;
};

export type EvolutionResult = {
  changed: boolean;
  summary: string;
  policy: MerchantMemory["policy"];
};

export class EvolutionLoop {
  reflect(memory: MerchantMemory, metrics: OutcomeMetric[]): EvolutionResult {
    if (metrics.length === 0) {
      return {
        changed: false,
        summary: "No outcome metrics yet. Keeping policy unchanged.",
        policy: memory.policy
      };
    }

    const recent = metrics.slice(-4);
    const avgRoi = average(recent.map((m) => m.roi).filter(isNumber));
    const avgConversion = average(recent.map((m) => m.repurchaseConversionRate).filter(isNumber));
    const blocked = recent.reduce((sum, metric) => sum + (metric.blockedActionCount ?? 0), 0);
    const nextPolicy = { ...memory.policy };
    const notes: string[] = [];

    if (avgRoi !== null && avgRoi < 2) {
      nextPolicy.maxCouponBudgetPerRun = Math.max(100, Math.round(nextPolicy.maxCouponBudgetPerRun * 0.75));
      nextPolicy.minRepurchaseConfidence = "high";
      notes.push("ROI is weak, so coupon budget was reduced and confidence threshold was raised.");
    }

    if (avgRoi !== null && avgRoi > 4 && avgConversion !== null && avgConversion > 0.18) {
      nextPolicy.maxCouponBudgetPerRun = Math.min(2000, Math.round(nextPolicy.maxCouponBudgetPerRun * 1.2));
      if (memory.policy.approvalMode === "manual" && blocked === 0) {
        nextPolicy.approvalMode = "trusted_low_risk";
      }
      notes.push("Recent outcomes are strong, so low-risk actions can move toward trusted execution.");
    }

    if (blocked > 3) {
      nextPolicy.approvalMode = "manual";
      notes.push("Multiple actions were blocked, so execution was moved back to manual approval.");
    }

    const changed = JSON.stringify(nextPolicy) !== JSON.stringify(memory.policy);
    memory.policy = nextPolicy;

    return {
      changed,
      summary: notes.length > 0 ? notes.join(" ") : "Outcome metrics are stable. Keeping policy unchanged.",
      policy: memory.policy
    };
  }
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
