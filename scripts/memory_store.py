#!/usr/bin/env python3
"""
长期记忆存储脚本
支持：
- 商家级别记忆（整体策略参数、调优历史）
- 用户×品类级别记忆（个人购买偏好、预测准确率跟踪）
- 调参引擎的反馈写入

文件存储在 memory/ 目录下，JSON 格式。
"""

import json
import os
import time
from pathlib import Path
from datetime import datetime
from typing import Optional, Any

MEMORY_DIR = Path(__file__).parent.parent / "memory"
MEMORY_DIR.mkdir(exist_ok=True)

# 默认 TTL：商家记忆180天，用户记忆90天（太久没买的用户不值得记）
MERCHANT_TTL_DAYS = 180
USER_TTL_DAYS = 90


def _memory_path(key: str) -> Path:
    """键 → 文件路径"""
    return MEMORY_DIR / f"{key.replace(':', '_')}.json"


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%dT%H:%M:%S")


def _is_expired(record: dict, ttl_days: int) -> bool:
    """检查记忆是否过期"""
    last = record.get("last_updated", "")
    if not last:
        return True
    try:
        last_time = datetime.strptime(last, "%Y-%m-%dT%H:%M:%S")
        age = (datetime.now() - last_time).days
        return age > ttl_days
    except:
        return True


# ─── 商家记忆 ────────────────────────────────────────

def get_merchant_memory(business_id: str) -> dict:
    """读取业务线记忆，返回空 dict 如果不存在或已过期"""
    path = _memory_path(f"business:{business_id}")
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text())
        if _is_expired(data, MERCHANT_TTL_DAYS):
            return {}
        return data.get("tuned_params", {})
    except:
        return {}


def write_merchant_result(
    business_id: str,
    roi: float,
    prediction_accuracy: float,
    optimal_advance_days: int,
    discount_rate: float,
    category_performance: dict
) -> dict:
    """将本周运行结果写入业务线记忆（供调参引擎使用）"""
    path = _memory_path(f"business:{business_id}")
    existing = {}
    if path.exists():
        try:
            existing = json.loads(path.read_text())
        except:
            existing = {}

    memory = existing.get("tuned_params", {})
    roi_history = memory.get("roi_history", [])
    accuracy_history = memory.get("prediction_accuracy_history", [])

    roi_history.append(roi)
    accuracy_history.append(prediction_accuracy)

    # 只保留最近8周数据
    roi_history = roi_history[-8:]
    accuracy_history = accuracy_history[-8:]

    # 动态计算最优提前天数（滑动平均）
    adv_history = memory.get("optimal_advance_days_history", [])
    adv_history.append(optimal_advance_days)
    adv_history = adv_history[-4:]  # 保留最近4周

    # 推荐预算 = 上周GMV × 目标复购率 × 毛利率 × 补贴比例
    avg_roi = sum(roi_history) / len(roi_history) if roi_history else 0
    recommended_budget = memory.get("last_gmv", 0) * 0.15 * 0.35 * 0.4  # 示例估算

    tuned_params = {
        "optimal_advance_days": round(sum(adv_history) / len(adv_history)) if adv_history else 3,
        "optimal_discount_rate": discount_rate,
        "roi_history": roi_history,
        "avg_roi_4w": round(sum(roi_history[-4:]) / 4, 2) if len(roi_history) >= 4 else None,
        "prediction_accuracy_history": accuracy_history,
        "avg_prediction_accuracy_7d": round(sum(accuracy_history[-7:]) / len(accuracy_history), 3) if accuracy_history else None,
        "category_performance": category_performance,
        "last_updated": _now(),
        "recommended_budget": round(recommended_budget, 2)
    }

    record = {
        "business_id": business_id,
        "last_updated": _now(),
        "tuned_params": tuned_params
    }
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2))
    return tuned_params


# ─── 用户×品类记忆 ────────────────────────────────────

def get_user_memory(user_id: str, category: str) -> dict:
    """读取用户×品类记忆"""
    path = _memory_path(f"user:{user_id}:category:{category}")
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text())
        if _is_expired(data, USER_TTL_DAYS):
            return {}
        return data.get("personalized_insights", {})
    except:
        return {}


def write_user_prediction_outcome(
    user_id: str,
    category: str,
    predicted_date: str,
    actual_date: Optional[str],
    converted: bool,
    coupon_used: bool,
    channel: str = "wechat"
) -> dict:
    """记录单次预测结果，用于个性化调优"""
    path = _memory_path(f"user:{user_id}:category:{category}")
    existing = {}
    if path.exists():
        try:
            existing = json.loads(path.read_text())
        except:
            existing = {}

    insights = existing.get("personalized_insights", {})
    history = insights.get("prediction_accuracy_history", [])

    # 计算偏差（负数=提前购买，正数=延迟购买）
    deviation = None
    if actual_date:
        try:
            pred = datetime.strptime(predicted_date, "%Y-%m-%d")
            actual = datetime.strptime(actual_date, "%Y-%m-%d")
            deviation = (actual - pred).days
        except:
            pass

    history.append({
        "date": _now(),
        "deviation": deviation,
        "converted": converted,
        "coupon_used": coupon_used
    })
    history = history[-12:]  # 保留最近12条

    # 分析最优发放时段
    send_hour = insights.get("preferred_send_hour", 20)
    if coupon_used:
        # 如果用了券，倾向于记住这个时段
        insights["preferred_send_hour"] = send_hour  # 保持不变，已有的数据
    else:
        # 如果券被浪费了，降低该时段权重（这里简化处理）
        pass

    # 计算优惠敏感度
    recent = history[-4:]
    used = sum(1 for r in recent if r.get("coupon_used"))
    insights["discount_sensitivity"] = (
        "high" if used >= 3 else "medium" if used >= 1 else "low"
    )

    # 流失风险评分（超过1.5个周期没买 → 高风险）
    days_since_last = insights.get("days_since_last_purchase", 0)
    avg_cycle = insights.get("avg_cycle_days", 30)
    risk = min(days_since_last / (avg_cycle * 1.5), 1.0) if avg_cycle else 0
    insights["churn_risk_score"] = round(risk, 2)

    # 调优权重：预测准的用户权重高，让窗口更窄
    accurate = sum(1 for r in history[-6:] if r.get("deviation") is not None and abs(r["deviation"]) <= 3)
    total = len([r for r in history[-6:] if r.get("deviation") is not None])
    tuning_weight = (accurate / total * 0.5 + 0.8) if total > 0 else 1.0  # 范围[0.8, 1.3]
    insights["tuning_weight"] = round(tuning_weight, 2)

    record = {
        "user_id": user_id,
        "category": category,
        "last_updated": _now(),
        "personalized_insights": insights
    }
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2))
    return insights


def get_cross_category_interests(user_id: str, purchased_category: str) -> list:
    """基于历史购买记录，分析该用户跨品类兴趣（协同过滤的简化版）"""
    # 扫描同用户的其他品类购买记录
    user_dir = MEMORY_DIR
    interests = []
    for f in user_dir.glob(f"user:{user_id}_category:*.json"):
        try:
            data = json.loads(f.read_text())
            cat = data.get("category")
            if cat and cat != purchased_category:
                # 如果最近一次预测转换率高，说明该跨品类有复购潜力
                insights = data.get("personalized_insights", {})
                risk = insights.get("churn_risk_score", 0.5)
                if risk < 0.4:  # 低流失风险，有潜力
                    interests.append(cat)
        except:
            continue
    return interests


# ─── 调参引擎核心 ────────────────────────────────────

def tune_next_cycle_params(business_id: str) -> dict:
    """
    根据记忆中的历史数据，自动调整下周参数
    这是 Agent 的反思（Reflection）能力的体现：
    不是靠人工调参，而是系统自己从数据中学习最优策略。

    返回下周推荐参数 dict（供 self_tuning_agent 使用）
    """
    memory = get_merchant_memory(business_id)
    tuned = memory.get("tuned_params", {})
    roi_history = tuned.get("roi_history", [])
    acc_history = tuned.get("prediction_accuracy_history", [])

    if not roi_history:
        return {
            "advance_days": 3,
            "discount_rate": 0.10,
            "confidence_threshold": "medium",
            "reason": "无历史数据，使用默认参数"
        }

    avg_roi = sum(roi_history[-4:]) / min(4, len(roi_history))
    recent_acc = acc_history[-1] if acc_history else 0.60

    # ROI 导向决策
    if avg_roi < 2.0:
        discount_adjustment = -0.015  # 压缩优惠
    elif avg_roi > 4.0:
        discount_adjustment = 0.01     # 可适当让利
    else:
        discount_adjustment = 0       # 维持

    current_rate = tuned.get("optimal_discount_rate", 0.10)
    new_rate = round(max(0.05, min(0.15, current_rate + discount_adjustment)), 3)

    # 准确率导向决策
    if recent_acc >= 0.70:
        new_advance = max(1, int(tuned.get("optimal_advance_days", 3)) - 1)
    elif recent_acc < 0.55:
        new_advance = min(7, int(tuned.get("optimal_advance_days", 3)) + 1)
    else:
        new_advance = tuned.get("optimal_advance_days", 3)

    return {
        "advance_days": new_advance,
        "discount_rate": new_rate,
        "confidence_threshold": "high" if recent_acc >= 0.70 else "medium",
        "reason": f"ROI={avg_roi:.2f},准确率={recent_acc:.0%} → 提前{new_advance}天，力度{new_rate*100:.1f}%"
    }
