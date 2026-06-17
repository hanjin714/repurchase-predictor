const stages = {
  discover: {
    title: "平台发现",
    progress: 18,
    copy: "识别当前登录域名、后台框架、主导航、页面 URL 结构和权限状态。",
    signals: [
      ["平台指纹", "检测到 Shopify Admin 风格路由、订单列表和折扣模块。"],
      ["授权边界", "只读取当前商家后台，不跨站读取，不上传敏感数据。"],
      ["数据入口", "订单、客户、商品、折扣、广告模块可进入观察。"]
    ],
    manual: [
      ["Platform", "admin.shopify.com", "当前商家后台入口，登录态有效，支持多标签页观察。"]
    ]
  },
  map: {
    title: "后台建图",
    progress: 43,
    copy: "逐页扫描导航、按钮、表格、表单、弹窗和悬浮层，并为每个元素生成语义和风险等级。",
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
    copy: "把后台页面结构转成可执行说明书：每个任务需要去哪里、点什么、读什么、哪些动作必须确认。",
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
    copy: "用户说一句目标，Agent 从说明书中检索路径，规划步骤，先执行安全读取，再把影响业务状态的动作交给用户确认。",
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
    copy: "像 Hermes 一样复盘：哪些路径成功、哪些按钮变了、哪些策略 ROI 好，然后更新说明书和执行策略。",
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
};

const navItems = document.querySelectorAll(".nav-item");
const title = document.querySelector("#stage-title");
const copy = document.querySelector("#stage-copy");
const signals = document.querySelector("#signals");
const progress = document.querySelector("#progress-bar");
const manualList = document.querySelector("#manual-list");
const manualCount = document.querySelector("#manual-count");
const browserCard = document.querySelector(".browser-card");
const runScan = document.querySelector("#run-scan");
const planAction = document.querySelector("#plan-action");
const plan = document.querySelector("#plan");

let currentStage = "discover";

function renderStage(key) {
  currentStage = key;
  const stage = stages[key];
  title.textContent = stage.title;
  copy.textContent = stage.copy;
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
  manualCount.textContent = `${stage.manual.length} 条`;
}

function runScanAnimation() {
  browserCard.classList.add("scanning");
  runScan.textContent = "扫描中";
  const order = ["discover", "map", "manual", "execute", "evolve"];
  let index = Math.max(0, order.indexOf(currentStage));
  const timer = setInterval(() => {
    renderStage(order[index]);
    index += 1;
    if (index >= order.length) {
      clearInterval(timer);
      runScan.textContent = "再次扫描";
      setTimeout(() => browserCard.classList.remove("scanning"), 700);
    }
  }, 560);
}

function renderPlan() {
  renderStage("execute");
  const steps = [
    ["读取", "打开订单页，筛选最近 120 天已支付订单，按客户和品类聚合购买周期。"],
    ["分析", "识别未来 7 天进入复购窗口的洁面客户，排除未同意营销触达的人。"],
    ["整合", "进入客户页补齐联系方式、标签和最近一次触达记录。"],
    ["草稿", "进入折扣页创建定向优惠券草稿，金额不超过商家策略预算。"],
    ["确认", "发布优惠券和发送消息属于业务影响动作，进入人工确认队列。"]
  ];

  plan.innerHTML = steps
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

runScan.addEventListener("click", runScanAnimation);
planAction.addEventListener("click", renderPlan);

renderStage(currentStage);
