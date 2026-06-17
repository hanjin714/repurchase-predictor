# Commerce Claw

Commerce Claw 是一个 Claw 化的电商 RPA Agent。它运行在商家身边，观察已授权的商家后台，统一订单、客户、商品、广告和优惠券数据，建立长期记忆，并在授权范围内执行运营动作。

项目默认以英文为主，中文用于商家侧界面、本地市场文档和演示说明。

## 核心闭环

1. 观察商家后台数据。
2. 存储标准化的订单、客户、商品、广告和优惠券数据。
3. 运行复购预测等运营 Agent。
4. 提出或执行已授权动作。
5. 复盘结果并迭代策略。

## 产品形态

- 本地优先的桌面端，或浏览器扩展加本地 companion。
- 商家填入自己购买的大模型 API Key。
- 平台适配器读取已登录的商家后台。
- 敏感数据默认保存在本地。
- 在建立信任前，所有影响业务状态的动作都需要商家确认。

## 当前原型

这个 scaffold 包含：

- Claw runtime 边界
- 电商数据模型和记忆层
- 平台 adapter 合约
- mock Shopify adapter
- 复购预测 agent
- 动作审批策略
- Hermes-style 自我迭代回路
- 双语交互预览页
- CLI 初始化与模型配置
- 本地 Gateway
- Chrome Extension

```bash
npm install
npm run typecheck
npm run demo
```

## OpenClaw-like 运行方式

当前结构已经切到：

```text
CLI
  -> Local Gateway
  -> Chrome Extension
  -> Merchant Backend
```

常用命令：

```bash
npm run claw -- init
npm run claw -- config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY
npm run gateway
npm run claw -- browser install
```

完整流程见 [Install And Run](./docs/INSTALL.md)。

## 交互预览

打开 `preview.html` 可以看到：

- 首次登录后的平台发现
- 商家后台页面建图
- 元素和弹窗记忆
- 可执行后台说明书生成
- 自然语言任务规划
- Hermes-style 策略进化

预览默认英文，并支持 EN/中文 切换。
