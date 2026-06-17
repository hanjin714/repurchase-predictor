import { MockShopifyAdapter } from "../src/adapters/mock-shopify-adapter.js";
import { InMemoryEventSink } from "../src/core/events.js";
import { EvolutionLoop } from "../src/evolution/evolution-loop.js";
import { SelfPurificationLoop } from "../src/evolution/self-purification.js";
import { CommerceMemoryStore } from "../src/memory/commerce-memory.js";
import { ClawRuntime } from "../src/runtime/claw-runtime.js";

const merchantId = "merchant_demo_skin_lab";
const memory = new CommerceMemoryStore();
const events = new InMemoryEventSink();
const runtime = new ClawRuntime([new MockShopifyAdapter()], memory, events);

await runtime.observe("https://admin.shopify.com/store/demo", {
  merchantId,
  isAuthenticated: true,
  currentUrl: "https://admin.shopify.com/store/demo"
});

const proposed = await runtime.runAgents(merchantId);
const filtered = await runtime.filterAllowedActions(merchantId, proposed);

const evolution = new EvolutionLoop();
const evolutionResult = evolution.reflect(memory.getMerchant(merchantId), [
  {
    runId: "week_1",
    repurchaseConversionRate: 0.22,
    couponUsageRate: 0.31,
    roi: 4.6,
    blockedActionCount: filtered.awaitingApproval.length
  }
]);

const purification = new SelfPurificationLoop();
const purificationReport = purification.inspect({
  maps: [
    {
      pageMap: {
        sessionId: "demo_session",
        merchantId,
        platformHint: "shopify",
        url: "https://admin.shopify.com/store/demo/discounts",
        title: "Discounts",
        observedAt: new Date().toISOString(),
        pageSignature: "discounts:create-coupon:v1",
        elements: [
          {
            id: "discount-save-button",
            kind: "button",
            label: "Save discount",
            selector: "[data-commerce-claw-id='discount-save-button']",
            risk: "medium",
            confidence: 0.92,
            inferredAction: "save_discount"
          },
          {
            id: "ambiguous-export",
            kind: "button",
            label: "Export",
            selector: "[data-commerce-claw-id='ambiguous-export']",
            risk: "low",
            confidence: 0.38,
            inferredAction: "export"
          }
        ],
        forms: [],
        tables: []
      },
      commandResults: [
        {
          commandId: "cmd_export",
          ok: false,
          message: "Selector [data-commerce-claw-id='ambiguous-export'] opened a confirm modal.",
          at: new Date().toISOString()
        }
      ]
    }
  ],
  commands: [
    {
      id: "cmd_export",
      type: "click",
      selector: "[data-commerce-claw-id='ambiguous-export']",
      reason: "Export customer audience.",
      risk: "low"
    }
  ],
  outcomes: [
    {
      runId: "week_1",
      roi: 4.6,
      blockedActionCount: filtered.awaitingApproval.length
    }
  ],
  recipeOutcomes: [
    {
      recipeId: "repurchase_coupon_draft",
      successRate: 0.89,
      roi: 4.2,
      sampleSize: 8
    }
  ]
});

console.log(
  JSON.stringify(
    {
      proposedActionCount: proposed.length,
      allowedActionCount: filtered.allowed.length,
      awaitingApprovalCount: filtered.awaitingApproval.length,
      firstAction: proposed[0] ?? null,
      evolution: evolutionResult,
      purification: purificationReport,
      events: events.events
    },
    null,
    2
  )
);
