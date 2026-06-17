import { MockShopifyAdapter } from "../src/adapters/mock-shopify-adapter.js";
import { InMemoryEventSink } from "../src/core/events.js";
import { EvolutionLoop } from "../src/evolution/evolution-loop.js";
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

console.log(
  JSON.stringify(
    {
      proposedActionCount: proposed.length,
      allowedActionCount: filtered.allowed.length,
      awaitingApprovalCount: filtered.awaitingApproval.length,
      firstAction: proposed[0] ?? null,
      evolution: evolutionResult,
      events: events.events
    },
    null,
    2
  )
);
