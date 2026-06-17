import type { CommerceSnapshot, ProposedAction } from "../core/commerce-types.js";

export type AdapterSession = {
  merchantId: string;
  isAuthenticated: boolean;
  currentUrl?: string;
};

export interface CommerceAdapter {
  id: string;
  displayName: string;
  canHandle(url: string): boolean;
  observe(session: AdapterSession): Promise<CommerceSnapshot>;
  execute?(session: AdapterSession, action: ProposedAction): Promise<{ ok: boolean; message: string }>;
}
