#!/usr/bin/env python3
"""
自我调参引擎 — Agent 核心模块

职责：
1. 读取上周预测效果数据
2. 与记忆库中的历史数据对照
3. 自主决定下周参数该怎么调、哪些用户要改变策略

替代了原来"固定规则 + 人工调参"的模式，
变成"数据驱动的自动调优"。
"""

import json
from datetime import datetime
from typing import Optional, Any
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).parent))
from memory_store import (
    get_merchant_memory,
    write_merchant_result,
    get_user_memory,
)

# ─── 调参阈值 ────────────────────────────────────────
ROI_LOW = 2.0
ROI_TARGET = 3.0
ACCURACY_LOW = 0.55


def reason_about_accuracy(
    accuracy_history: list,
    current_advance_days: int
) -> dict:
    if not accuracy_history or len(accuracy_history) < 2:
        return {"action": "keep", "new_advance_days": current_advance_days,
                "reason": "数据不足，维持当前设置"}
    recent = accuracy_history[-4:]
    avg = sum(recent) / len(recent)
    if avg >= 0.70:
        return {"action": "narrow_window",
                "new_advance_days": max(1, current_advance_days - 1),
                "reason": f"近期准确率较高({avg:.0%})，收窄窗口提升精准度"}
    elif avg < ACCURACY_LOW:
        return {"action": "widen_window",
                "new_advance_days": min(7, current_advance_days + 1),
                "reason": f"准确率偏低({avg:.0%})，扩大窗口增加命中率"}
    return {"action": "keep", "new_advance_days": current_advance_days,
            "reason": f"准确率稳定({avg:.0%})，无需调整"}


def reason_about_discount(
    roi: float,
    usage_rate: float,
    current_discount_rate: float
) -> dict:
    if roi < ROI_LOW and usage_rate > 0.4:
        new_rate = round(max(0.05, current_discount_rate - 0.01), 3)
        return {"action": "reduce_discount", "new_rate": new_rate,
                "reason": f"ROI低({roi:.1f}x)但使用率高({usage_rate:.0%})，优惠过度需压缩"}
    elif roi >= ROI_TARGET and usage_rate < 0.25:
        new_rate = round(min(0.12, current_discount_rate + 0.01), 3)
        return {"action": "increase_discount", "new_rate": new_rate,
                "reason": f"ROI良好({roi:.1f}x)但转化低，可适度加大优惠"}
    elif roi < ROI_LOW and usage_rate < 0.2:
        return {"action": "retarget_users", "new_rate": current_discount_rate,
                "reason": "ROI低且转化低，疑为用户选择有问题，建议提高发券门槛"}
    return {"action": "keep", "new_rate": current_discount_rate,
            "reason": f"ROI({roi:.1f}x)与转化({usage_rate:.0%})匹配良好"}


def reason_about_categories(
    category_performance: dict
) -> dict:
    if not category_performance:
        return {"action": "no_change", "reason": "无品类数据"}
    sorted_cats = sorted(
        category_performance.items(),
        key=lambda x: x[1].get("conversion_rate", 0), reverse=True)
    promote = [cat for cat, d in sorted_cats
               if d.get("conversion_rate", 0) > 0.20 and d.get("roi", 0) > 2.5]
    demote = [cat for cat, d in sorted_cats
              if d.get("conversion_rate", 0) < 0.08 or d.get("roi", 0) < 1.5]
    return {"action": "retarget", "promote_categories": promote,
            "demote_categories": demote,
            "reason": f"升級品类: {promote}，降级品类: {demote}"}


def select_users_for_next_cycle(
    all_users: list
) -> tuple[list, list, list]:
    """智能筛选下一周期目标用户"""
    high, medium, exclude = [], [], []
    for user in all_users:
        uid = user.get("user_id")
        cat = user.get("category")
        insights = get_user_memory(uid, cat)
        churn_risk = insights.get("churn_risk_score", 0.5)
        tuning_weight = insights.get("tuning_weight", 1.0)
        discount_sens = insights.get("discount_sensitivity", "medium")
        if churn_risk > 0.75:
            exclude.append({**user, "exclude_reason": "流失风险过高"})
            continue
        weighted_score = user.get("priority_score", 0) * tuning_weight
        if weighted_score >= 8.0:
            high.append({**user, "weighted_score": weighted_score})
        elif weighted_score >= 5.0 or discount_sens == "high":
            medium.append({**user, "weighted_score": weighted_score})
        else:
            exclude.append({**user, "exclude_reason": "优先级不足"})
    return high, medium, exclude


def run_tuning_cycle(
    business_id: str,
    last_week_metrics: dict,
    current_params: dict
) -> dict:
    """
    主调参函数
    输入上周数据 → 输出下周推荐参数 + 推理链（可解释）
    """
    memory = get_merchant_memory(business_id)
    roi_history = (memory.get("roi_history") or [])
    accuracy_history = (memory.get("prediction_accuracy_history") or [])
    category_perf = last_week_metrics.get("category_breakdown", {})

    roi = last_week_metrics.get("roi", 0)
    usage_rate = last_week_metrics.get("touch_response_rate", last_week_metrics.get("coupon_usage_rate", 0))
    acc = last_week_metrics.get("prediction_accuracy", 0)
    conv_rate = last_week_metrics.get("repurchase_rate", 0)

    # 三路推理
    r_accuracy = reason_about_accuracy(
        accuracy_history + [acc], current_params.get("advance_days", 3))
    r_discount = reason_about_discount(
        roi, usage_rate, current_params.get("discount_rate", 0.10))
    r_category = reason_about_categories(category_perf)

    # 决定最终参数
    recommended = {
        "advance_days": r_accuracy["new_advance_days"],
        "discount_rate": r_discount["new_rate"],
        "min_purchase_count": 2,
        "prediction_window_days": 5,
    }

    # 生成行动建议
    actions = []
    if r_accuracy["action"] != "keep":
        actions.append({"type": "param", "content": f"预测窗口调整：{r_accuracy['reason']}"})
    if r_discount["action"] != "keep":
        actions.append({"type": "param", "content": f"优惠力度调整：{r_discount['reason']}"})
    if r_category["action"] == "retarget":
        if r_category["promote_categories"]:
            actions.append({"type": "category",
                           "content": f"优先发券品类：{r_category['promote_categories']}"})
        if r_category["demote_categories"]:
            actions.append({"type": "category",
                           "content": f"降低发券优先级：{r_category['demote_categories']}"})
    if roi < ROI_LOW:
        actions.append({"type": "alert",
                        "content": f"⚠️ ROI持续低于{ROI_LOW}，请检查补贴策略是否合理"})
    if conv_rate < 0.10:
        actions.append({"type": "alert",
                        "content": f"⚠️ 复购转化率过低({conv_rate:.0%})，建议提高发券用户门槛"})

    # 将本周结果写入记忆
    write_merchant_result(
        business_id=business_id,
        roi=roi,
        prediction_accuracy=acc,
        optimal_advance_days=r_accuracy["new_advance_days"],
        discount_rate=r_discount["new_rate"],
        category_performance=category_perf
    )

    return {
        "recommended_params": recommended,
        "reasoning_chain": [
            {"step": "预测窗口", "conclusion": r_accuracy["reason"], "new_value": r_accuracy["new_advance_days"]},
            {"step": "优惠力度", "conclusion": r_discount["reason"], "new_value": r_discount["new_rate"]},
            {"step": "品类策略", "conclusion": r_category["reason"]},
        ],
        "next_actions": actions,
        "output_summary": (
            f"Agent调参完成：提前{r_accuracy['new_advance_days']}天触达，"
            f"优惠力度{r_discount['new_rate']*100:.1f}%，"
            f"推理链共{len(actions)}条行动建议"
        )
    }


# ─── 便捷调用入口 ──────────────────────────────────────

def auto_tune(business_id: str, last_week_metrics: dict, current_params: dict = None) -> dict:
    """
    外部调用入口（供 cron job 或主流程调用）
    """
    if current_params is None:
        current_params = {"advance_days": 3, "discount_rate": 0.10, "budget": 500}
    result = run_tuning_cycle(business_id, last_week_metrics, current_params)
    print(f"[Agent] {result['output_summary']}")
    return result


if __name__ == "__main__":
    # 测试
    test_metrics = {
        "roi": 1.8,
        "touch_response_rate": 0.45,
        "repurchase_rate": 0.12,
        "prediction_accuracy": 0.52,
        "category_breakdown": {
            "护肤": {"conversion_rate": 0.22, "roi": 3.1},
            "日清家清": {"conversion_rate": 0.07, "roi": 1.2},
        }
    }
    result = auto_tune("B12345", test_metrics)
    print(json.dumps(result, ensure_ascii=False, indent=2))
