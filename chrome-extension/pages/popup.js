// 弹窗主逻辑
document.addEventListener('DOMContentLoaded', async () => {
  // 获取 DOM 元素
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsPanel = document.getElementById('settingsPanel');
  const mainContent = document.getElementById('mainContent');
  const platformInfo = document.getElementById('platformInfo');
  const platformBadge = document.getElementById('platformBadge');
  const customerCount = document.getElementById('customerCount');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const results = document.getElementById('results');
  const logPanel = document.getElementById('logPanel');
  const openWebui = document.getElementById('openWebui');

  // 状态
  let customers = [];
  let analysisResult = null;

  // 加载设置
  async function loadSettings() {
    const settings = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'channel', 'advanceDays']);
    if (settings.apiKey) document.getElementById('apiKey').value = settings.apiKey;
    if (settings.apiEndpoint) document.getElementById('apiEndpoint').value = settings.apiEndpoint;
    if (settings.model) document.getElementById('modelSelect').value = settings.model;
    if (settings.channel) document.getElementById('channelSelect').value = settings.channel;
    if (settings.advanceDays) document.getElementById('advanceDays').value = settings.advanceDays;
  }

  // 保存设置
  async function saveSettings() {
    const settings = {
      apiKey: document.getElementById('apiKey').value,
      apiEndpoint: document.getElementById('apiEndpoint').value || 'https://api.openai.com/v1',
      model: document.getElementById('modelSelect').value,
      channel: document.getElementById('channelSelect').value,
      advanceDays: parseInt(document.getElementById('advanceDays').value)
    };
    await chrome.storage.local.set(settings);
    showStatus('设置已保存', 'success');
  }

  // 检测平台
  async function detectPlatform() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab?.url || '';

    let platform = 'unknown';
    if (url.includes('youzan.com')) platform = '有赞';
    else if (url.includes('shopify.com')) platform = 'Shopify';
    else if (url.includes('woocommerce')) platform = 'WooCommerce';
    else if (url.includes('shoptop.com')) platform = 'Shoptop';

    platformBadge.textContent = platform === 'unknown' ? '通用页面' : platform;
    platformBadge.className = `platform-badge ${platform !== 'unknown' ? 'detected' : ''}`;
    return platform;
  }

  // 从页面获取客户数据
  async function fetchCustomersFromPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'getCustomers' });
      if (response && response.customers) {
        customers = response.customers;
        customerCount.textContent = `${customers.length} 位客户`;
        analyzeBtn.disabled = customers.length < 2;
        return customers;
      }
    } catch (e) {
      console.error('获取客户数据失败:', e);
    }
    return [];
  }

  // 调用 AI 进行分析
  async function analyzeCustomers() {
    const settings = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'advanceDays']);

    if (!settings.apiKey) {
      showStatus('请先配置 API Key', 'error');
      return;
    }

    showStatus('🔮 AI 正在分析购买周期...', 'loading');

    try {
      // 构建提示词
      const prompt = buildAnalysisPrompt(customers, settings.advanceDays || 3);

      // 调用 LLM
      const response = await fetch(`${settings.apiEndpoint}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.apiKey}`
        },
        body: JSON.stringify({
          model: settings.model || 'gpt-4o',
          messages: [
            { role: 'system', content: '你是一个电商复购预测专家，擅长分析用户购买周期。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3
        })
      });

      if (!response.ok) throw new Error('API 调用失败');

      const data = await response.json();
      const analysis = JSON.parse(data.choices[0].message.content);

      analysisResult = analysis;
      displayResults(analysis);

      showStatus(`分析完成！找到 ${analysis.high_priority?.length || 0} 位高优先级客户`, 'success');

    } catch (e) {
      console.error('分析失败:', e);
      showStatus('分析失败: ' + e.message, 'error');
    }
  }

  // 构建分析提示词
  function buildAnalysisPrompt(customers, advanceDays = 3) {
    const customersJson = JSON.stringify(customers, null, 2);
    return `请分析以下客户的购买历史，预测他们的复购时机。

客户数据：
${customersJson}

分析要求：
1. 计算每个客户的购买周期（天）
2. 预测每个客户的下次购买日期
3. 评估预测置信度（高/中/低）
4. 计算触达优先级分数
5. 考虑购买间隔的稳定性，识别异常值

输出格式（必须是有效 JSON）：
{
  "high_priority": [
    {"user_id": "客户ID", "name": "客户名", "category": "品类", "cycle_days": 45, "predicted_date": "2026-05-15", "confidence": "high", "priority_score": 8.5, "discount_amount": 15}
  ],
  "medium_priority": [...],
  "excluded": [{"user_id": "...", "reason": "周期不稳定/流失风险"}],
  "summary": {"total_analyzed": 100, "high_count": 20, "medium_count": 50, "excluded_count": 30}
}

注意：
- 高优先级：置信度高且优先级分 >= 8
- 中优先级：置信度中或优先级分 5-8
- 排除：购买间隔不稳定（标准差>50%）或超过1.5倍周期未购买
- 优惠金额 = 品类均价 * 10%（最高不超过50元）
- 提前 ${advanceDays} 天触达`;
  }

  // 展示结果
  function displayResults(analysis) {
    results.style.display = 'block';

    document.getElementById('highCount').textContent = analysis.high_priority?.length || 0;
    document.getElementById('mediumCount').textContent = analysis.medium_priority?.length || 0;
    document.getElementById('excludedCount').textContent = analysis.excluded?.length || 0;

    const listBody = document.getElementById('listBody');
    listBody.innerHTML = '';

    const allUsers = [
      ...(analysis.high_priority || []).map(u => ({ ...u, priority: 'high' })),
      ...(analysis.medium_priority || []).map(u => ({ ...u, priority: 'medium' }))
    ];

    allUsers.forEach((user, idx) => {
      const item = document.createElement('div');
      item.className = `customer-item ${user.priority}`;
      item.innerHTML = `
        <label>
          <input type="checkbox" data-user-id="${user.user_id}" data-priority="${user.priority}">
        </label>
        <div class="customer-info">
          <div class="customer-name">${user.name || user.user_id}</div>
          <div class="customer-meta">
            ${user.category || '综合'} |
            周期 ${user.cycle_days} 天 |
            预测 ${user.predicted_date} |
            置信度: ${user.confidence}
          </div>
        </div>
        <div class="customer-discount">¥${user.discount_amount || 10}</div>
      `;
      listBody.appendChild(item);
    });

    // 绑定选中事件
    listBody.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', updateSelectedCount);
    });
  }

  // 更新选中数量
  function updateSelectedCount() {
    const checked = document.querySelectorAll('#listBody input[type="checkbox"]:checked').length;
    document.getElementById('selectedCount').textContent = `已选 ${checked} 位`;
    document.getElementById('sendBtn').disabled = checked === 0;
  }

  // 发送触达消息
  async function sendTouch() {
    const selected = document.querySelectorAll('#listBody input[type="checkbox"]:checked');
    const settings = await chrome.storage.local.get(['channel']);

    showStatus('正在发送...', 'loading');

    const logContent = document.getElementById('logContent');
    logContent.innerHTML = '';
    logPanel.style.display = 'block';

    for (const cb of selected) {
      const userId = cb.dataset.userId;
      const priority = cb.dataset.priority;
      const user = analysisResult[`${priority}_priority`]?.find(u => u.user_id === userId);

      if (user) {
        // 模拟发送
        await new Promise(r => setTimeout(r, 300));

        const logItem = document.createElement('div');
        logItem.className = 'log-item success';
        logItem.textContent = `✓ 已发送 ${user.name || userId} - ${user.category || '综合'} - ${user.predicted_date}`;
        logContent.appendChild(logItem);
      }
    }

    showStatus(`发送完成！共发送 ${selected.length} 条触达`, 'success');
  }

  // 显示状态消息
  function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('statusMessage');
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';

    if (type !== 'loading') {
      setTimeout(() => {
        statusEl.style.display = 'none';
      }, 3000);
    }
  }

  // 全选
  document.getElementById('selectAll')?.addEventListener('change', (e) => {
    document.querySelectorAll('#listBody input[type="checkbox"]').forEach(cb => {
      cb.checked = e.target.checked;
    });
    updateSelectedCount();
  });

  // 绑定事件
  settingsBtn.addEventListener('click', () => {
    const isVisible = settingsPanel.style.display !== 'none';
    settingsPanel.style.display = isVisible ? 'none' : 'block';
    mainContent.style.display = isVisible ? 'block' : 'none';
  });

  document.getElementById('saveSettings').addEventListener('click', saveSettings);
  analyzeBtn.addEventListener('click', analyzeCustomers);
  document.getElementById('sendBtn').addEventListener('click', sendTouch);
  document.getElementById('closeLogBtn').addEventListener('click', () => {
    logPanel.style.display = 'none';
  });
  openWebui.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'webui.html' });
  });

  // 初始化
  await loadSettings();
  await detectPlatform();
  await fetchCustomersFromPage();
});