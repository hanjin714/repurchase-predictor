export type BackendElementKind =
  | "navigation"
  | "button"
  | "link"
  | "input"
  | "table"
  | "modal"
  | "drawer"
  | "unknown";

export type BackendElementRisk = "read" | "low" | "medium" | "high";

export type BackendElement = {
  id: string;
  kind: BackendElementKind;
  label: string;
  selector?: string;
  role?: string;
  href?: string;
  risk: BackendElementRisk;
  inferredAction: string;
  visibleText?: string;
};

export type BackendPageMap = {
  sessionId: string;
  merchantId: string;
  platformHint: string;
  url: string;
  title: string;
  observedAt: string;
  elements: BackendElement[];
  tables: Array<{
    id: string;
    label: string;
    columnLabels: string[];
    rowCount: number;
  }>;
};

export type BrowserCommand =
  | {
      id: string;
      type: "click";
      selector: string;
      reason: string;
      risk: BackendElementRisk;
    }
  | {
      id: string;
      type: "fill";
      selector: string;
      value: string;
      reason: string;
      risk: BackendElementRisk;
    }
  | {
      id: string;
      type: "read";
      selector: string;
      reason: string;
      risk: "read";
    };

export type BrowserCommandResult = {
  commandId: string;
  ok: boolean;
  message: string;
  data?: unknown;
  at: string;
};
