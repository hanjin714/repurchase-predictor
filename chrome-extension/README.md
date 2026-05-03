# AI Repurchase Prediction - Chrome Extension

AI-powered repurchase prediction assistant. Analyze customer purchase cycles and automatically identify the best time to reach out, driving repeat purchases.

---

# AI 复购预测助手 - Chrome 浏览器插件

基于 AI 的复购预测助手。分析客户购买周期，自动识别最佳触达时机，推动复购行为。

[English](#english) | [中文](#中文)

---

## English

### Features

- **Smart Analysis**: Automatically reads customer data from page and calculates purchase cycles using AI
- **Priority Ranking**: Identifies high-value customers based on confidence score, order frequency, and spending
- **Multi-Platform Support**: Works with Youzan, Shopify, WooCommerce, and generic websites
- **Multi-Channel Delivery**: Supports WeChat, SMS, Email, and App Push
- **Custom LLM**: Connect your own API key (OpenAI, Claude, etc.)

### Installation

1. Download or clone this extension folder
2. Open Chrome, go to `chrome://extensions/`
3. Enable **Developer Mode** (top right toggle)
4. Click **Load unpacked**
5. Select the `chrome-extension` folder

### Configuration

1. Click the extension icon in Chrome toolbar
2. Go to Settings (⚙️)
3. Enter your LLM API Key
4. Select your preferred channel (WeChat/SMS/Email)
5. Set advance days (default: 3 days before predicted repurchase)
6. Click **Save Settings**

### Usage

1. Open your e-commerce admin panel (Youzan / Shopify / WooCommerce)
2. Go to the **Customers** page
3. Click the extension icon
4. Click **Smart Analysis** button
5. AI will automatically:
   - Read customer data from current page
   - Calculate purchase cycles
   - Predict repurchase timing
   - Rank by priority
6. Review results:
   - **High Priority**: Recommended for immediate outreach
   - **Medium Priority**: Good candidates
   - **Excluded**: Churn risk or unstable cycles
7. Select customers and click **Send** to initiate outreach

### Web Management Interface

Click "Open Web Dashboard" at the bottom to access:
- **Dashboard**: Overview statistics
- **Customers**: Import and manage customer data
- **Analysis**: Configure parameters and run predictions
- **Settings**: API key and outreach strategy
- **History**: View past outreach records

### Supported Platforms

| Platform | Status | Notes |
|----------|--------|-------|
| Youzan | ✅ Supported | youzan.com |
| Shopify | ✅ Supported | shopify.com |
| WooCommerce | ✅ Supported | WordPress + WooCommerce |
| Shoptop | ✅ Supported | shoptop.com |
| Generic Websites | ✅ Supported | Auto-detect customer elements |

### FAQ

**Q: Do I need an API key?**
A: Yes, you need your own LLM API key to use the AI analysis feature. Supports OpenAI GPT-4o, Claude 3.5 Sonnet, and compatible APIs.

**Q: Is my data secure?**
A: All data processing happens locally. Your customer data is not stored on any external servers.

**Q: How does the prediction work?**
A: The AI analyzes each customer's purchase history to calculate their personal purchase cycle, then predicts when they're likely to buy again. It prioritizes based on confidence, spending level, and engagement.

---

## 中文

### 功能特点

- **智能分析**：自动读取页面客户数据，AI 计算购买周期
- **优先级排序**：根据置信度、购买频次、消费金额识别高价值客户
- **多平台支持**：支持有赞、Shopify、WooCommerce、通用网站
- **多渠道触达**：支持微信、短信、邮件、APP推送
- **自定义 LLM**：接入自己的 API Key（OpenAI、Claude 等）

### 安装步骤

1. 下载或克隆本插件文件夹
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角**开发者模式**
4. 点击**加载已解压的扩展程序**
5. 选择 `chrome-extension` 文件夹

### 配置

1. 点击 Chrome 工具栏中的插件图标
2. 进入设置（⚙️）
3. 填入你的 LLM API Key
4. 选择触达渠道（微信/短信/邮件）
5. 设置提前天数（默认：预测复购日前 3 天）
6. 点击**保存设置**

### 使用方法

1. 打开你的电商后台（有赞 / Shopify / WooCommerce）
2. 进入**客户列表**页面
3. 点击插件图标
4. 点击**一键智能分析**
5. AI 自动完成：
   - 读取当前页面客户数据
   - 计算购买周期
   - 预测复购时间
   - 按优先级排序
6. 查看结果：
   - **高优先级**：建议立即触达
   - **中优先级**：不错的候选客户
   - **已排除**：流失风险高或周期不稳定
7. 勾选客户，点击**发送**开始触达

### Web 管理界面

点击底部的「打开 Web 管理界面」可进入：
- **工作台**：统计概览
- **客户管理**：导入和管理客户数据
- **预测分析**：配置参数并运行预测
- **设置**：API Key 和触达策略
- **发送记录**：查看历史触达记录

### 支持平台

| 平台 | 状态 | 备注 |
|------|------|------|
| 有赞 | ✅ 已支持 | youzan.com |
| Shopify | ✅ 已支持 | shopify.com |
| WooCommerce | ✅ 已支持 | WordPress + WooCommerce |
| Shoptop | ✅ 已支持 | shoptop.com |
| 通用网站 | ✅ 已支持 | 自动识别客户元素 |

### 常见问题

**Q: 需要 API Key 吗？**
A: 是的，使用 AI 分析功能需要自己的 LLM API Key。支持 OpenAI GPT-4o、Claude 3.5 Sonnet 及兼容 API。

**Q: 数据安全吗？**
A: 所有数据处理在本地完成。您的客户数据不会被上传到任何外部服务器。

**Q: 预测原理是什么？**
A: AI 分析每位客户的历史购买记录，计算个人购买周期，预测其下次购买时间。按置信度、消费水平、互动程度综合排序。

---

## File Structure

```
chrome-extension/
├── manifest.json          # Extension config
├── background.js         # Background service worker
├── content.js           # Content script (read page data)
├── popup.html/js/css    # Popup UI
├── webui.html/js/css    # Web dashboard
├── pages/
│   └── welcome.html     # Welcome page
└── images/
    └── *.svg            # Icons
```

## Version

- **v1.0.0** - Initial release

## License

MIT