import type { CommerceAdapter, AdapterSession } from "../adapters/commerce-adapter.js";
import type { EventSink } from "../core/events.js";
import type { ProposedAction } from "../core/commerce-types.js";
import { CommerceMemoryStore } from "../memory/commerce-memory.js";
import { evaluateActionPolicy } from "../policies/action-policy.js";
import { RepurchaseAgent } from "../agents/repurchase-agent.js";

export class ClawRuntime {
  constructor(
    private readonly adapters: CommerceAdapter[],
    private readonly memory: CommerceMemoryStore,
    private readonly events: EventSink
  ) {}

  async observe(url: string, session: AdapterSession) {
    const adapter = this.adapters.find((candidate) => candidate.canHandle(url));
    if (!adapter) {
      throw new Error(`No adapter can handle ${url}`);
    }

    await this.events.append({
      type: "observe.started",
      merchantId: session.merchantId,
      adapterId: adapter.id,
      at: new Date().toISOString()
    });

    const snapshot = await adapter.observe(session);
    const memory = this.memory.ingest(snapshot);

    await this.events.append({
      type: "observe.completed",
      merchantId: session.merchantId,
      adapterId: adapter.id,
      counts: {
        customers: snapshot.customers.length,
        orders: snapshot.orders.length,
        products: snapshot.products.length,
        campaigns: snapshot.campaigns.length
      },
      at: new Date().toISOString()
    });

    return memory;
  }

  async runAgents(merchantId: string) {
    const merchantMemory = this.memory.getMerchant(merchantId);
    const agents = [new RepurchaseAgent()];
    const proposed: ProposedAction[] = [];

    for (const agent of agents) {
      const result = agent.run(merchantMemory);
      proposed.push(...result.actions);
      await this.events.append({
        type: "agent.proposed_actions",
        merchantId,
        agentId: result.agentId,
        actionCount: result.actions.length,
        at: new Date().toISOString()
      });
    }

    return proposed;
  }

  async filterAllowedActions(merchantId: string, actions: ProposedAction[]) {
    const merchantMemory = this.memory.getMerchant(merchantId);
    const allowed: ProposedAction[] = [];
    const awaitingApproval: ProposedAction[] = [];

    for (const action of actions) {
      const decision = evaluateActionPolicy(action, merchantMemory);
      if (decision.allowed) {
        allowed.push(action);
      } else {
        awaitingApproval.push(action);
        await this.events.append({
          type: "action.blocked",
          merchantId,
          reason: decision.reason,
          at: new Date().toISOString()
        });
      }
    }

    return { allowed, awaitingApproval };
  }
}
