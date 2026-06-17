import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { loadConfig } from "../src/config/config-store.js";
import type { BrowserCommand, BrowserCommandResult, BackendPageMap } from "../src/core/backend-map.js";
import { InMemoryEventSink } from "../src/core/events.js";
import { CommerceMemoryStore } from "../src/memory/commerce-memory.js";
import { ClawRuntime } from "../src/runtime/claw-runtime.js";
import { MockShopifyAdapter } from "../src/adapters/mock-shopify-adapter.js";

type GatewayState = {
  pageMaps: BackendPageMap[];
  pageMapsBySession: Map<string, BackendPageMap[]>;
  commands: Map<string, BrowserCommand[]>;
  results: BrowserCommandResult[];
};

const config = await loadConfig();
const state: GatewayState = {
  pageMaps: [],
  pageMapsBySession: new Map(),
  commands: new Map(),
  results: []
};
const memory = new CommerceMemoryStore();
const events = new InMemoryEventSink();
const runtime = new ClawRuntime([new MockShopifyAdapter()], memory, events);

const server = createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (error) {
    json(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

server.listen(config.gateway.port, config.gateway.host, () => {
  console.log(`Commerce Claw gateway listening on http://${config.gateway.host}:${config.gateway.port}`);
});

async function route(req: IncomingMessage, res: ServerResponse) {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);

  if (url.pathname === "/health") {
    json(res, 200, {
      ok: true,
      service: "commerce-claw-gateway",
      modelConfigured: Boolean(config.model),
      pageMaps: state.pageMaps.length
    });
    return;
  }

  if (!isAuthorized(req)) {
    json(res, 401, { ok: false, error: "Unauthorized gateway request." });
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/extension/page-map") {
    const pageMap = await readJson<BackendPageMap>(req);
    const validation = validatePageMap(pageMap);
    if (!validation.ok) {
      json(res, 400, { ok: false, error: validation.reason });
      return;
    }

    state.pageMaps.push(pageMap);
    const sessionMaps = state.pageMapsBySession.get(pageMap.sessionId) ?? [];
    sessionMaps.push(pageMap);
    state.pageMapsBySession.set(pageMap.sessionId, sessionMaps.slice(-20));

    json(res, 200, {
      ok: true,
      learnedElements: pageMap.elements.length,
      learnedForms: pageMap.forms.length,
      learnedTables: pageMap.tables.length,
      pageSignature: pageMap.pageSignature
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/v1/extension/commands") {
    const sessionId = url.searchParams.get("sessionId") ?? "default";
    const commands = state.commands.get(sessionId) ?? [];
    state.commands.set(sessionId, []);
    json(res, 200, { ok: true, commands });
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/extension/results") {
    const result = await readJson<BrowserCommandResult>(req);
    state.results.push(result);
    json(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/agent/plan") {
    const body = await readJson<{ sessionId?: string; intent: string }>(req);
    const sessionId = body.sessionId ?? "default";
    const latestMap = getLatestPageMap(sessionId);
    const commands = createCommandsFromIntent(body.intent, latestMap);
    const executable = commands.filter((command) => command.risk === "read" || command.risk === "low");
    const awaitingApproval = commands.filter((command) => command.risk !== "read" && command.risk !== "low");
    state.commands.set(sessionId, [...(state.commands.get(sessionId) ?? []), ...executable]);
    json(res, 200, {
      ok: true,
      intent: body.intent,
      commands: executable,
      awaitingApproval,
      requiresApproval: awaitingApproval.length > 0
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/v1/demo/observe") {
    const merchantId = url.searchParams.get("merchantId") ?? "merchant_demo_skin_lab";
    const merchantMemory = await runtime.observe("https://admin.shopify.com/store/demo", {
      merchantId,
      isAuthenticated: true
    });
    const actions = await runtime.runAgents(merchantId);
    const filtered = await runtime.filterAllowedActions(merchantId, actions);
    json(res, 200, {
      ok: true,
      customers: merchantMemory.customers.size,
      orders: merchantMemory.orders.size,
      proposedActions: actions.length,
      awaitingApproval: filtered.awaitingApproval.length
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/v1/state") {
    json(res, 200, {
      ok: true,
      pageMaps: state.pageMaps.slice(-5),
      pendingCommands: [...state.commands.entries()].map(([sessionId, commands]) => ({ sessionId, count: commands.length })),
      results: state.results.slice(-20),
      events: events.events.slice(-20)
    });
    return;
  }

  json(res, 404, { ok: false, error: "Not found" });
}

function createCommandsFromIntent(intent: string, pageMap?: BackendPageMap): BrowserCommand[] {
  const commands: BrowserCommand[] = [];
  const lower = intent.toLowerCase();
  const filter = findBestElement(pageMap, {
    label: /filter|search|筛选|搜索/i,
    action: /open filters|search records/i,
    maxRisk: "low"
  });
  const exportButton = findBestElement(pageMap, {
    label: /export|audience|导出|人群/i,
    action: /export data/i,
    maxRisk: "medium"
  });

  if (filter?.selector) {
    commands.push({
      id: randomUUID(),
      type: "click",
      selector: filter.selector,
      selectorCandidates: filter.selectorCandidates,
      reason: "Open filters to narrow the commerce dataset before analysis.",
      risk: "low"
    });
  }

  if ((lower.includes("export") || lower.includes("audience")) && exportButton?.selector) {
    commands.push({
      id: randomUUID(),
      type: "click",
      selector: exportButton.selector,
      selectorCandidates: exportButton.selectorCandidates,
      reason: "Export the selected audience or dataset after approval.",
      risk: "medium"
    });
  }

  if (commands.length === 0) {
    commands.push({
      id: randomUUID(),
      type: "read",
      selector: "body",
      reason: "Read the current page because no confident action path exists yet.",
      risk: "read"
    });
  }

  return commands;
}

function getLatestPageMap(sessionId: string): BackendPageMap | undefined {
  return state.pageMapsBySession.get(sessionId)?.at(-1) ?? state.pageMaps.at(-1);
}

function findBestElement(
  pageMap: BackendPageMap | undefined,
  query: {
    label: RegExp;
    action: RegExp;
    maxRisk: "read" | "low" | "medium" | "high";
  }
) {
  if (!pageMap) return undefined;
  const riskRank = { read: 0, low: 1, medium: 2, high: 3 };
  const candidates = pageMap.elements
    .filter((element) => !element.disabled)
    .filter((element) => riskRank[element.risk] <= riskRank[query.maxRisk])
    .map((element) => {
      let score = element.confidence ?? 0.4;
      if (query.label.test(element.label)) score += 0.35;
      if (query.action.test(element.inferredAction)) score += 0.35;
      if (element.context?.nearestHeading && /order|customer|audience|订单|客户|人群/i.test(element.context.nearestHeading)) score += 0.1;
      if (element.selector?.startsWith("[data-commerce-claw-id")) score += 0.05;
      return { element, score };
    })
    .filter((candidate) => candidate.score >= 0.65)
    .sort((a, b) => b.score - a.score);
  return candidates[0]?.element;
}

function validatePageMap(pageMap: BackendPageMap): { ok: true } | { ok: false; reason: string } {
  if (!pageMap.sessionId || !pageMap.url || !pageMap.observedAt) {
    return { ok: false, reason: "Page map is missing required session/url metadata." };
  }
  if (!Array.isArray(pageMap.elements) || pageMap.elements.length > 500) {
    return { ok: false, reason: "Page map element count is invalid." };
  }
  if (!Array.isArray(pageMap.tables) || !Array.isArray(pageMap.forms)) {
    return { ok: false, reason: "Page map tables/forms must be arrays." };
  }
  try {
    const parsed = new URL(pageMap.url);
    if (!["http:", "https:"].includes(parsed.protocol)) return { ok: false, reason: "Unsupported page URL protocol." };
  } catch {
    return { ok: false, reason: "Page URL is invalid." };
  }
  return { ok: true };
}

function isAuthorized(req: IncomingMessage): boolean {
  return req.headers["x-commerce-claw-token"] === config.gateway.token;
}

function setCors(res: ServerResponse) {
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type,x-commerce-claw-token");
}

function json(res: ServerResponse, status: number, body: unknown) {
  setCors(res);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body, null, 2));
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
}
