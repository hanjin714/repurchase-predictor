# 长期记忆库
## 键格式
- business:{business_id}:memory      → 业务线级别的整体记忆
- user:{user_id}:category:{category} → 用户×品类的个人记忆

## 业务线级别记忆结构
{
  "business_id": "...",
  "last_updated": "...",
  "tuned_params": {
    "optimal_advance_days": 3,
    "optimal_discount_rate": 0.08,
    "roi_history": [3.2, 2.8, 3.5],
    "avg_prediction_accuracy_7d": 0.72,
    "top_categories": ["护肤", "日清家清"]
  },
  "churn_risk_users_count": 12,
  "budget_recommendation": 800
}

## 用户×品类级别记忆结构
{
  "user_id": "...",
  "category": "...",
  "last_updated": "...",
  "personalized_insights": {
    "preferred_send_hour": 20,
    "discount_sensitivity": "high",
    "channel_preference": "wechat",
    "cross_category_interests": ["彩妆"],
    "churn_risk_score": 0.3
  },
  "prediction_accuracy_history": [
    {"week": "2026-W11", "deviation": -1, "converted": true},
    {"week": "2026-W12", "deviation": 2, "converted": false}
  ],
  "tuning_weight": 1.2
}

## 操作接口
### 写记忆
python memory_store.py set business:B12345 tuned_params.roi_history.[3.5] +0.5

### 读记忆
python memory_store.py get user:U12345 category:护肤