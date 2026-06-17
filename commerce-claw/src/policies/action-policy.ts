import type { ProposedAction } from "../core/commerce-types.js";
import type { MerchantMemory } from "../memory/commerce-memory.js";

export type PolicyDecision = {
  allowed: boolean;
  requiresApproval: boolean;
  reason: string;
};

export function evaluateActionPolicy(action: ProposedAction, memory: MerchantMemory): PolicyDecision {
  if (memory.policy.approvalMode === "manual") {
    return {
      allowed: false,
      requiresApproval: true,
      reason: "Manual approval mode is enabled."
    };
  }

  if (action.risk === "high" && memory.policy.approvalMode !== "autonomous") {
    return {
      allowed: false,
      requiresApproval: true,
      reason: "High-risk actions require explicit merchant approval."
    };
  }

  if (action.type === "create_coupon") {
    const cost = "amount" in action.draft.discount ? action.draft.discount.amount : 0;
    if (cost > memory.policy.maxCouponBudgetPerRun) {
      return {
        allowed: false,
        requiresApproval: true,
        reason: "Coupon budget exceeds the merchant policy limit."
      };
    }
  }

  return {
    allowed: true,
    requiresApproval: false,
    reason: "Action is allowed by the current merchant policy."
  };
}
