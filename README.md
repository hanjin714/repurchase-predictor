# AI Repurchase Prediction Skill | AI 复购预测 Skill

[English](#english) | [中文](#中文)

---

## English

### Overview

AI-powered repurchase prediction skill. Analyze customer purchase rhythms and automatically reach out at the optimal time to drive repeat purchases.

> Install this Skill and AI will automatically analyze each customer's purchase cycle, proactively reminding them before they're likely to buy again — you just click "Send".

### Use Cases

| Scenario | Description |
|----------|-------------|
| Independent Site Operator | Want to keep old customers repurchasing, reduce acquisition cost |
| Private Traffic Manager | Have customer WeChat/email, want automated repurchase reminders |
| E-commerce Seller | Want to ditch "mass marketing" for precise outreach |

### Quick Start

#### Method 1: Chrome Extension (Recommended)

For merchants who don't want technical integration and prefer using existing admin panels.

```
Install → Open Customers Page → Click "AI Repurchase" → Select Customers → Send
```

**Supported Platforms**:
- Youzan
- Shopify Admin
- WooCommerce
- Custom sites (generic scraping)

**Features**:
1. Auto-read customer data from current page (no export needed)
2. AI analyzes purchase cycles, predicts customers likely to repurchase in 3-7 days
3. Priority ranking, batch selection for sending
4. Multi-channel: WeChat / SMS / Email

#### Method 2: API Integration

For independent sites with technical teams, embedding prediction capabilities into their system.

```python
from repurchase_agent import RepurchaseAgent

# Initialize (one Agent per business line)
agent = RepurchaseAgent(
    business_id="YOUR_SHOP_ID",
    config={
        "advance_days": 3,
        "budget": 500,
        "channel": "wechat"
    }
)

# Input: customer purchase history
users_data = [
    {
        "user_id": "U001",
        "avg_amount": 168.0,
        "purchases": {
            "skincare": [
                {"order_date": "2025-08-01", "amount": 128},
                {"order_date": "2025-09-15", "amount": 145},
            ]
        }
    }
]

# Run weekly cycle
result = agent.run_weekly_cycle(
    users_data=users_data,
    categories=["skincare"],
    category_avg_price={"skincare": 150.0}
)

# Output: prediction results
# {
#   "high_priority": [...],
#   "medium_priority": [...],
#   "excluded_users": [...],
#   "touch_count": 32,
#   "report": "weekly report...",
#   "tuning": {...}
# }
```

#### Method 3: CSV Import

For merchants without technical teams who want to try first.

1. Export order history CSV from admin panel
2. Drag into tool page
3. Auto-generate prediction + outreach list
4. Export and send

### Core Concepts

#### 1. Purchase Cycle

AI calculates **each customer's** purchase cycle for **each category**:

```
Customer Zhang San:
  Skincare: Last purchased 10 days ago, historically buys every 45 days
     → Prediction: May buy again in 35 days (45-10)
     → Reach out 3 days early: in 32 days

Customer Li Si:
  Clothing: Purchase intervals unstable (std dev > 50%)
     → Marked as "cycle unstable", lower outreach priority
```

#### 2. Confidence Level

| Level | Condition | Description |
|-------|-----------|-------------|
| High | Purchases ≥ 5, stable intervals (std dev < mean 30%) | Reliable prediction, prioritize outreach |
| Medium | Purchases 3-4, relatively stable | Usable prediction, monitor |
| Low | Purchases = 2 | Insufficient data, outreach cautiously |

#### 3. Outreach Priority

```
Priority Score = Confidence Score × Order Value Score × Engagement Score

- Confidence: High=3, Medium=2, Low=1
- Order Value: Above average=2, Below=1
- Engagement: More purchases = higher score
```

When budget runs out, only reach high-priority customers.

#### 4. Auto-Tuning

AI **learns weekly** from past results, automatically adjusting parameters:

- Prediction too early → Reduce advance days by 1 next week
- Low ROI but high coupon usage → Reduce discount amount
- Category conversion rate > 20% → Increase that category's weight

### Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    E-commerce Admin / Independent Site           │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│   │ Orders   │  │ Customers│  │ Products │  │  Events  │     │
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Data Sync
┌─────────────────────────────────────────────────────────────────┐
│                  AI Repurchase Prediction Skill                  │
│   ┌───────────┐   ┌───────────┐   ┌───────────┐              │
│   │  PLANNER  │──▶│  MEMORY   │──▶│  PREDICT  │              │
│   └───────────┘   └───────────┘   └───────────┘              │
│          │                                    │                │
│          │           ┌───────────┐            │                │
│          └──────────▶│   SELECT  │◀───────────┘                │
│                      └───────────┘                               │
│                            │                                    │
│                            ▼                                    │
│                      ┌───────────┐                             │
│                      │  GENERATE │                             │
│                      └───────────┘                             │
│                            │                                    │
│                            ▼                                    │
│                      ┌───────────┐                             │
│                      │   TUNE    │                             │
│                      └───────────┘                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Outreach Execution
┌─────────────────────────────────────────────────────────────────┐
│                       Delivery Channels                         │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│   │  WeChat  │  │   SMS    │  │  Email   │  │App Push  │     │
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘     │
└─────────────────────────────────────────────────────────────────┘
```

### KPIs

| Metric | Definition | Target |
|--------|------------|--------|
| Repurchase Rate | % of reached customers who purchased within window | > 15% |
| Response Rate | % of reached customers who responded | > 30% |
| ROI | (GMV Increment × Margin - Cost) / Cost | > 3x |
| Prediction Accuracy | % of actual purchases within ±3 days of prediction | > 60% |

### File Structure

```
repurchase-predictor/
├── SKILL.md                      # Skill definition
├── README.md                     # This file
├── MEMORY.md                     # Memory structure
├── scripts/
│   ├── agent_orchestrator.py     # Agent orchestration
│   ├── self_tuning_agent.py       # Auto-tuning engine
│   ├── memory_store.py           # Memory storage
│   ├── purchase_cycle_calculator.py  # Purchase cycle calculation
│   ├── coupon_generator.py       # Outreach content generation
│   └── report_generator.py       # Weekly report generation
├── chrome-extension/             # Chrome browser extension
│   ├── manifest.json             # Extension config
│   ├── background.js             # Background script
│   ├── content.js                # Page content reader
│   ├── popup.html/js/css         # Popup UI
│   ├── webui.html/js/css        # Web dashboard
│   └── pages/                   # Other pages
├── memory/                        # Memory storage (JSON)
└── config/
    └── default_config.json       # Default config
```

### Browser Extension Guide

**Installation**:
1. Download extension folder
2. Open Chrome → `chrome://extensions/`
3. Enable Developer Mode
4. Click "Load unpacked" → Select `chrome-extension` folder

**Configuration**:
1. Click extension icon → Settings (⚙️)
2. Enter your LLM API Key (OpenAI/Claude compatible)
3. Select channel and advance days
4. Save

**Usage**:
1. Open e-commerce customer list page
2. Click extension icon
3. Click "Smart Analysis"
4. AI reads page data and calculates purchase cycles
5. View results: High / Medium / Excluded priority
6. Select customers → Click "Send Outreach"
7. View sending log

### Integration

#### Youzan
```python
yzz_client = YouZanClient(app_id, app_secret)
orders = yzz_client.order.list()
customers = yzz_client.customer.list()
# Convert format and pass to Agent
```

#### Shopify
```python
import shopify
shopify.ShopifyResource.set_access_token(access_token)
orders = shopify.Order.find()
# Convert format and pass to Agent
```

#### WooCommerce
```python
orders = requests.get(
    f"{wp_url}/wp-json/wc/v3/orders",
    auth=(consumer_key, consumer_secret)
)
# Convert format and pass to Agent
```

### Version History

| Version | Date | Content |
|---------|------|---------|
| v1.0 | 2026-05 | Basic prediction + single category outreach + weekly report |
| v1.1 | 2026-05 | Agent loop + auto-tuning engine + long-term memory |

### Roadmap

- v1.2: Churn warning → Manual intervention channel
- v2.0: Cross-category prediction + API开放

---

## 中文

### 概述

基于 AI 的复购预测技能。分析用户购买节奏，在最佳时机自动触达用户，推动复购行为。

> 装上这个 Skill，AI 会自动分析每个客户的购买周期，在他们快要再次购买前主动提醒——你只需要点一下"发送"。

### 适用场景

| 场景 | 说明 |
|------|------|
| 独立站运营者 | 想让老客户持续回购，降低获客成本 |
| 私域管理者 | 有客户微信/邮箱，想要自动化复购提醒 |
| 电商卖家 | 想告别"大海报投放"，用精准触达代替 |

### 快速开始

#### 方式一：浏览器插件（推荐）

适合不想技术对接，直接在现有后台使用的商家。

```
安装插件 → 打开客户页面 → 点「AI 复购预测」→ 选择客户 → 点发送
```

**支持平台**：
- 有赞微小店 / 有赞商家后台
- Shopify Admin
- WooCommerce 后台
- 自建站（通用抓取）

**插件功能**：
1. 自动读取当前页面客户数据（无需导出）
2. AI 分析购买周期，预测 3-7 天内会复购的用户
3. 按优先级排序，可批量勾选发送
4. 支持微信/短信/邮件多种触达方式

#### 方式二：API 接入

适合有技术团队的独立站，把预测能力嵌入自己的系统。

```python
from repurchase_agent import RepurchaseAgent

# 初始化（一个业务线一个 Agent）
agent = RepurchaseAgent(
    business_id="YOUR_SHOP_ID",
    config={
        "advance_days": 3,
        "budget": 500,
        "channel": "wechat"
    }
)

# 输入：用户购买历史
users_data = [
    {
        "user_id": "U001",
        "avg_amount": 168.0,
        "purchases": {
            "护肤": [
                {"order_date": "2025-08-01", "amount": 128},
                {"order_date": "2025-09-15", "amount": 145},
            ]
        }
    }
]

# 运行周循环
result = agent.run_weekly_cycle(
    users_data=users_data,
    categories=["护肤"],
    category_avg_price={"护肤": 150.0}
)

# 输出：预测结果
# {
#   "high_priority": [...],
#   "medium_priority": [...],
#   "excluded_users": [...],
#   "touch_count": 32,
#   "report": "周报文本...",
#   "tuning": {...}
# }
```

#### 方式三：CSV 导入

适合没有技术团队，想先试用的商家。

1. 从后台导出订单历史 CSV
2. 拖入工具页面
3. 自动生成预测 + 触达名单
4. 导出发送

### 核心概念

#### 1. 购买周期

AI 会计算**每个客户**对**每个品类**的购买周期：

```
客户张三：
  护肤：上次买是 10 天前，历史上每 45 天买一次
     → 预测：35 天后（45-10）可能再次购买
     → 提前 3 天：32 天后触达

客户李四：
  服装：购买间隔不稳定（标准差 > 50%）
     → 标记为"周期不稳定"，降低发优先级
```

#### 2. 置信度

| 置信度 | 条件 | 说明 |
|--------|------|------|
| 高 | 购买次数 ≥ 5，且间隔稳定（标准差 < 均值 30%） | 预测可靠，优先触达 |
| 中 | 购买次数 3-4，且间隔较稳定 | 预测可用，保持观察 |
| 低 | 购买次数 = 2 | 数据不足，谨慎触达 |

#### 3. 触达优先级

```
优先级分 = 置信度分 × 客单价分 × 粘性分

- 置信度分：高=3, 中=2, 低=1
- 客单价分：高于均值=2, 低于=1
- 粘性分：购买次数越多越高
```

预算耗尽时，只触达高优先级用户。

#### 4. 自我调参

AI 会**每周学习**上周效果，自动调整参数：

- 预测偏早 → 下周把提前天数减少 1 天
- ROI 低但用券多 → 压缩优惠力度
- 某品类转化率 > 20% → 加大该品类权重

### 数据流程图

```
┌─────────────────────────────────────────────────────────────────┐
│                        商家后台 / 独立站                          │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│   │ 订单数据  │  │ 用户数据  │  │ 商品数据  │  │ 行为数据  │        │
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ 数据同步
┌─────────────────────────────────────────────────────────────────┐
│                     AI 复购预测 Skill                             │
│   ┌───────────┐   ┌───────────┐   ┌───────────┐              │
│   │  PLANNER  │──▶│  MEMORY   │──▶│  PREDICT  │              │
│   └───────────┘   └───────────┘   └───────────┘              │
│          │                                    │                │
│          │           ┌───────────┐            │                │
│          └──────────▶│   SELECT  │◀───────────┘                │
│                      └───────────┘                               │
│                            │                                    │
│                            ▼                                    │
│                      ┌───────────┐                             │
│                      │  GENERATE │                             │
│                      └───────────┘                             │
│                            │                                    │
│                            ▼                                    │
│                      ┌───────────┐                             │
│                      │   TUNE    │                             │
│                      └───────────┘                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ 触达执行
┌─────────────────────────────────────────────────────────────────┐
│                         发送渠道                                 │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│   │ 微信服务号│  │ 短信     │  │ 邮件     │  │ APP推送  │        │
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└─────────────────────────────────────────────────────────────────┘
```

### 效果指标

| 指标 | 定义 | 目标 |
|------|------|------|
| 复购转化率 | 触达用户中在窗口期内购买的比例 | > 15% |
| 触达响应率 | 收到消息后完成购买的比例 | > 30% |
| ROI | (GMV增量 × 毛利率 - 成本) / 成本 | > 3x |
| 预测准确率 | 实际购买日在预测 ±3 天内的比例 | > 60% |

### 文件结构

```
repurchase-predictor/
├── SKILL.md                      # 技能定义文档
├── README.md                     # 本文件
├── MEMORY.md                     # 长期记忆结构
├── scripts/
│   ├── agent_orchestrator.py     # Agent 编排层（核心调度）
│   ├── self_tuning_agent.py      # 自我调参引擎
│   ├── memory_store.py           # 长期记忆读写
│   ├── purchase_cycle_calculator.py  # 购买周期计算
│   ├── coupon_generator.py       # 触达内容生成
│   └── report_generator.py       # 周报生成
├── chrome-extension/             # Chrome 浏览器插件
│   ├── manifest.json             # 插件配置
│   ├── background.js              # 后台常驻脚本
│   ├── content.js                # 页面内容读取
│   ├── popup.html/js/css          # 弹窗界面
│   ├── webui.html/js/css          # Web 管理界面
│   └── pages/                     # 其他页面
├── memory/                        # 记忆存储（JSON）
└── config/
    └── default_config.json       # 默认配置
```

### 浏览器插件使用指南

**安装**：
1. 下载插件文件夹
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启「开发者模式」
4. 点击「加载已解压的扩展程序」，选择 `chrome-extension` 文件夹

**配置**：
1. 点击插件图标，进入设置页面
2. 填入你的 LLM API Key（支持 OpenAI、Claude 等兼容 API）
3. 选择触达渠道和提前天数
4. 保存设置

**使用**：
1. 打开电商后台的客户列表页面
2. 点击插件图标
3. 点击「一键智能分析」
4. AI 自动读取页面客户数据并分析购买周期
5. 查看结果：高优先级 / 中优先级 / 已排除
6. 勾选要触达的客户，点击「发送触达消息」
7. 查看发送日志

### 常见问题

**Q: 需要多少历史数据？**
A: 每个用户至少 2 次购买记录才能计算周期。数据越多（5次以上），预测越准。

**Q: 哪些品类适合？**
A: 消耗型商品效果最好：护肤美妆、食品保健品、日清家清、服装配件。

**Q: 和优惠券有什么区别？**
A: 优惠券是工具，预测是脑子。这个 Skill 会告诉你"该给谁发、发多少、什么时候发"。

**Q: 可以不用优惠券吗？**
A: 可以。触达内容可以是：优惠信息、新品提醒、使用tips。优惠只是其中一种形式。

**Q: 数据安全吗？**
A: 所有计算在本地/你的服务器完成，数据不出域。Skill 本身不存储用户敏感信息。

### 集成方式

#### 有赞
```python
yzz_client = YouZanClient(app_id, app_secret)
orders = yzz_client.order.list()
customers = yzz_client.customer.list()
```

#### Shopify
```python
import shopify
shopify.ShopifyResource.set_access_token(access_token)
orders = shopify.Order.find()
```

#### WooCommerce
```python
orders = requests.get(
    f"{wp_url}/wp-json/wc/v3/orders",
    auth=(consumer_key, consumer_secret)
)
```

### 版本历史

| 版本 | 日期 | 内容 |
|------|------|------|
| v1.0 | 2026-05 | 基础预测 + 单品类触达 + 周报 |
| v1.1 | 2026-05 | Agent 闭环 + 自我调参引擎 + 长期记忆层 |

### 下期规划

- v1.2: 用户流失预警 → 人工介入通道
- v2.0: 跨品类关联预测 + API 开放