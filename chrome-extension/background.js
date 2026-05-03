// Background Service Worker
// 处理插件后台逻辑和持久化

// 默认设置
const DEFAULT_SETTINGS = {
  apiEndpoint: 'https://api.openai.com/v1',
  model: 'gpt-4o',
  channel: 'wechat',
  advanceDays: 3,
  discountLevel: 'medium',
  lastSyncTime: null
};

// 插件安装时初始化
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('[AI 复购预测] 插件首次安装');

    // 初始化默认设置
    await chrome.storage.local.set(DEFAULT_SETTINGS);

    // 打开欢迎页
    chrome.tabs.create({
      url: 'pages/welcome.html'
    });
  } else if (details.reason === 'update') {
    console.log('[AI 复购预测] 插件已更新到', chrome.runtime.getManifest().version);
  }
});

// 从 popup 接收消息并处理
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request).then(sendResponse);
  return true; // 异步响应
});

async function handleMessage(request) {
  switch (request.action) {
    case 'analyze':
      return await analyzeCustomers(request.data);

    case 'sendTouch':
      return await sendTouchMessages(request.data);

    case 'getSettings':
      return await chrome.storage.local.get(null);

    case 'saveSettings':
      await chrome.storage.local.set(request.data);
      return { success: true };

    case 'getHistory':
      return await getHistory();

    default:
      return { error: 'Unknown action' };
  }
}

// 分析客户数据
async function analyzeCustomers(data) {
  const settings = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'advanceDays']);

  if (!settings.apiKey) {
    return { error: '请先配置 API Key' };
  }

  try {
    const response = await fetch(`${settings.apiEndpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o',
        messages: [
          { role: 'system', content: '你是一个电商复购预测专家，擅长分析用户购买周期。输出必须是有效的JSON格式。' },
          { role: 'user', content: buildPrompt(data.customers, settings.advanceDays || 3) }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      throw new Error(`API 调用失败: ${response.status}`);
    }

    const result = await response.json();
    const analysis = JSON.parse(result.choices[0].message.content);

    // 保存分析历史
    await saveAnalysisHistory(analysis);

    return { success: true, analysis };

  } catch (e) {
    console.error('分析失败:', e);
    return { error: e.message };
  }
}

// 构建分析提示词
function buildPrompt(customers, advanceDays = 3) {
  return `分析以下电商客户的购买历史，预测他们的复购时机。

客户数据：
${JSON.stringify(customers, null, 2)}

请计算：
1. 每个客户的购买周期（天）- 基于历史购买间隔的加权平均
2. 预测下次购买日期 = 最后一次购买日期 + 购买周期
3. 置信度评估：
   - 高：购买次数≥5且标准差<均值30%
   - 中：购买次数3-4且标准差<均值50%
   - 低：购买次数=2
4. 优先级分数 = 置信度分×客单价分×粘性分
5. 异常值处理：剔除超过2倍标准差的间隔

输出JSON格式：
{
  "high_priority": [
    {"user_id":"ID","name":"姓名","category":"品类","cycle_days":45,"predicted_date":"2026-05-15","confidence":"high","priority_score":8.5,"discount_amount":15}
  ],
  "medium_priority": [...],
  "excluded": [{"user_id":"ID","reason":"排除原因"}],
  "summary": {"total":100,"high":20,"medium":50,"excluded":30}
}

注意：
- 提前${advanceDays}天触达
- 优惠金额=品类均价×10%（最高50元）
- 高优先级：分数≥8
- 排除：周期不稳定或流失风险>75%`;
}

// 发送触达消息
async function sendTouchMessages(data) {
  const { users, channel, message } = data;
  const results = [];

  for (const user of users) {
    try {
      // 这里应该调用实际的发送接口
      // 微信/短信/邮件等
      await new Promise(r => setTimeout(r, 100)); // 模拟

      results.push({
        user_id: user.user_id,
        status: 'sent',
        timestamp: new Date().toISOString()
      });
    } catch (e) {
      results.push({
        user_id: user.user_id,
        status: 'failed',
        error: e.message
      });
    }
  }

  // 保存发送记录
  await saveSendHistory(results);

  return { success: true, results };
}

// 保存分析历史
async function saveAnalysisHistory(analysis) {
  const history = await chrome.storage.local.get(['analysisHistory']) || { analysisHistory: [] };

  history.analysisHistory.unshift({
    id: Date.now(),
    timestamp: new Date().toISOString(),
    summary: analysis.summary,
    high_count: analysis.high_priority?.length || 0,
    medium_count: analysis.medium_priority?.length || 0
  });

  // 只保留最近100条
  history.analysisHistory = history.analysisHistory.slice(0, 100);

  await chrome.storage.local.set(history);
}

// 保存发送历史
async function saveSendHistory(results) {
  const history = await chrome.storage.local.get(['sendHistory']) || { sendHistory: [] };

  history.sendHistory.unshift({
    id: Date.now(),
    timestamp: new Date().toISOString(),
    results
  });

  history.sendHistory = history.sendHistory.slice(0, 100);

  await chrome.storage.local.set(history);
}

// 获取历史记录
async function getHistory() {
  const history = await chrome.storage.local.get(['analysisHistory', 'sendHistory']);
  return history;
}

console.log('[AI 复购预测] Background Service Worker 已启动');