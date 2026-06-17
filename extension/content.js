(async function commerceClawContent() {
  if (window.__commerceClawLoaded) return;
  window.__commerceClawLoaded = true;

  const sessionId = createSessionId();
  const config = await getConfig();
  let lastSentAt = 0;
  let lastSignature = "";
  let scanTimer = 0;

  const observer = new MutationObserver(() => scheduleScan(config, sessionId));
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });

  setInterval(() => {
    scheduleScan(config, sessionId);
    pollCommands(config, sessionId).catch(() => {});
  }, 5000);

  scheduleScan(config, sessionId, 100);

  function scheduleScan(currentConfig, currentSessionId, delay = 600) {
    window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(() => {
      sendPageMap(currentConfig, currentSessionId).catch(() => {});
    }, delay);
  }

  async function sendPageMap(currentConfig, currentSessionId) {
    if (!currentConfig.gatewayToken) return;
    if (Date.now() - lastSentAt < 1800) return;

    const pageMap = buildPageMap(currentSessionId);
    if (pageMap.pageSignature === lastSignature && Date.now() - lastSentAt < 10000) return;

    lastSignature = pageMap.pageSignature;
    lastSentAt = Date.now();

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
    const tables = collectTables();
    const forms = collectForms();
    const pageSignature = [
      location.origin,
      location.pathname,
      document.title,
      elements.slice(0, 40).map((element) => `${element.kind}:${element.label}:${element.risk}`).join("|"),
      tables.map((table) => `${table.label}:${table.columnLabels.join(",")}`).join("|")
    ].join("::");

    return {
      sessionId: currentSessionId,
      merchantId: inferMerchantId(),
      platformHint: inferPlatform(),
      url: location.href,
      title: document.title,
      observedAt: new Date().toISOString(),
      pageSignature: hashString(pageSignature),
      elements,
      forms,
      tables
    };
  }

  function collectElements() {
    const nodes = [
      ...document.querySelectorAll(
        "button,a,input,textarea,select,summary,[role='button'],[role='link'],[role='menuitem'],[role='tab'],[role='option']"
      )
    ]
      .filter(isUsefulElement)
      .slice(0, 240);

    return nodes.map((node, index) => describeElement(node, index));
  }

  function describeElement(node, index) {
    const id = `cc_${index + 1}_${hashString(getElementFingerprint(node)).slice(0, 8)}`;
    node.setAttribute("data-commerce-claw-id", id);

    const label = getLabel(node) || `element-${index + 1}`;
    const context = getContext(node);
    const selectorCandidates = buildSelectorCandidates(node, id);
    const risk = inferRisk(label, node, context);
    const rect = node.getBoundingClientRect();

    return {
      id,
      kind: inferKind(node, context),
      label,
      selector: selectorCandidates[0],
      selectorCandidates,
      role: node.getAttribute("role") || node.tagName.toLowerCase(),
      href: node.href || undefined,
      disabled: isDisabled(node),
      risk,
      confidence: scoreElementConfidence(node, label, selectorCandidates, context),
      inferredAction: inferAction(label, context),
      visibleText: label,
      context,
      bounds: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    };
  }

  function collectTables() {
    return [...document.querySelectorAll("table,[role='table'],[role='grid']")]
      .filter(isVisible)
      .slice(0, 30)
      .map((table, index) => {
        const headers = [
          ...table.querySelectorAll("th,[role='columnheader']")
        ].map((th) => cleanText(th.textContent)).filter(Boolean);

        return {
          id: `table_${index + 1}`,
          label: table.getAttribute("aria-label") || table.caption?.textContent?.trim() || getContext(table).nearestHeading || `Table ${index + 1}`,
          columnLabels: dedupe(headers).slice(0, 30),
          rowCount: table.querySelectorAll("tbody tr,[role='row']").length || table.querySelectorAll("tr").length
        };
      });
  }

  function collectForms() {
    return [...document.querySelectorAll("form,[role='dialog'],[aria-modal='true'],[class*='drawer'],[class*='modal']")]
      .filter(isVisible)
      .slice(0, 30)
      .map((form, index) => {
        const fields = [...form.querySelectorAll("input,textarea,select")]
          .map((field) => getLabel(field) || field.name || field.id || field.getAttribute("placeholder") || "")
          .map(cleanText)
          .filter(Boolean);
        const actions = [...form.querySelectorAll("button,[role='button']")]
          .map((button) => getLabel(button))
          .map(cleanText)
          .filter(Boolean);

        return {
          id: `form_${index + 1}`,
          label: form.getAttribute("aria-label") || getContext(form).nearestHeading || `Surface ${index + 1}`,
          fieldLabels: dedupe(fields).slice(0, 40),
          actionHints: dedupe(actions).slice(0, 20)
        };
      });
  }

  async function executeCommand(command) {
    try {
      if (command.risk !== "read" && command.risk !== "low") {
        return result(command.id, false, "Non-low-risk command refused by extension without approval.");
      }

      const element = resolveCommandElement(command);
      if (!element) return result(command.id, false, `No element found for ${command.selector}`);
      if (!isVisible(element)) return result(command.id, false, "Target element is not visible.");
      if (isDisabled(element)) return result(command.id, false, "Target element is disabled.");

      if (command.type === "read") {
        return result(command.id, true, "Read complete.", { text: cleanText(element.textContent).slice(0, 2000) });
      }

      if (command.type === "fill") {
        if (!["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)) {
          return result(command.id, false, "Fill command target is not a form field.");
        }
        element.focus();
        element.value = command.value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
        element.dispatchEvent(new Event("change", { bubbles: true }));
        return result(command.id, true, "Filled element.");
      }

      if (command.type === "click") {
        element.scrollIntoView({ block: "center", inline: "center" });
        element.click();
        return result(command.id, true, "Clicked element.");
      }

      return result(command.id, false, "Unsupported command.");
    } catch (error) {
      return result(command.id, false, error instanceof Error ? error.message : String(error));
    }
  }

  function resolveCommandElement(command) {
    const selectors = [command.selector, ...(command.selectorCandidates || [])].filter(Boolean);
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element) return element;
      } catch {
        continue;
      }
    }
    return null;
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
    if (host.includes("woocommerce") || document.body.classList.contains("woocommerce-page")) return "woocommerce";
    if (host.includes("shopline")) return "shopline";
    return "generic";
  }

  function inferKind(node, context) {
    const tag = node.tagName.toLowerCase();
    const role = node.getAttribute("role");
    if (isInDialog(node)) return "modal";
    if (context.sectionLabel && /drawer|side|panel/i.test(context.sectionLabel)) return "drawer";
    if (tag === "a" || role === "link") return "link";
    if (tag === "button" || role === "button" || role === "menuitem" || role === "tab") return "button";
    if (["input", "textarea", "select"].includes(tag)) return "input";
    if (tag === "summary") return "button";
    return "unknown";
  }

  function inferRisk(label, node, context) {
    const text = `${label} ${context.nearestHeading || ""} ${context.formLabel || ""}`;
    if (/delete|remove|pause|send|publish|refund|cancel|charge|fulfill|archive|删除|移除|暂停|发送|发布|退款|取消|扣款|发货|归档/i.test(text)) return "high";
    if (/create|edit|save|export|discount|coupon|import|upload|apply|创建|编辑|保存|导出|折扣|优惠券|导入|上传|应用/i.test(text)) return "medium";
    if (/filter|search|view|open|expand|sort|next|previous|筛选|搜索|查看|打开|展开|排序|下一页|上一页/i.test(text)) return "low";
    if (node.tagName === "A" && node.href && !sameOrigin(node.href)) return "medium";
    return "read";
  }

  function inferAction(label, context) {
    const text = `${label} ${context.nearestHeading || ""}`.toLowerCase();
    if (/export|导出/.test(text)) return "export data";
    if (/filter|筛选/.test(text)) return "open filters";
    if (/search|搜索/.test(text)) return "search records";
    if (/discount|coupon|折扣|优惠券/.test(text)) return "manage discounts";
    if (/order|订单/.test(text)) return "manage orders";
    if (/customer|客户/.test(text)) return "manage customers";
    if (/product|商品|产品/.test(text)) return "manage products";
    if (/ad|campaign|广告|投放/.test(text)) return "manage ads";
    return "unknown";
  }

  function getLabel(node) {
    const labelledBy = node.getAttribute("aria-labelledby");
    const fromLabelledBy = labelledBy
      ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ")
      : "";

    const explicitLabel = node.id ? document.querySelector(`label[for="${cssAttr(node.id)}"]`)?.textContent : "";
    const wrappedLabel = node.closest("label")?.textContent || "";

    return cleanText(
      node.getAttribute("aria-label") ||
        fromLabelledBy ||
        explicitLabel ||
        node.getAttribute("title") ||
        node.getAttribute("placeholder") ||
        node.getAttribute("name") ||
        wrappedLabel ||
        node.textContent ||
        safeValue(node) ||
        ""
    ).slice(0, 160);
  }

  function getContext(node) {
    const section = node.closest("section,aside,nav,main,header,footer,[role='dialog'],[role='navigation'],[aria-label],[class*='drawer'],[class*='modal']");
    const sectionLabel = section?.getAttribute("aria-label") || section?.className?.toString()?.slice(0, 80) || "";
    const nearestHeading = findNearestHeading(node);
    const form = node.closest("form,[role='dialog'],[aria-modal='true']");
    const formLabel = form?.getAttribute("aria-label") || findNearestHeading(form) || "";
    return {
      sectionLabel: cleanText(sectionLabel) || undefined,
      nearestHeading: cleanText(nearestHeading) || undefined,
      formLabel: cleanText(formLabel) || undefined
    };
  }

  function findNearestHeading(node) {
    let cursor = node;
    for (let depth = 0; cursor && depth < 5; depth += 1) {
      const heading = cursor.querySelector?.("h1,h2,h3,h4,h5,h6,[role='heading']");
      if (heading?.textContent) return heading.textContent;
      let previous = cursor.previousElementSibling;
      while (previous) {
        if (/^H[1-6]$/.test(previous.tagName) || previous.getAttribute("role") === "heading") return previous.textContent;
        const nested = previous.querySelector?.("h1,h2,h3,h4,h5,h6,[role='heading']");
        if (nested?.textContent) return nested.textContent;
        previous = previous.previousElementSibling;
      }
      cursor = cursor.parentElement;
    }
    return "";
  }

  function buildSelectorCandidates(node, id) {
    const candidates = [`[data-commerce-claw-id="${id}"]`];
    if (node.id) candidates.push(`#${CSS.escape(node.id)}`);
    for (const attr of ["data-testid", "data-test-id", "data-cy", "name", "aria-label", "title"]) {
      const value = node.getAttribute(attr);
      if (value) candidates.push(`${node.tagName.toLowerCase()}[${attr}="${cssAttr(value)}"]`);
    }
    const path = buildDomPath(node);
    if (path) candidates.push(path);
    return dedupe(candidates).slice(0, 6);
  }

  function buildDomPath(node) {
    const parts = [];
    let cursor = node;
    for (let depth = 0; cursor && cursor.nodeType === Node.ELEMENT_NODE && depth < 5; depth += 1) {
      const tag = cursor.tagName.toLowerCase();
      if (cursor.id) {
        parts.unshift(`#${CSS.escape(cursor.id)}`);
        break;
      }
      const parent = cursor.parentElement;
      if (!parent) break;
      const sameTag = [...parent.children].filter((child) => child.tagName === cursor.tagName);
      const index = sameTag.indexOf(cursor) + 1;
      parts.unshift(sameTag.length > 1 ? `${tag}:nth-of-type(${index})` : tag);
      cursor = parent;
    }
    return parts.join(" > ");
  }

  function scoreElementConfidence(node, label, selectors, context) {
    let score = 0.35;
    if (label && !/^element-\d+/.test(label)) score += 0.2;
    if (selectors.some((selector) => selector.includes("data-testid") || selector.includes("data-test-id"))) score += 0.2;
    if (node.id) score += 0.15;
    if (context.nearestHeading || context.formLabel) score += 0.1;
    if (isDisabled(node)) score -= 0.1;
    return Math.max(0.05, Math.min(0.99, Number(score.toFixed(2))));
  }

  function getElementFingerprint(node) {
    return [location.pathname, node.tagName, getLabel(node), getContext(node).nearestHeading, node.id, node.getAttribute("data-testid")].join("|");
  }

  function isUsefulElement(node) {
    if (!isVisible(node)) return false;
    if (node.closest("[data-commerce-claw-ignore='true']")) return false;
    const label = getLabel(node);
    const tag = node.tagName.toLowerCase();
    if (!label && !["input", "select", "textarea"].includes(tag)) return false;
    return true;
  }

  function isVisible(node) {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity) !== 0;
  }

  function isDisabled(node) {
    return Boolean(node.disabled || node.getAttribute("aria-disabled") === "true" || node.getAttribute("disabled") !== null);
  }

  function isInDialog(node) {
    return Boolean(node.closest("[role='dialog'],[aria-modal='true']"));
  }

  function sameOrigin(url) {
    try {
      return new URL(url).origin === location.origin;
    } catch {
      return false;
    }
  }

  function safeValue(node) {
    if (node.type === "password") return "";
    return node.value || "";
  }

  function cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function cssAttr(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function dedupe(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function hashString(input) {
    let hash = 0;
    for (let i = 0; i < input.length; i += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  }

  function createSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
})();
