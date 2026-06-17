const copy = {
  en: {
    brandSub: "Merchant backend cognition and execution agent",
    currentMerchant: "Current merchant",
    merchantStatus: "Shopify Admin · Authorized",
    navDiscover: "Platform discovery",
    navMap: "Backend mapping",
    navManual: "Manual generation",
    navExecute: "Autonomous execution",
    navEvolve: "Self-evolution",
    executionPermissions: "Execution permissions",
    observe: "Observe",
    automatic: "Automatic",
    lowRisk: "Low risk",
    needsApproval: "Needs approval",
    highRisk: "High risk",
    neverAuto: "Never automatic",
    heroTitle: "After first login, the agent learns how this merchant backend works.",
    learningMode: "Learning mode",
    adminOverview: "Overview",
    adminOrders: "Orders",
    adminCustomers: "Customers",
    adminProducts: "Products",
    adminDiscounts: "Discounts",
    adminAds: "Ads",
    ordersManagement: "Order management",
    export: "Export",
    filter: "Filter",
    createOrder: "Create order",
    order: "Order",
    customer: "Customer",
    amount: "Amount",
    status: "Status",
    paid: "Paid",
    pending: "Pending",
    drawerDetected: "Floating panel detected",
    drawerContent: "Filters · Date range · Order status · Tags",
    runScan: "Run scan",
    scanning: "Scanning",
    scanAgain: "Scan again",
    manualEyebrow: "Backend manual",
    manualTitle: "Pages and actions the agent remembers",
    commandTitle: "Tell it what you want",
    generatePlan: "Generate execution plan",
    itemCount: (count) => `${count} items`,
    command:
      "Find customers likely to repurchase cleanser products in the next 7 days, create targeted coupons for them, and ask me before sending anything."
  },
  zh: {
    brandSub: "后台认知与执行 Agent",
    currentMerchant: "当前商家",
    merchantStatus: "Shopify Admin · 已授权",
    navDiscover: "平台发现",
    navMap: "后台建图",
    navManual: "说明书生成",
    navExecute: "自主执行",
    navEvolve: "自我迭代",
    executionPermissions: "执行权限",
    observe: "观察",
    automatic: "自动",
    lowRisk: "低风险",
    needsApproval: "需确认",
    highRisk: "高风险",
    neverAuto: "禁止自动",
    heroTitle: "首次登录后，Agent 先学会“这个后台怎么工作”。",
    learningMode: "学习模式",
    adminOverview: "概览",
    adminOrders: "订单",
    adminCustomers: "客户",
    adminProducts: "商品",
    adminDiscounts: "折扣",
    adminAds: "广告",
    ordersManagement: "订单管理",
    export: "导出",
    filter: "筛选",
    createOrder: "创建订单",
    order: "订单",
    customer: "客户",
    amount: "金额",
    status: "状态",
    paid: "已支付",
    pending: "待处理",
    drawerDetected: "识别到悬浮面板",
    drawerContent: "筛选条件 · 日期范围 · 订单状态 · 标签",
    runScan: "运行扫描",
    scanning: "扫描中",
    scanAgain: "再次扫描",
    manualEyebrow: "后台说明书",
    manualTitle: "Agent 记住的页面与动作",
    commandTitle: "告诉它你要什么",
    generatePlan: "生成执行计划",
    itemCount: (count) => `${count} 条`,
    command: "我要找出未来 7 天可能复购洁面产品的客户，并给他们创建定向优惠券，但发出前需要我确认。"
  }
};

const stages = {
  en: {
    discover: {
      title: "Platform discovery",
      progress: 18,
      text: "Detect the signed-in domain, admin framework, main navigation, URL patterns, and permission state.",
      signals: [
        ["Platform fingerprint", "Detected Shopify Admin routing, order lists, and discount modules."],
        ["Authorization boundary", "Read only the current merchant backend. No cross-site reads and no sensitive data upload."],
        ["Data entry points", "Orders, customers, products, discounts, and ads can be observed."]
      ],
      manual: [["Platform", "admin.shopify.com", "Current merchant backend entry. Login state is valid and multi-tab observation is available."]]
    },
    map: {
      title: "Backend mapping",
      progress: 43,
      text: "Scan navigation, buttons, tables, forms, modals, and floating panels page by page, then assign semantics and risk levels to each element.",
      signals: [
        ["Navigation graph", "Orders, customers, products, discounts, and ads are identified as primary business pages."],
        ["Element semantics", "Export is low-risk data access; create order is high-risk transaction mutation; filter is safe navigation."],
        ["Modal memory", "The filter drawer contains date range, order status, and tag controls."]
      ],
      manual: [
        ["Page", "Orders /orders", "Read order tables and filter by date, status, and customer tags."],
        ["Button", "Export", "Export current filtered results. Low risk, but sensitive customer data export needs confirmation."],
        ["Button", "Filter", "Open the side filter drawer without changing backend data."],
        ["Drawer", "Order filter panel", "Compose date range, status, and tag filters for repurchase and ad attribution analysis."]
      ]
    },
    manual: {
      title: "Manual generation",
      progress: 66,
      text: "Turn backend structure into an executable operating manual: where to go, what to click, what to read, and which actions must be approved.",
      signals: [
        ["Task recipe", "Repurchase analysis = order history + customer contact eligibility + discount draft creation."],
        ["Risk rules", "Creating discounts, pausing ads, and batch messaging all enter the approval queue by default."],
        ["Failure recovery", "When a button or page changes, keep screenshot, URL, and DOM summary for relearning."]
      ],
      manual: [
        ["Recipe", "Repurchase coupon", "Orders page purchase cycles -> customer marketing consent -> discount page targeted coupon."],
        ["Recipe", "Ads inspection", "Ads spend and conversions -> attributed order GMV -> pause or budget recommendation."],
        ["Guard", "High-risk actions", "Pause ads, batch sends, product deletion, and price changes require human approval."]
      ]
    },
    execute: {
      title: "Autonomous execution",
      progress: 82,
      text: "The user states a goal. The agent retrieves the right path from the manual, plans steps, executes safe reads, and asks approval for business-changing actions.",
      signals: [
        ["Natural language", "Translate “run repurchase coupons” into order reads, customer segmentation, and discount drafts."],
        ["Multi-backend mapping", "The same task maps to different pages and buttons across Shopify, Youzan, and WooCommerce."],
        ["Action log", "Every click, read, generation, and blocked action is written to merchant memory."]
      ],
      manual: [
        ["Action", "Read orders", "Run automatically and record table fields plus date range."],
        ["Action", "Create coupon draft", "Draft can be generated automatically; publishing requires approval."],
        ["Action", "Export audience", "Requires confirmation of export scope and file destination."]
      ]
    },
    evolve: {
      title: "Self-evolution",
      progress: 100,
      text: "Like Hermes, the agent reviews which paths worked, which buttons changed, and which strategies produced ROI, then updates its manuals and policies.",
      signals: [
        ["Path evolution", "If the backend changes, the agent marks old paths invalid and explores again."],
        ["Policy evolution", "When ROI stays above target, low-risk actions can graduate toward trusted automation."],
        ["Manual versions", "Every platform and merchant backend map has versions and rollback history."]
      ],
      manual: [
        ["Memory", "Page graph v3", "Records navigation, button semantics, modals, table fields, and URL patterns."],
        ["Policy", "Trust ladder", "Observe -> suggest -> click-to-confirm -> trusted low-risk automation."],
        ["Review", "Weekly review", "Repurchase ROI, coupon conversion, ad anomalies, and path failures update strategy."]
      ]
    }
  },
  zh: {
    discover: {
      title: "平台发现",
      progress: 18,
      text: "识别当前登录域名、后台框架、主导航、页面 URL 结构和权限状态。",
      signals: [
        ["平台指纹", "检测到 Shopify Admin 风格路由、订单列表和折扣模块。"],
        ["授权边界", "只读取当前商家后台，不跨站读取，不上传敏感数据。"],
        ["数据入口", "订单、客户、商品、折扣、广告模块可进入观察。"]
      ],
      manual: [["Platform", "admin.shopify.com", "当前商家后台入口，登录态有效，支持多标签页观察。"]]
    },
    map: {
      title: "后台建图",
      progress: 43,
      text: "逐页扫描导航、按钮、表格、表单、弹窗和悬浮层，并为每个元素生成语义和风险等级。",
      signals: [
        ["导航图", "订单、客户、商品、折扣、广告被识别为一级业务页面。"],
        ["元素语义", "导出=低风险数据动作，创建订单=高风险交易动作，筛选=低风险浏览动作。"],
        ["弹窗记忆", "筛选抽屉包含日期范围、订单状态、标签条件。"]
      ],
      manual: [
        ["Page", "订单 /orders", "读取订单表格，支持按日期、状态、客户标签筛选。"],
        ["Button", "导出", "导出当前筛选结果，低风险，但导出敏感客户数据前需要确认。"],
        ["Button", "筛选", "打开右侧筛选抽屉，不改变后台数据。"],
        ["Drawer", "订单筛选面板", "可组合日期范围、订单状态、标签，用于定位复购和广告归因数据。"]
      ]
    },
    manual: {
      title: "说明书生成",
      progress: 66,
      text: "把后台页面结构转成可执行说明书：每个任务需要去哪里、点什么、读什么、哪些动作必须确认。",
      signals: [
        ["任务配方", "复购分析=订单页读取历史购买周期 + 客户页读取联系方式 + 折扣页创建券。"],
        ["风险规则", "创建折扣、暂停广告、批量发送消息全部默认进入确认队列。"],
        ["失败恢复", "按钮或页面变更时保留截图、URL、DOM 摘要，等待重新学习。"]
      ],
      manual: [
        ["Recipe", "复购发券", "订单页读取购买周期 -> 客户页筛选同意营销用户 -> 折扣页创建定向券。"],
        ["Recipe", "广告巡检", "广告页读取花费和转化 -> 订单页归因 GMV -> 输出暂停或加预算建议。"],
        ["Guard", "高风险动作", "暂停广告、批量发送、删除商品、修改价格必须人工确认。"]
      ]
    },
    execute: {
      title: "自主执行",
      progress: 82,
      text: "用户说一句目标，Agent 从说明书中检索路径，规划步骤，先执行安全读取，再把影响业务状态的动作交给用户确认。",
      signals: [
        ["自然语言", "把“我要做复购券”翻译成订单读取、客户分群、折扣草稿三段动作。"],
        ["多后台", "同一任务可以在 Shopify、有赞、WooCommerce 里映射到不同页面和按钮。"],
        ["动作日志", "每次点击、读取、生成、阻断都会写入商家记忆。"]
      ],
      manual: [
        ["Action", "读取订单", "自动执行，记录表格字段和时间范围。"],
        ["Action", "创建优惠券草稿", "可自动生成草稿，发布前必须确认。"],
        ["Action", "导出人群", "需要确认导出范围和文件目的地。"]
      ]
    },
    evolve: {
      title: "自我迭代",
      progress: 100,
      text: "像 Hermes 一样复盘：哪些路径成功、哪些按钮变了、哪些策略 ROI 好，然后更新说明书和执行策略。",
      signals: [
        ["路径进化", "如果后台改版，Agent 标记旧路径失效并重新探索页面。"],
        ["策略进化", "ROI 连续高于目标时，可把低风险动作升级为可信自动执行。"],
        ["说明书版本", "每个平台、每个商家的后台认知图谱都有版本和回滚记录。"]
      ],
      manual: [
        ["Memory", "页面图谱 v3", "记录导航、按钮语义、弹窗、表格字段和 URL 模式。"],
        ["Policy", "信任阶梯", "观察 -> 建议 -> 点击确认执行 -> 低风险自动执行。"],
        ["Review", "周复盘", "复购 ROI、发券转化、广告异常、路径失败率共同驱动策略更新。"]
      ]
    }
  }
};

const planSteps = {
  en: [
    ["Read", "Open the orders page, filter paid orders from the last 120 days, and aggregate purchase cycles by customer and category."],
    ["Analyze", "Identify cleanser customers entering a repurchase window in the next 7 days and exclude users without marketing consent."],
    ["Enrich", "Open the customer page to enrich contact fields, tags, and last-touch records."],
    ["Draft", "Open the discounts page and create targeted coupon drafts within merchant policy limits."],
    ["Confirm", "Publishing coupons and sending messages changes business state, so the action enters the approval queue."]
  ],
  zh: [
    ["读取", "打开订单页，筛选最近 120 天已支付订单，按客户和品类聚合购买周期。"],
    ["分析", "识别未来 7 天进入复购窗口的洁面客户，排除未同意营销触达的人。"],
    ["整合", "进入客户页补齐联系方式、标签和最近一次触达记录。"],
    ["草稿", "进入折扣页创建定向优惠券草稿，金额不超过商家策略预算。"],
    ["确认", "发布优惠券和发送消息属于业务影响动作，进入人工确认队列。"]
  ]
};

const navItems = document.querySelectorAll(".nav-item");
const title = document.querySelector("#stage-title");
const stageCopy = document.querySelector("#stage-copy");
const signals = document.querySelector("#signals");
const progress = document.querySelector("#progress-bar");
const manualList = document.querySelector("#manual-list");
const manualCount = document.querySelector("#manual-count");
const browserCard = document.querySelector(".browser-card");
const runScan = document.querySelector("#run-scan");
const planAction = document.querySelector("#plan-action");
const plan = document.querySelector("#plan");
const command = document.querySelector("#command");
const langButtons = document.querySelectorAll(".lang");

let currentStage = "discover";
let currentLang = "en";

function applyLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n;
    const value = copy[lang][key];
    if (typeof value === "string") node.textContent = value;
  });
  langButtons.forEach((button) => button.classList.toggle("active", button.dataset.lang === lang));
  command.value = copy[lang].command;
  renderStage(currentStage);
  if (plan.children.length > 0) renderPlan();
}

function renderStage(key) {
  currentStage = key;
  const stage = stages[currentLang][key];
  title.textContent = stage.title;
  stageCopy.textContent = stage.text;
  progress.style.width = `${stage.progress}%`;

  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.stage === key);
  });

  signals.innerHTML = stage.signals
    .map(
      ([name, text]) => `
        <div class="signal">
          <div class="dot"></div>
          <div>
            <b>${name}</b>
            <span>${text}</span>
          </div>
        </div>
      `
    )
    .join("");

  manualList.innerHTML = stage.manual
    .map(
      ([kind, name, text]) => `
        <article class="manual-item">
          <div class="manual-kind">${kind}</div>
          <div>
            <strong>${name}</strong>
            <p>${text}</p>
          </div>
        </article>
      `
    )
    .join("");
  manualCount.textContent = copy[currentLang].itemCount(stage.manual.length);
}

function runScanAnimation() {
  browserCard.classList.add("scanning");
  runScan.textContent = copy[currentLang].scanning;
  const order = ["discover", "map", "manual", "execute", "evolve"];
  let index = Math.max(0, order.indexOf(currentStage));
  const timer = setInterval(() => {
    renderStage(order[index]);
    index += 1;
    if (index >= order.length) {
      clearInterval(timer);
      runScan.textContent = copy[currentLang].scanAgain;
      setTimeout(() => browserCard.classList.remove("scanning"), 700);
    }
  }, 560);
}

function renderPlan() {
  renderStage("execute");
  plan.innerHTML = planSteps[currentLang]
    .map(
      ([name, text], index) => `
        <article class="plan-step">
          <strong>${index + 1}. ${name}</strong>
          <p>${text}</p>
        </article>
      `
    )
    .join("");
}

navItems.forEach((item) => {
  item.addEventListener("click", () => renderStage(item.dataset.stage));
});

langButtons.forEach((button) => {
  button.addEventListener("click", () => applyLanguage(button.dataset.lang));
});

runScan.addEventListener("click", runScanAnimation);
planAction.addEventListener("click", renderPlan);

applyLanguage(currentLang);
