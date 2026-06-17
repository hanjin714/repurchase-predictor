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
  selectorCandidates?: string[];
  role?: string;
  href?: string;
  disabled?: boolean;
  risk: BackendElementRisk;
  confidence: number;
  inferredAction: string;
  visibleText?: string;
  context?: {
    sectionLabel?: string;
    nearestHeading?: string;
    formLabel?: string;
  };
  bounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
};

export type BackendPageMap = {
  sessionId: string;
  merchantId: string;
  platformHint: string;
  url: string;
  title: string;
  observedAt: string;
  pageSignature: string;
  elements: BackendElement[];
  forms: Array<{
    id: string;
    label: string;
    fieldLabels: string[];
    actionHints: string[];
  }>;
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
      selectorCandidates?: string[];
      reason: string;
      risk: BackendElementRisk;
    }
  | {
      id: string;
      type: "fill";
      selector: string;
      selectorCandidates?: string[];
      value: string;
      reason: string;
      risk: BackendElementRisk;
    }
  | {
      id: string;
      type: "read";
      selector: string;
      selectorCandidates?: string[];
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
