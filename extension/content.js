(async function commerceClawContent() {
  if (window.__commerceClawLoaded) return;
  window.__commerceClawLoaded = true;

  const sessionId = createSessionId();
  const config = await getConfig();
  let lastSentAt = 0;

  setInterval(() => {
    sendPageMap(config, sessionId).catch(() => {});
    pollCommands(config, sessionId).catch(() => {});
  }, 4000);

  await sendPageMap(config, sessionId).catch(() => {});

  async function sendPageMap(currentConfig, currentSessionId) {
    if (!currentConfig.gatewayToken) return;
    if (Date.now() - lastSentAt < 2500) return;
    lastSentAt = Date.now();

    const pageMap = buildPageMap(currentSessionId);
    await fetch(`${currentConfig.gatewayUrl}/v1/extension/page-map`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-commerce-claw-token": currentConfig.gatewayToken
      },
      body: JSON.stringify(pageMap)
    });
  }

  async function pollCommands(currentConfig, currentSessionId) {
    if (!currentConfig.gatewayToken) return;
    const res = await fetch(`${currentConfig.gatewayUrl}/v1/extension/commands?sessionId=${encodeURIComponent(currentSessionId)}`, {
      headers: {
        "x-commerce-claw-token": currentConfig.gatewayToken
      }
    });
    const payload = await res.json();
    for (const command of payload.commands ?? []) {
      const result = await executeCommand(command);
      await fetch(`${currentConfig.gatewayUrl}/v1/extension/results`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-commerce-claw-token": currentConfig.gatewayToken
        },
        body: JSON.stringify(result)
      });
    }
  }

  function buildPageMap(currentSessionId) {
    const elements = collectElements();
    return {
      sessionId: currentSessionId,
      merchantId: inferMerchantId(),
      platformHint: inferPlatform(),
      url: location.href,
      title: document.title,
      observedAt: new Date().toISOString(),
      elements,
      tables: collectTables()
    };
  }

  function collectElements() {
    const nodes = [
      ...document.querySelectorAll("button,a,input,textarea,select,[role='button'],[role='menuitem']")
    ].filter(isVisible).slice(0, 160);

    return nodes.map((node, index) => {
      const label = getLabel(node) || `element-${index + 1}`;
      return {
        id: `el_${index + 1}`,
        kind: inferKind(node),
        label,
        selector: buildSelector(node),
        role: node.getAttribute("role") || node.tagName.toLowerCase(),
        href: node.href || undefined,
        risk: inferRisk(label),
        inferredAction: inferAction(label),
        visibleText: label
      };
    });
  }

  function collectTables() {
    return [...document.querySelectorAll("table")].filter(isVisible).slice(0, 20).map((table, index) => ({
      id: `table_${index + 1}`,
      label: table.getAttribute("aria-label") || table.caption?.textContent?.trim() || `Table ${index + 1}`,
      columnLabels: [...table.querySelectorAll("th")].map((th) => th.textContent.trim()).filter(Boolean),
      rowCount: table.querySelectorAll("tbody tr").length || table.querySelectorAll("tr").length
    }));
  }

  async function executeCommand(command) {
    try {
      if (command.risk !== "read" && command.risk !== "low") {
        return result(command.id, false, "Non-low-risk command refused by extension without approval.");
      }

      const element = document.querySelector(command.selector);
      if (!element) return result(command.id, false, `No element found for ${command.selector}`);

      if (command.type === "read") {
        return result(command.id, true, "Read complete.", { text: element.textContent?.slice(0, 2000) });
      }

      if (command.type === "fill") {
        element.focus();
        element.value = command.value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
        return result(command.id, true, "Filled element.");
      }

      if (command.type === "click") {
        element.click();
        return result(command.id, true, "Clicked element.");
      }

      return result(command.id, false, "Unsupported command.");
    } catch (error) {
      return result(command.id, false, error instanceof Error ? error.message : String(error));
    }
  }

  function result(commandId, ok, message, data) {
    return {
      commandId,
      ok,
      message,
      data,
      at: new Date().toISOString()
    };
  }

  function getConfig() {
    return chrome.runtime.sendMessage({ type: "commerce-claw:get-config" });
  }

  function inferMerchantId() {
    return location.hostname.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  }

  function inferPlatform() {
    const host = location.hostname;
    if (host.includes("shopify") || host.includes("myshopify")) return "shopify";
    if (host.includes("youzan")) return "youzan";
    if (document.body.classList.contains("woocommerce-page")) return "woocommerce";
    return "generic";
  }

  function inferKind(node) {
    const tag = node.tagName.toLowerCase();
    if (tag === "a") return "link";
    if (tag === "button" || node.getAttribute("role") === "button") return "button";
    if (["input", "textarea", "select"].includes(tag)) return "input";
    return "unknown";
  }

  function inferRisk(label) {
    if (/delete|remove|pause|send|publish|refund|cancel|删除|暂停|发送|发布|退款|取消/i.test(label)) return "high";
    if (/create|edit|save|export|discount|coupon|创建|编辑|保存|导出|折扣|优惠券/i.test(label)) return "medium";
    if (/filter|search|view|筛选|搜索|查看/i.test(label)) return "low";
    return "read";
  }

  function inferAction(label) {
    if (/export|导出/i.test(label)) return "export data";
    if (/filter|筛选/i.test(label)) return "open filters";
    if (/discount|coupon|折扣|优惠券/i.test(label)) return "manage discounts";
    if (/order|订单/i.test(label)) return "manage orders";
    if (/customer|客户/i.test(label)) return "manage customers";
    return "unknown";
  }

  function getLabel(node) {
    return (
      node.getAttribute("aria-label") ||
      node.getAttribute("title") ||
      node.getAttribute("placeholder") ||
      node.textContent?.trim() ||
      node.value ||
      ""
    ).replace(/\s+/g, " ").slice(0, 120);
  }

  function buildSelector(node) {
    if (node.id) return `#${CSS.escape(node.id)}`;
    const testId = node.getAttribute("data-testid") || node.getAttribute("data-test-id");
    if (testId) return `[data-testid="${CSS.escape(testId)}"]`;
    const label = getLabel(node);
    const tag = node.tagName.toLowerCase();
    if (label) return `${tag}[aria-label="${CSS.escape(label)}"], ${tag}[title="${CSS.escape(label)}"]`;
    return tag;
  }

  function isVisible(node) {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  }

  function createSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
})();
