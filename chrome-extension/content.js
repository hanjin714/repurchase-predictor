// Content Script - 从页面读取客户数据
// 支持有赞、Shopify、WooCommerce 等平台

(function() {
  // 平台检测和数据读取
  const platforms = {
    'youzan': {
      match: () => window.location.hostname.includes('youzan.com'),
      getCustomers: getYouzanCustomers
    },
    'shopify': {
      match: () => window.location.hostname.includes('shopify.com'),
      getCustomers: getShopifyCustomers
    },
    'woocommerce': {
      match: () => typeof wc_admin_admin_page !== 'undefined' || document.body.classList.contains('woocommerce-page'),
      getCustomers: getWooCommerceCustomers
    },
    'shoptop': {
      match: () => window.location.hostname.includes('shoptop.com'),
      getCustomers: getShoptopCustomers
    },
    'generic': {
      match: () => true,
      getCustomers: getGenericCustomers
    }
  };

  // 监听来自 popup 的消息
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getCustomers') {
      const platform = detectPlatform();
      const customers = platform.getCustomers();
      sendResponse({ customers, platform: platform.name });
    }
    return true;
  });

  // 检测当前平台
  function detectPlatform() {
    for (const [name, platform] of Object.entries(platforms)) {
      if (name !== 'generic' && platform.match()) {
        return { name, ...platform };
      }
    }
    return { name: 'generic', ...platforms.generic };
  }

  // 有赞客户数据读取
  function getYouzanCustomers() {
    const customers = [];

    // 尝试读取客户列表页面
    const rows = document.querySelectorAll('.customer-list tr, .list-item, .customer-item');
    rows.forEach(row => {
      const id = row.dataset.customerId || row.dataset.id ||
                 row.querySelector('[data-customer-id]')?.dataset.customerId;
      const nameEl = row.querySelector('.customer-name, .name, .nickname, [class*="name"]');
      const phoneEl = row.querySelector('.phone, .mobile, [class*="phone"]');
      const lastOrderEl = row.querySelector('.last-order, [class*="order"]:last-child, [class*="time"]');

      if (id || nameEl) {
        customers.push({
          user_id: id || `yzz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: nameEl?.textContent?.trim() || '有赞客户',
          phone: phoneEl?.textContent?.trim() || '',
          platform: 'youzan',
          purchases: extractPurchaseHistory(row)
        });
      }
    });

    // 如果页面没有数据，尝试从 URL 参数或其他元素推断
    if (customers.length === 0) {
      const pageData = extractPageData();
      if (pageData.customers) return pageData.customers;
    }

    return customers;
  }

  // Shopify 客户数据读取
  function getShopifyCustomers() {
    const customers = [];

    // Shopify 客户列表通常在 table 或 div 列表中
    const rows = document.querySelectorAll('table tbody tr, .ui-card, [data-tostring*="customer"]');

    rows.forEach(row => {
      const link = row.querySelector('a[href*="customer"]');
      const nameEl = row.querySelector('.customer-name, .cell-name, [class*="customer"]');
      const emailEl = row.querySelector('.cell-email, [class*="email"]');
      const ordersEl = row.querySelector('.cell-orders, [class*="order"]');

      if (link || nameEl) {
        customers.push({
          user_id: link?.href?.match(/customers\/(\d+)/)?.[1] || `shopify_${Date.now()}`,
          name: nameEl?.textContent?.trim() || 'Shopify 客户',
          email: emailEl?.textContent?.trim() || '',
          orders_count: parseInt(ordersEl?.textContent?.trim() || '0'),
          platform: 'shopify',
          purchases: extractPurchaseHistory(row)
        });
      }
    });

    return customers;
  }

  // WooCommerce 客户数据读取
  function getWooCommerceCustomers() {
    const customers = [];

    // WooCommerce 后台客户列表
    const rows = document.querySelectorAll('.customers-list .customer, tr.type-customer');

    rows.forEach(row => {
      const nameEl = row.querySelector('.name, .customer-name');
      const emailEl = row.querySelector('.email a, .email');
      const totalEl = row.querySelector('.total-volume, [class*="total"]');
      const ordersEl = row.querySelector('.orders-count, [class*="order"]');

      if (nameEl || emailEl) {
        customers.push({
          user_id: row.dataset.userId || `woo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: nameEl?.textContent?.trim() || emailEl?.textContent?.trim() || 'WooCommerce 客户',
          email: emailEl?.textContent?.trim() || '',
          total_spent: totalEl?.textContent?.trim() || '¥0',
          orders_count: parseInt(ordersEl?.textContent?.trim() || '0'),
          platform: 'woocommerce',
          purchases: extractPurchaseHistory(row)
        });
      }
    });

    return customers;
  }

  // Shoptop 客户数据读取
  function getShoptopCustomers() {
    // 类似有赞的结构
    return getYouzanCustomers();
  }

  // 通用客户数据读取（兜底方案）
  function getGenericCustomers() {
    const customers = [];
    const userIdSet = new Set();

    // 查找可能包含用户信息的元素
    const selectors = [
      '[data-user-id]',
      '[data-customer-id]',
      '[data-id*="user"]',
      '[data-id*="customer"]',
      '.customer-item',
      '.user-item',
      '.member-item',
      '[class*="customer"]',
      '[class*="user"]',
      '[class*="member"]'
    ];

    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        const id = el.dataset.userId || el.dataset.customerId ||
                   el.dataset.id || `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        if (!userIdSet.has(id)) {
          userIdSet.add(id);

          const nameEl = el.querySelector('[class*="name"], [class*="nick"], [class*="title"]');
          const emailEl = el.querySelector('[class*="email"], [class*="mail"]');
          const phoneEl = el.querySelector('[class*="phone"], [class*="tel"], [class*="mobile"]');

          customers.push({
            user_id: id,
            name: nameEl?.textContent?.trim() || `用户_${id.slice(0, 8)}`,
            email: emailEl?.textContent?.trim() || '',
            phone: phoneEl?.textContent?.trim() || '',
            platform: 'generic',
            purchases: extractPurchaseHistory(el)
          });
        }
      });
    });

    // 如果还是找不到，尝试从订单列表提取
    if (customers.length === 0) {
      const orderSelectors = [
        '[class*="order"]',
        '.order-item',
        '.order-row',
        'tr[id*="order"]'
      ];

      orderSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
          const id = el.id || `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          if (!userIdSet.has(id)) {
            userIdSet.add(id);
            customers.push({
              user_id: id,
              name: el.querySelector('[class*="name"], [class*="customer"]')?.textContent?.trim() || `订单_${id.slice(0, 8)}`,
              platform: 'generic',
              purchases: extractPurchaseHistory(el)
            });
          }
        });
      });
    }

    return customers;
  }

  // 从元素中提取购买历史
  function extractPurchaseHistory(element) {
    const purchases = {};
    const text = element.textContent;

    // 尝试提取日期和金额
    const dateRegex = /(\d{4}[-/]\d{1,2}[-/]\d{1,2})|(\d+\s*(天|月|年)\s*(前|后)?)/g;
    const amountRegex = /¥?\s*(\d+(?:\.\d{1,2})?)/g;

    const dates = text.match(dateRegex) || [];
    const amounts = text.match(amountRegex) || [];

    // 假设每个日期代表一次购买
    dates.slice(0, 10).forEach((date, idx) => {
      const cleanDate = date.replace(/\//g, '-');
      const amount = amounts[idx] ? parseFloat(amounts[idx].replace(/[^0-9.]/g, '')) : 0;

      // 归类到"综合"品类
      if (!purchases['综合']) purchases['综合'] = [];
      purchases['综合'].push({
        order_date: cleanDate,
        amount: amount || 100
      });
    });

    return purchases;
  }

  // 从页面提取数据（通用方法）
  function extractPageData() {
    // 尝试从页面 script 标签中提取数据
    const scripts = document.querySelectorAll('script');
    for (const script of scripts) {
      try {
        const text = script.textContent;
        // 查找可能是客户数据的 JSON
        if (text.includes('customers') || text.includes('user')) {
          const jsonMatch = text.match(/\{[^{}]*"customers"[^{}]*\}/);
          if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
          }
        }
      } catch (e) {
        // 忽略解析错误
      }
    }
    return { customers: [] };
  }

  console.log('[AI 复购预测] Content Script 已加载，支持平台:', Object.keys(platforms).join(', '));
})();