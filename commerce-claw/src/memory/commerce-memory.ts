import type { CommerceSnapshot, Customer, Order, Product, Campaign } from "../core/commerce-types.js";

export type MerchantMemory = {
  merchantId: string;
  customers: Map<string, Customer>;
  orders: Map<string, Order>;
  products: Map<string, Product>;
  campaigns: Map<string, Campaign>;
  observations: string[];
  policy: {
    approvalMode: "manual" | "trusted_low_risk" | "autonomous";
    maxCouponBudgetPerRun: number;
    minRepurchaseConfidence: "low" | "medium" | "high";
  };
};

export class CommerceMemoryStore {
  private merchants = new Map<string, MerchantMemory>();

  getMerchant(merchantId: string): MerchantMemory {
    let memory = this.merchants.get(merchantId);
    if (!memory) {
      memory = {
        merchantId,
        customers: new Map(),
        orders: new Map(),
        products: new Map(),
        campaigns: new Map(),
        observations: [],
        policy: {
          approvalMode: "manual",
          maxCouponBudgetPerRun: 500,
          minRepurchaseConfidence: "medium"
        }
      };
      this.merchants.set(merchantId, memory);
    }
    return memory;
  }

  ingest(snapshot: CommerceSnapshot): MerchantMemory {
    const memory = this.getMerchant(snapshot.merchant.merchantId);
    for (const customer of snapshot.customers) memory.customers.set(customer.id, customer);
    for (const order of snapshot.orders) memory.orders.set(order.id, order);
    for (const product of snapshot.products) memory.products.set(product.id, product);
    for (const campaign of snapshot.campaigns) memory.campaigns.set(campaign.id, campaign);
    memory.observations.push(snapshot.observedAt);
    return memory;
  }
}
