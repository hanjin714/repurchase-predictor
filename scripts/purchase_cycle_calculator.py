#!/usr/bin/env python3
"""
购买周期计算脚本
输入：用户ID + 商品品类 + 历史订单数据
输出：该用户该品类的个人购买周期（天数）+ 置信度评级
"""

import json
import sys
from datetime import datetime
from typing import Optional

def calculate_purchase_cycle(purchase_history: list) -> dict:
    """
    根据购买历史计算用户购买周期
    
    Args:
        purchase_history: 按时间正序排列的订单列表
                         [{"order_date": "2025-01-01", "amount": 128}, ...]
    
    Returns:
        {
            "cycle_days": float,        # 购买周期（天）
            "confidence": str,          # 高/中/低
            "std_deviation": float,     # 标准差
            "purchase_count": int,      # 购买次数
            "is_abnormal": bool         # 是否异常
        }
    """
    if not purchase_history or len(purchase_history) < 2:
        return {
            "cycle_days": 0,
            "confidence": "unknown",
            "std_deviation": 0,
            "purchase_count": len(purchase_history) if purchase_history else 0,
            "is_abnormal": True,
            "reason": "购买次数不足2次"
        }
    
    # 计算相邻购买间隔
    intervals = []
    for i in range(1, len(purchase_history)):
        prev_date = datetime.strptime(purchase_history[i-1]["order_date"], "%Y-%m-%d")
        curr_date = datetime.strptime(purchase_history[i]["order_date"], "%Y-%m-%d")
        interval = (curr_date - prev_date).days
        intervals.append(interval)
    
    # 计算均值和标准差
    import statistics
    mean_interval = statistics.mean(intervals)
    std_dev = statistics.stdev(intervals) if len(intervals) > 1 else 0
    
    # 剔除异常值（超过2倍标准差）
    if std_dev > 0:
        filtered_intervals = [x for x in intervals if abs(x - mean_interval) <= 2 * std_dev]
    else:
        filtered_intervals = intervals
    
    if not filtered_intervals:
        return {
            "cycle_days": mean_interval,
            "confidence": "low",
            "std_deviation": std_dev,
            "purchase_count": len(purchase_history),
            "is_abnormal": True,
            "reason": "数据不稳定，标准差过高"
        }
    
    # 加权平均（近期权重更高）
    weights = [1 + 0.1 * i for i in range(len(filtered_intervals))]
    weighted_mean = sum(w * v for w, v in zip(weights, filtered_intervals)) / sum(weights)
    
    # 计算变异系数评估稳定性
    cv = std_dev / mean_interval if mean_interval > 0 else 1
    
    # 置信度评级
    purchase_count = len(purchase_history)
    if purchase_count >= 5 and cv < 0.3:
        confidence = "high"
    elif purchase_count >= 3 and cv < 0.5:
        confidence = "medium"
    else:
        confidence = "low"
    
    return {
        "cycle_days": round(weighted_mean, 1),
        "confidence": confidence,
        "std_deviation": round(std_dev, 1),
        "purchase_count": purchase_count,
        "is_abnormal": cv > 0.5,
        "coefficient_of_variation": round(cv, 3)
    }


def predict_next_purchase(last_purchase_date: str, cycle_days: float) -> dict:
    """
    预测下一次购买日期
    
    Args:
        last_purchase_date: 最后一次购买日期 "YYYY-MM-DD"
        cycle_days: 购买周期（天）
    
    Returns:
        {
            "predicted_date": "YYYY-MM-DD",
            "window_start": "YYYY-MM-DD",  # 预测窗口开始
            "window_end": "YYYY-MM-DD"     # 预测窗口结束
        }
    """
    from datetime import timedelta
    
    last_date = datetime.strptime(last_purchase_date, "%Y-%m-%d")
    predicted_date = last_date + timedelta(days=cycle_days)
    
    # 预测窗口：提前3天到当天
    window_start = predicted_date - timedelta(days=3)
    window_end = predicted_date + timedelta(days=2)  # 宽松2天容错
    
    return {
        "predicted_date": predicted_date.strftime("%Y-%m-%d"),
        "window_start": window_start.strftime("%Y-%m-%d"),
        "window_end": window_end.strftime("%Y-%m-%d"),
        "advance_days_needed": max(0, (predicted_date - datetime.now()).days - 3)
    }


def process_merchant_users(business_id: str, users_data: list, categories: list) -> list:
    """
    处理业务线下所有用户的购买周期计算

    Args:
        business_id: 业务线ID
        users_data: 用户购买历史列表
        categories: 要计算的品类列表

    Returns:
        计算结果列表
    """
    results = []

    for user in users_data:
        user_id = user.get("user_id")

        for category in categories:
            category_history = user.get("purchases", {}).get(category, [])

            cycle_result = calculate_purchase_cycle(category_history)

            if cycle_result["confidence"] == "unknown":
                continue  # 跳过周期未知的用户

            last_purchase = category_history[-1] if category_history else None
            if last_purchase:
                prediction = predict_next_purchase(
                    last_purchase["order_date"],
                    cycle_result["cycle_days"]
                )
            else:
                prediction = None

            results.append({
                "business_id": business_id,
                "user_id": user_id,
                "category": category,
                "cycle_info": cycle_result,
                "prediction": prediction,
                "priority_score": _calculate_priority(cycle_result, user)
            })

    # 按优先级排序
    results.sort(key=lambda x: x["priority_score"], reverse=True)
    return results


def _calculate_priority(cycle_info: dict, user_data: dict) -> float:
    """计算用户触达优先级"""
    # 置信度分数
    conf_scores = {"high": 3, "medium": 2, "low": 1}
    conf_score = conf_scores.get(cycle_info["confidence"], 0)
    
    # 客单价分数（假设 user_data 包含 avg_amount）
    avg_amount = user_data.get("avg_amount", 0)
    amount_score = 2 if avg_amount > user_data.get("category_avg", 0) else 1
    
    # 粘性分数：购买次数
    stickiness_score = min(cycle_info["purchase_count"] * 0.5, 3)
    
    return conf_score * amount_score + stickiness_score


if __name__ == "__main__":
    # 测试用例
    test_history = [
        {"order_date": "2025-08-01", "amount": 128},
        {"order_date": "2025-09-15", "amount": 128},
        {"order_date": "2025-10-28", "amount": 145},
        {"order_date": "2025-12-10", "amount": 128},
        {"order_date": "2026-01-20", "amount": 138},
    ]
    
    result = calculate_purchase_cycle(test_history)
    print(json.dumps(result, ensure_ascii=False, indent=2))
