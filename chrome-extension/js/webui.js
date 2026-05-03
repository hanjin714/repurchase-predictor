// WebUI 主逻辑
document.addEventListener('DOMContentLoaded', () => {
  // 初始化
  initTabs();
  loadSettings();
  loadHistory();

  // 标签页切换
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.dataset.tab;
      switchTab(tabId);
    });
  });

  // 保存设置
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);

  // 运行预测
  document.getElementById('runAnalysisBtn').addEventListener('click', runAnalysis);

  // 导入客户
  document.getElementById('importCustomersBtn').addEventListener('click', () => {
    document.getElementById('importModal').style.display = 'flex';
  });

  document.getElementById('cancelImportBtn').addEventListener('click', () => {
    document.getElementById('importModal').style.display = 'none';
  });

  document.getElementById('selectFileBtn').addEventListener('click', () => {
    document.getElementById('fileInput').click();
  });

  document.getElementById('fileInput').addEventListener('change', handleFileSelect);

  document.getElementById('confirmImportBtn').addEventListener('click', importCustomers);
});

// 标签页切换
function switchTab(tabId) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.tab === tabId);
  });

  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.toggle('active', tab.id === tabId);
  });
}

function initTabs() {
  // 默认显示工作台
  document.querySelector('.nav-item[data-tab="dashboard"]').classList.add('active');
  document.getElementById('dashboard').classList.add('active');
}

// 加载设置
async function loadSettings() {
  const settings = await chrome.storage.local.get(null);
  if (settings.apiKey) document.getElementById('settingsApiKey').value = settings.apiKey;
  if (settings.apiEndpoint) document.getElementById('settingsApiEndpoint').value = settings.apiEndpoint;
  if (settings.model) document.getElementById('settingsModel').value = settings.model;
  if (settings.channel) document.getElementById('settingsChannel').value = settings.channel;
  if (settings.advanceDays) document.getElementById('settingsAdvanceDays').value = settings.advanceDays;
  if (settings.budget) document.getElementById('settingsBudget').value = settings.budget;
  if (settings.discountLevel) document.getElementById('settingsDiscount').value = settings.discountLevel;
}

// 保存设置
async function saveSettings() {
  const settings = {
    apiKey: document.getElementById('settingsApiKey').value,
    apiEndpoint: document.getElementById('settingsApiEndpoint').value || 'https://api.openai.com/v1',
    model: document.getElementById('settingsModel').value,
    channel: document.getElementById('settingsChannel').value,
    advanceDays: parseInt(document.getElementById('settingsAdvanceDays').value),
    budget: parseInt(document.getElementById('settingsBudget').value),
    discountLevel: document.getElementById('settingsDiscount').value
  };

  await chrome.storage.local.set(settings);
  showToast('设置已保存', 'success');
}

// 运行预测分析
async function runAnalysis() {
  const settings = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'advanceDays']);

  if (!settings.apiKey) {
    showToast('请先配置 API Key', 'error');
    switchTab('settings');
    return;
  }

  const btn = document.getElementById('runAnalysisBtn');
  btn.disabled = true;
  btn.textContent = '🔄 分析中...';

  try {
    // 从存储中获取客户数据
    const data = await chrome.storage.local.get(['customers', 'purchaseHistory']);

    if (!data.customers || data.customers.length === 0) {
      showToast('请先导入客户数据', 'error');
      return;
    }

    // 构建分析请求
    const response = await fetch(`${settings.apiEndpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o',
        messages: [
          { role: 'system', content: '你是一个电商复购预测专家，输出必须是有效的JSON格式。' },
          { role: 'user', content: buildAnalysisPrompt(data.customers, settings.advanceDays || 3) }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) throw new Error('API 调用失败');

    const result = await response.json();
    const analysis = JSON.parse(result.choices[0].message.content);

    // 显示结果
    displayAnalysisResults(analysis);

    // 保存分析结果
    await chrome.storage.local.set({ lastAnalysis: analysis });

    showToast('分析完成', 'success');

  } catch (e) {
    console.error('分析失败:', e);
    showToast('分析失败: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔮 开始预测分析';
  }
}

// 构建分析提示词
function buildAnalysisPrompt(customers, advanceDays) {
  return `分析以下电商客户的购买历史，预测他们的复购时机。

客户数据（共${customers.length}个客户）：
${JSON.stringify(customers.slice(0, 50), null, 2)}

请计算：
1. 每个客户的购买周期（天）
2. 预测下次购买日期
3. 置信度评估
4. 优先级分数
5. 异常值处理

输出JSON格式：
{
  "high_priority": [{"user_id":"ID","name":"姓名","category":"品类","cycle_days":45,"predicted_date":"2026-05-10","confidence":"high","priority_score":8.5,"discount_amount":15}],
  "medium_priority": [...],
  "excluded": [{"user_id":"ID","reason":"排除原因"}],
  "summary": {"total":${customers.length},"high":20,"medium":50,"excluded":30}
}

提前${advanceDays}天触达，优惠金额=品类均价×10%（最高50元）`;
}

// 显示分析结果
function displayAnalysisResults(analysis) {
  const resultsSection = document.getElementById('analysisResults');
  resultsSection.style.display = 'block';

  document.getElementById('resultHighCount').textContent = analysis.high_priority?.length || 0;
  document.getElementById('resultMediumCount').textContent = analysis.medium_priority?.length || 0;
  document.getElementById('resultExcludedCount').textContent = analysis.excluded?.length || 0;

  const resultList = document.getElementById('resultList');
  resultList.innerHTML = '';

  const allResults = [
    ...(analysis.high_priority || []).map(u => ({ ...u, priority: 'high' })),
    ...(analysis.medium_priority || []).map(u => ({ ...u, priority: 'medium' }))
  ];

  allResults.forEach(user => {
    const item = document.createElement('div');
    item.className = `result-item ${user.priority}`;
    item.innerHTML = `
      <div class="result-info">
        <div class="result-name">${user.name || user.user_id}</div>
        <div class="result-meta">${user.category || '综合'} | 周期 ${user.cycle_days} 天 | 预测 ${user.predicted_date}</div>
      </div>
      <div class="result-discount">¥${user.discount_amount || 10}</div>
      <button class="btn btn-small btn-success send-one-btn" data-user-id="${user.user_id}">发送</button>
    `;
    resultList.appendChild(item);
  });

  // 绑定单个发送按钮
  resultList.querySelectorAll('.send-one-btn').forEach(btn => {
    btn.addEventListener('click', () => sendToUser(btn.dataset.userId, analysis));
  });

  // 全选发送
  document.getElementById('sendAllBtn').onclick = () => sendToUsers(allResults, analysis);
  document.getElementById('exportResultBtn').onclick = () => exportResults(analysis);
}

// 发送触达
async function sendToUsers(users, analysis) {
  const settings = await chrome.storage.local.get(['channel']);

  for (const user of users) {
    const userData = (analysis.high_priority || []).concat(analysis.medium_priority || []).find(u => u.user_id === user.user_id);
    if (userData) {
      await sendToUser(user.user_id, analysis);
    }
  }

  showToast(`已发送 ${users.length} 条触达`, 'success');
}

async function sendToUser(userId, analysis) {
  const userData = (analysis.high_priority || []).concat(analysis.medium_priority || []).find(u => u.user_id === userId);
  if (!userData) return;

  // 模拟发送
  await new Promise(r => setTimeout(r, 300));

  // 保存发送记录
  const history = await chrome.storage.local.get(['sendHistory']) || { sendHistory: [] };
  history.sendHistory.unshift({
    id: Date.now(),
    timestamp: new Date().toISOString(),
    user: userData,
    status: 'sent'
  });
  await chrome.storage.local.set(history);

  showToast(`已发送至 ${userData.name || userId}`, 'success');
}

// 导出结果
function exportResults(analysis) {
  const allUsers = [
    ...(analysis.high_priority || []),
    ...(analysis.medium_priority || [])
  ];

  const csv = [
    ['客户ID', '姓名', '品类', '购买周期', '预测日期', '置信度', '优先级分数', '优惠金额'].join(','),
    ...allUsers.map(u => [
      u.user_id, u.name || '', u.category || '', u.cycle_days || '',
      u.predicted_date || '', u.confidence || '', u.priority_score || '', u.discount_amount || 10
    ].join(','))
  ].join('\n');

  downloadFile(csv, 'repurchase-prediction.csv', 'text/csv');
}

// 文件上传处理
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  document.getElementById('fileName').textContent = file.name;
  document.getElementById('uploadPreview').style.display = 'block';
  document.getElementById('uploadArea').style.display = 'none';

  // 读取 CSV
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const customers = parseCSV(text);
    document.getElementById('fileInfo').textContent = `共 ${customers.length} 条客户数据`;
    window.uploadedCustomers = customers;
  };
  reader.readAsText(file);
}

// 解析 CSV
function parseCSV(text) {
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const customers = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const customer = {};
    headers.forEach((h, idx) => {
      customer[h] = values[idx]?.trim() || '';
    });

    // 转换格式
    customers.push({
      user_id: customer.user_id || customer.id || customer['客户id'] || `c_${Date.now()}_${i}`,
      name: customer.name || customer['姓名'] || customer.nickname || `客户${i}`,
      email: customer.email || customer['邮箱'] || '',
      phone: customer.phone || customer['电话'] || customer.mobile || '',
      purchases: {
        [customer.category || customer['品类'] || '综合']: customer.order_dates ?
          customer.order_dates.split(';').map(d => ({ order_date: d.trim(), amount: parseFloat(customer.amount) || 100 })) : []
      }
    });
  }

  return customers;
}

// 导入客户
async function importCustomers() {
  if (window.uploadedCustomers && window.uploadedCustomers.length > 0) {
    await chrome.storage.local.set({ customers: window.uploadedCustomers });
    showToast(`成功导入 ${window.uploadedCustomers.length} 个客户`, 'success');
    document.getElementById('importModal').style.display = 'none';

    // 刷新客户列表
    displayCustomers(window.uploadedCustomers);
  }
}

// 显示客户列表
function displayCustomers(customers) {
  const tbody = document.getElementById('customerTableBody');

  if (!customers || customers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">暂无客户数据</td></tr>';
    return;
  }

  tbody.innerHTML = customers.slice(0, 50).map(c => `
    <tr>
      <td>${c.name || c.user_id}</td>
      <td>${c.platform || '-'}</td>
      <td>${c.purchases ? Object.values(c.purchases).flat().length : 0}</td>
      <td>${c.last_order_date || '-'}</td>
      <td>${c.cycle_days || '-'}</td>
      <td><span class="status-badge">活跃</span></td>
      <td><button class="btn btn-small">详情</button></td>
    </tr>
  `).join('');
}

// 加载历史记录
async function loadHistory() {
  const history = await chrome.storage.local.get(['sendHistory']);
  const records = history.sendHistory || [];

  const tbody = document.getElementById('historyTableBody');

  if (records.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">暂无发送记录</td></tr>';
    return;
  }

  tbody.innerHTML = records.slice(0, 50).map(r => `
    <tr>
      <td>${new Date(r.timestamp).toLocaleString()}</td>
      <td>${r.user?.name || r.user_id || '-'}</td>
      <td>${r.user?.category || '-'}</td>
      <td>微信</td>
      <td><span class="status-badge success">已发送</span></td>
    </tr>
  `).join('');
}

// 工具函数
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}