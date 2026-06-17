export type ClawEvent =
  | {
      type: "observe.started";
      merchantId: string;
      adapterId: string;
      at: string;
    }
  | {
      type: "observe.completed";
      merchantId: string;
      adapterId: string;
      counts: Record<string, number>;
      at: string;
    }
  | {
      type: "agent.proposed_actions";
      merchantId: string;
      agentId: string;
      actionCount: number;
      at: string;
    }
  | {
      type: "action.blocked";
      merchantId: string;
      reason: string;
      at: string;
    }
  | {
      type: "evolution.policy_updated";
      merchantId: string;
      summary: string;
      at: string;
    };

export interface EventSink {
  append(event: ClawEvent): Promise<void>;
}

export class InMemoryEventSink implements EventSink {
  readonly events: ClawEvent[] = [];

  async append(event: ClawEvent): Promise<void> {
    this.events.push(event);
  }
}
