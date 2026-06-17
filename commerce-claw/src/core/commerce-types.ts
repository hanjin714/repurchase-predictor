export type CommercePlatform =
  | "shopify"
  | "youzan"
  | "woocommerce"
  | "shopline"
  | "independent"
  | "generic";

export type Money = {
  amount: number;
  currency: string;
};

export type MerchantProfile = {
  merchantId: string;
  displayName: string;
  platform: CommercePlatform;
  locale?: string;
  timezone?: string;
};

export type Customer = {
  id: string;
  displayName?: string;
  email?: string;
  phone?: string;
  tags: string[];
  createdAt?: string;
  lastSeenAt?: string;
  marketingConsent?: boolean;
};

export type OrderLine = {
  productId?: string;
  sku?: string;
  title: string;
  category?: string;
  quantity: number;
  unitPrice: Money;
};

export type Order = {
  id: string;
  customerId: string;
  orderedAt: string;
  total: Money;
  status: "paid" | "refunded" | "cancelled" | "pending";
  lines: OrderLine[];
  source?: string;
};

export type Product = {
  id: string;
  title: string;
  category?: string;
  price?: Money;
  inventoryQuantity?: number;
  status?: "active" | "draft" | "archived";
};

export type Campaign = {
  id: string;
  name: string;
  channel: "meta" | "google" | "tiktok" | "email" | "sms" | "wechat" | "other";
  spend: Money;
  revenue?: Money;
  clicks?: number;
  impressions?: number;
  conversions?: number;
  observedAt: string;
};

export type CouponDraft = {
  id?: string;
  name: string;
  customerIds: string[];
  category?: string;
  discount: Money | { percent: number };
  validFrom: string;
  validUntil: string;
  reason: string;
};

export type CommerceSnapshot = {
  merchant: MerchantProfile;
  observedAt: string;
  customers: Customer[];
  orders: Order[];
  products: Product[];
  campaigns: Campaign[];
};

export type ProposedAction =
  | {
      type: "create_coupon";
      risk: "low" | "medium";
      draft: CouponDraft;
    }
  | {
      type: "tag_customers";
      risk: "low";
      customerIds: string[];
      tags: string[];
      reason: string;
    }
  | {
      type: "export_audience";
      risk: "low";
      customerIds: string[];
      audienceName: string;
      reason: string;
    }
  | {
      type: "pause_campaign";
      risk: "high";
      campaignId: string;
      reason: string;
    };
