import type { CommerceSnapshot } from "../core/commerce-types.js";
import type { AdapterSession, CommerceAdapter } from "./commerce-adapter.js";

export class MockShopifyAdapter implements CommerceAdapter {
  id = "mock-shopify";
  displayName = "Mock Shopify";

  canHandle(url: string): boolean {
    return url.includes("shopify") || url.includes("myshopify");
  }

  async observe(session: AdapterSession): Promise<CommerceSnapshot> {
    const now = new Date().toISOString();

    return {
      merchant: {
        merchantId: session.merchantId,
        displayName: "Demo Skin Lab",
        platform: "shopify",
        timezone: "Asia/Shanghai"
      },
      observedAt: now,
      customers: [
        { id: "C001", displayName: "Zhang San", tags: [], marketingConsent: true },
        { id: "C002", displayName: "Li Si", tags: [], marketingConsent: true },
        { id: "C003", displayName: "Wang Wu", tags: [], marketingConsent: false }
      ],
      orders: [
        order("O001", "C001", "2026-02-01", 128, "cleanser"),
        order("O002", "C001", "2026-03-08", 138, "cleanser"),
        order("O003", "C001", "2026-04-12", 132, "cleanser"),
        order("O004", "C001", "2026-05-18", 145, "cleanser"),
        order("O005", "C002", "2026-04-01", 299, "serum"),
        order("O006", "C002", "2026-06-01", 329, "serum"),
        order("O007", "C003", "2026-01-15", 89, "mask")
      ],
      products: [
        { id: "P001", title: "Amino Cleanser", category: "cleanser", inventoryQuantity: 128 },
        { id: "P002", title: "Repair Serum", category: "serum", inventoryQuantity: 42 }
      ],
      campaigns: [
        {
          id: "AD001",
          name: "Serum Retargeting",
          channel: "meta",
          spend: { amount: 420, currency: "CNY" },
          revenue: { amount: 980, currency: "CNY" },
          conversions: 3,
          observedAt: now
        }
      ]
    };
  }
}

function order(id: string, customerId: string, orderedAt: string, amount: number, category: string) {
  return {
    id,
    customerId,
    orderedAt,
    total: { amount, currency: "CNY" },
    status: "paid" as const,
    lines: [
      {
        title: category,
        category,
        quantity: 1,
        unitPrice: { amount, currency: "CNY" }
      }
    ],
    source: "mock"
  };
}
