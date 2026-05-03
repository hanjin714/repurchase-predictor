#!/usr/bin/env python3
"""
复盘报告生成脚本
输入：本周触达数据 + 转化数据 + 历史数据
输出：结构化周报 + 可视化建议
"""

import json
from datetime import datetime, timedelta
from typing import Optional


def calculate_repurchase_rate(touches_issued: list, purchases_made: list) -> dict:
    """
    计算复购转化率

    复购转化率 = 在预测窗口内购买的用户数 / 触达用户数

    Args:
        touches_issued: 本周发送的触达列表
        purchases_made: 本周实际购买记录

    Returns:
        {
            "total_issued": int,
            "total_converted": int,
            "repurchase_rate": float,
            "conversion_details": [...]
        }
    """
    purchased_set = set()
    for p in purchases_made:
        purchased_set.add((p["user_id"], p["category"]))

    converted_count = 0
    conversion_details = []

    for touch in touches_issued:
        key = (touch["user_id"], touch["category"])
        is_converted = key in purchased_set

        if is_converted:
            converted_count += 1

        conversion_details.append({
            "user_id": touch["user_id"],
            "category": touch["category"],
            "touch_id": touch["touch_id"],
            "converted": is_converted,
            "used_touch": touch.get("used", False)
        })

    total_issued = len(touches_issued)
    repurchase_rate = converted_count / total_issued if total_issued > 0 else 0

    return {
        "total_issued": total_issued,
        "total_converted": converted_count,
        "repurchase_rate": round(repurchase_rate * 100, 2),
        "conversion_details": conversion_details
    }


def calculate_touch_response_rate(touches_issued: list) -> dict:
    """
    计算触达响应率

    Args:
        touches_issued: 发送的触达列表（含status字段）

    Returns:
        {
            "total_issued": int,
            "responded_count": int,
            "expired_count": int,
            "pending_count": int,
            "response_rate": float
        }
    """
    responded = sum(1 for c in touches_issued if c.get("status") == "used")
    expired = sum(1 for c in touches_issued if c.get("status") == "expired")
    pending = sum(1 for c in touches_issued if c.get("status") == "pending")
    total = len(touches_issued)

    return {
        "total_issued": total,
        "responded_count": responded,
        "expired_count": expired,
        "pending_count": pending,
        "response_rate": round(responded / total * 100, 2) if total > 0 else 0
    }


def calculate_roi(
    gmv_increment: float,
    gross_margin: float,
    total_cost: float
) -> dict:
    """
    计算 ROI

    ROI = (GMV增量 × 毛利率 - 触达总成本) / 触达总成本
    """
    gm_value = gmv_increment * gross_margin

    if total_cost == 0:
        roi = 0
    else:
        roi = (gm_value - total_cost) / total_cost

    return {
        "gmv_increment": round(gmv_increment, 2),
        "gross_margin": gross_margin,
        "gross_profit_increment": round(gm_value, 2),
        "total_cost": round(total_cost, 2),
        "roi": round(roi, 2),
        "roi_percentage": f"{round(roi * 100, 1)}%"
    }


def evaluate_prediction_accuracy(
    predictions: list,
    actual_purchases: list
) -> dict:
    """
    评估预测准确率
    预测偏差 = 实际购买日期 - 预测购买日期

    Args:
        predictions: 预测结果列表 [{"user_id": ..., "category": ..., "predicted_date": ...}]
        actual_purchases: 实际购买记录 [{"user_id": ..., "category": ..., "order_date": ...}]

    Returns:
        预测准确率统计
    """
    actual_map = {}
    for p in actual_purchases:
        key = (p["user_id"], p["category"])
        if key not in actual_map:
            actual_map[key] = []
        actual_map[key].append(datetime.strptime(p["order_date"], "%Y-%m-%d"))

    deviations = []
    accurate_count = 0
    off_count = 0

    for pred in predictions:
        key = (pred["user_id"], pred["category"])
        if key not in actual_map:
            continue

        predicted_date = datetime.strptime(pred.get("predicted_date", pred.get("prediction", {}).get("predicted_date", "2020-01-01")), "%Y-%m-%d")
        actual_dates = actual_map[key]

        min_deviation = min(abs((a - predicted_date).days) for a in actual_dates)
        deviations.append(min_deviation)

        if min_deviation <= 3:
            accurate_count += 1
        else:
            off_count += 1

    if deviations:
        avg_deviation = sum(deviations) / len(deviations)
        median_deviation = sorted(deviations)[len(deviations) // 2]
    else:
        avg_deviation = median_deviation = 0

    accuracy_rate = accurate_count / (accurate_count + off_count) if (accurate_count + off_count) > 0 else 0

    return {
        "total_predicted_and_acted": len(deviations),
        "accurate_count": accurate_count,
        "off_count": off_count,
        "accuracy_rate": round(accuracy_rate * 100, 2),
        "average_deviation_days": round(avg_deviation, 1),
        "median_deviation_days": median_deviation,
        "within_window_rate": round(
            sum(1 for d in deviations if d <= 5) / len(deviations) * 100, 2
        ) if deviations else 0
    }


def generate_weekly_report(
    week_start_date: str,
    business_id: str,
    touch_records: list,
    purchases_made: list,
    gmv_increment: float,
    gross_margin: float,
    predictions: list
) -> dict:
    """
    生成完整周报

    Args:
        week_start_date: 周起始日期 "YYYY-MM-DD"
        business_id: 业务线ID
        touch_records: 本周发送的触达记录
        purchases_made: 本周实际购买（用于归因）
        gmv_increment: 归因GMV增量
        gross_margin: 毛利率
        predictions: 本周预测记录

    Returns:
        完整周报字典
    """
    repurchase_data = calculate_repurchase_rate(touch_records, purchases_made)
    response_data = calculate_touch_response_rate(touch_records)

    total_cost = sum(c.get("amount", 0) for c in touch_records)

    roi_data = calculate_roi(gmv_increment, gross_margin, total_cost)
    accuracy_data = evaluate_prediction_accuracy(predictions, purchases_made)

    week_end_date = (datetime.strptime(week_start_date, "%Y-%m-%d") + timedelta(days=6)).strftime("%Y-%m-%d")

    report = {
        "report_meta": {
            "business_id": business_id,
            "report_period": f"{week_start_date} ~ {week_end_date}",
            "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "report_type": "智能复购预测周报"
        },

        "executive_summary": {
            "total_touches_issued": repurchase_data["total_issued"],
            "repurchase_conversion_rate": f"{repurchase_data['repurchase_rate']}%",
            "touch_response_rate": f"{response_data['response_rate']}%",
            "gmv_increment": f"¥{gmv_increment:.2f}",
            "roi": roi_data["roi_percentage"],
            "prediction_accuracy": f"{accuracy_data['accuracy_rate']}%"
        },

        "conversion_metrics": repurchase_data,
        "touch_response_metrics": response_data,
        "roi_metrics": roi_data,
        "prediction_accuracy_metrics": accuracy_data,

        "cost_breakdown": {
            "total_cost": total_cost,
            "cost_per_conversion": round(
                total_cost / repurchase_data["total_converted"], 2
            ) if repurchase_data["total_converted"] > 0 else 0
        },

        "category_breakdown": _breakdown_by_category(touch_records, purchases_made),

        "recommendations": _generate_recommendations(
            repurchase_data, response_data, roi_data, accuracy_data
        )
    }

    return report


def _breakdown_by_category(touches_issued: list, purchases_made: list) -> dict:
    """按品类统计"""
    purchased_set = set((p["user_id"], p["category"]) for p in purchases_made)

    categories = {}
    for touch in touches_issued:
        cat = touch["category"]
        if cat not in categories:
            categories[cat] = {"issued": 0, "converted": 0, "cost": 0}
        categories[cat]["issued"] += 1
        key = (touch["user_id"], touch["category"])
        if key in purchased_set:
            categories[cat]["converted"] += 1
        categories[cat]["cost"] += touch.get("amount", 0)

    for cat in categories:
        c = categories[cat]
        c["conversion_rate"] = f"{round(c['converted']/c['issued']*100, 1)}%" if c["issued"] > 0 else "0%"

    return categories


def _generate_recommendations(
    repurchase_data: dict,
    response_data: dict,
    roi_data: dict,
    accuracy_data: dict
) -> list:
    """根据数据生成下周期运营建议"""
    recommendations = []

    if repurchase_data["repurchase_rate"] < 15:
        recommendations.append({
            "type": "warning",
            "item": "复购转化率偏低（<15%）",
            "suggestion": "建议调高优惠力度，或缩短预测提前天数（从3天改为2天），在需求更迫切时触达"
        })

    if response_data["response_rate"] < 30:
        recommendations.append({
            "type": "info",
            "item": "触达响应率偏低（<30%）",
            "suggestion": "部分用户选择不响应，说明需求已确认但优惠未触达核心诉求。可尝试调整触达渠道或优惠力度"
        })

    if roi_data["roi"] < 3:
        recommendations.append({
            "type": "warning",
            "item": f"ROI偏低（{roi_data['roi_percentage']}，目标>300%）",
            "suggestion": "触达效率不足，建议提高预测精度，减少对低置信用户的触达，降低无效成本"
        })

    if accuracy_data["accuracy_rate"] < 60:
        recommendations.append({
            "type": "warning",
            "item": f"预测准确率偏低（{accuracy_data['accuracy_rate']}%）",
            "suggestion": "建议排除购买周期不稳定的用户，或增大预测窗口范围（从±3天扩至±5天）"
        })

    if not recommendations:
        recommendations.append({
            "type": "success",
            "item": "各项指标正常",
            "suggestion": "当前策略运行良好，可保持现状并观察下周数据趋势"
        })

    return recommendations


def format_report_text(report: dict) -> str:
    """将结构化报告转换为可读文本"""

    meta = report["executive_summary"]
    lines = [
        f"智能复购预测周报",
        f"{report['report_meta']['report_period']}",
        f"",
        f"【核心指标】",
        f"  触达数量：{meta['total_touches_issued']} 次",
        f"  复购转化率：{meta['repurchase_conversion_rate']}",
        f"  触达响应率：{meta['touch_response_rate']}",
        f"  GMV增量：{meta['gmv_increment']}",
        f"  ROI：{meta['roi']}",
        f"  预测准确率：{meta['prediction_accuracy']}",
        f"",
        f"【成本明细】",
        f"  总成本：¥{report['cost_breakdown']['total_cost']:.2f}",
        f"  单次转化成本：¥{report['cost_breakdown']['cost_per_conversion']:.2f}",
    ]

    if report.get("category_breakdown"):
        lines.append(f"")
        lines.append(f"【品类明细】")
        for cat, data in report["category_breakdown"].items():
            lines.append(f"  {cat}：触达{data['issued']}次，转化{data['converted']}次（{data['conversion_rate']}）")

    if report.get("recommendations"):
        lines.append(f"")
        lines.append(f"【运营建议】")
        for rec in report["recommendations"]:
            icon = {"warning": "⚠️", "info": "ℹ️", "success": "✅"}.get(rec["type"], "-")
            lines.append(f"{icon} {rec['item']}")
            lines.append(f"   → {rec['suggestion']}")

    return "\n".join(lines)


if __name__ == "__main__":
    # 测试用例
    import random

    test_touches = [
        {"user_id": f"U{i}", "category": "护肤", "touch_id": f"T{i}",
         "amount": 10, "status": "used" if random.random() > 0.3 else "pending"}
        for i in range(50)
    ]

    test_purchases = [
        {"user_id": f"U{i}", "category": "护肤", "order_date": "2026-03-25"}
        for i in range(20)
    ]

    test_predictions = [
        {"user_id": f"U{i}", "category": "护肤", "predicted_date": "2026-03-25"}
        for i in range(50)
    ]

    report = generate_weekly_report(
        week_start_date="2026-03-23",
        business_id="B12345",
        touch_records=test_touches,
        purchases_made=test_purchases,
        gmv_increment=15800.0,
        gross_margin=0.35,
        predictions=test_predictions
    )

    print(format_report_text(report))