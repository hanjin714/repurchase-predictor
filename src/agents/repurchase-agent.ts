import type { Customer, Order, ProposedAction } from "../core/commerce-types.js";
import type { MerchantMemory } from "../memory/commerce-memory.js";

export type AgentResult = {
  agentId: string;
  summary: string;
  actions: ProposedAction[];
  diagnostics: unknown[];
};

type Prediction = {
  customer: Customer;
  category: string;
  confidence: "low" | "medium" | "high";
  predictedDate: string;
  daysUntilPrediction: number;
  score: number;
};

export class RepurchaseAgent {
  readonly id = "repurchase-agent";

  run(memory: MerchantMemory, now = new Date()): AgentResult {
    const orders = [...memory.orders.values()].filter((order) => order.status === "paid");
    const byCustomerCategory = groupOrdersByCustomerCategory(orders);
    const predictions: Prediction[] = [];

    for (const [key, customerOrders] of byCustomerCategory) {
      const [customerId, category] = key.split("::");
      const customer = memory.customers.get(customerId);
      if (!customer || customer.marketingConsent === false) continue;

      const prediction = predictCustomerCategory(customer, category, customerOrders, now);
      if (prediction && prediction.daysUntilPrediction >= 0 && prediction.daysUntilPrediction <= 10) {
        predictions.push(prediction);
      }
    }

    predictions.sort((a, b) => b.score - a.score);
    const top = predictions.slice(0, 20);
    const actions: ProposedAction[] = top.map((prediction) => ({
      type: "create_coupon",
      risk: "medium",
      draft: {
        name: `Repurchase ${prediction.category}`,
        customerIds: [prediction.customer.id],
        category: prediction.category,
        discount: { amount: prediction.confidence === "high" ? 12 : 8, currency: "CNY" },
        validFrom: now.toISOString(),
        validUntil: addDays(now, 7).toISOString(),
        reason: `${prediction.customer.displayName ?? prediction.customer.id} is likely to repurchase ${prediction.category} around ${prediction.predictedDate}.`
      }
    }));

    return {
      agentId: this.id,
      summary: `Found ${top.length} customers inside the repurchase window.`,
      actions,
      diagnostics: top
    };
  }
}

function groupOrdersByCustomerCategory(orders: Order[]): Map<string, Order[]> {
  const groups = new Map<string, Order[]>();
  for (const order of orders) {
    for (const line of order.lines) {
      const category = line.category ?? "general";
      const key = `${order.customerId}::${category}`;
      const bucket = groups.get(key) ?? [];
      bucket.push(order);
      groups.set(key, bucket);
    }
  }
  for (const bucket of groups.values()) {
    bucket.sort((a, b) => Date.parse(a.orderedAt) - Date.parse(b.orderedAt));
  }
  return groups;
}

function predictCustomerCategory(
  customer: Customer,
  category: string,
  orders: Order[],
  now: Date
): Prediction | null {
  if (orders.length < 2) return null;

  const intervals: number[] = [];
  for (let i = 1; i < orders.length; i += 1) {
    intervals.push(daysBetween(new Date(orders[i - 1].orderedAt), new Date(orders[i].orderedAt)));
  }

  const mean = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
  const variance = intervals.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / intervals.length;
  const stddev = Math.sqrt(variance);
  const coefficient = mean > 0 ? stddev / mean : 1;
  const confidence = orders.length >= 5 && coefficient < 0.3 ? "high" : orders.length >= 3 && coefficient < 0.5 ? "medium" : "low";
  const lastOrder = orders[orders.length - 1];
  const predicted = addDays(new Date(lastOrder.orderedAt), Math.round(mean));
  const daysUntilPrediction = daysBetween(now, predicted);
  const score = confidenceScore(confidence) * 10 - Math.abs(daysUntilPrediction) + Math.min(orders.length, 6);

  return {
    customer,
    category,
    confidence,
    predictedDate: predicted.toISOString().slice(0, 10),
    daysUntilPrediction,
    score
  };
}

function confidenceScore(confidence: Prediction["confidence"]): number {
  return confidence === "high" ? 3 : confidence === "medium" ? 2 : 1;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
