#!/usr/bin/env python3
"""
触达内容生成脚本
输入：用户信息 + 品类均价 + 触达策略
输出：符合规则的触达内容对象（优惠/提醒）
"""

import json
from datetime import datetime, timedelta
from typing import Optional


# 触达内容模板
DEFAULT_TOUCH_TEMPLATE = {
    "type": "定向优惠",
    "name": "您专属的复购提醒",
    "validity_days": 7,
    "send_time_slots": ["10:00", "20:00"],  # 用户活跃高峰
    "min_interval_days": 15,  # 同一用户同品类两次触达最小间隔
}


def calculate_touch_amount(
    category_avg_price: float,
    user_historical_max: float,
    user_avg_price: float,
    max_budget: float = 50.0
) -> dict:
    """
    计算优惠金额

    规则：
    - 不超过品类均价的10%
    - 不超过用户历史最高客单价的5%
    - 不超过预算上限

    Args:
        category_avg_price: 品类均价
        user_historical_max: 用户历史最高客单价
        user_avg_price: 用户平均客单价
        max_budget: 预算上限

    Returns:
        {
            "amount": float,           # 优惠金额
            "use_condition": str,      # 使用条件
            "reason": str              # 计算依据
        }
    """
    amount_from_category = category_avg_price * 0.10
    amount_from_user_max = user_historical_max * 0.05
    amount_from_user_avg = user_avg_price * 0.08

    base_amount = min(amount_from_category, amount_from_user_max, amount_from_user_avg)
    final_amount = min(base_amount, max_budget)
    final_amount = max(final_amount, 1.0)

    return {
        "amount": round(final_amount, 1),
        "use_condition": f"满{round(user_avg_price * 0.8, 0)}元可用",
        "reason": f"品类均价{category_avg_price}×10%={round(amount_from_category,1)}，"
                  f"用户最高客单{user_historical_max}×5%={round(amount_from_user_max,1)}，取最小值"
    }


def generate_touch(
    user_id: str,
    category: str,
    category_avg_price: float,
    user_historical_max: float,
    user_avg_price: float,
    channel: str = "wechat",
    advance_days: int = 3,
    touch_history: list = None
) -> Optional[dict]:
    """
    为单个用户生成触达内容

    Args:
        user_id: 用户ID
        category: 商品品类
        category_avg_price: 品类均价
        user_historical_max: 用户历史最高客单价
        user_avg_price: 用户平均客单价
        channel: 触达渠道 (wechat/sms/email/app_push)
        advance_days: 提前几天触达
        touch_history: 该用户该品类历史触达记录

    Returns:
        触达内容对象，或 None（如果触发防骚扰限制）
    """
    if touch_history is None:
        touch_history = []

    # 防骚扰检查
    if touch_history:
        last_issue = max(
            datetime.strptime(c["send_time"], "%Y-%m-%d")
            for c in touch_history
        )
        days_since_last = (datetime.now() - last_issue).days
        if days_since_last < DEFAULT_TOUCH_TEMPLATE["min_interval_days"]:
            return None

    # 计算优惠金额
    amount_info = calculate_touch_amount(
        category_avg_price,
        user_historical_max,
        user_avg_price
    )

    # 确定发送时间
    now = datetime.now()
    if now.hour < 14:
        send_time = now.replace(hour=10, minute=0, second=0, microsecond=0)
    else:
        send_time = now.replace(hour=20, minute=0, second=0, microsecond=0)

    if advance_days > 0:
        send_time = send_time + timedelta(days=advance_days)

    # 有效期截止
    valid_until = send_time + timedelta(days=DEFAULT_TOUCH_TEMPLATE["validity_days"])

    channel_names = {
        "wechat": "微信服务号/小程序",
        "sms": "短信",
        "email": "邮件",
        "app_push": "APP推送"
    }

    touch = {
        "touch_id": f"TD_{user_id[:8]}_{category[:4]}_{int(now.timestamp())}",
        "user_id": user_id,
        "category": category,
        "name": DEFAULT_TOUCH_TEMPLATE["name"],
        "amount": amount_info["amount"],
        "use_condition": amount_info["use_condition"],
        "channel": channel,
        "channel_name": channel_names.get(channel, channel),
        "send_time": send_time.strftime("%Y-%m-%d %H:%M"),
        "valid_from": send_time.strftime("%Y-%m-%d %H:%M"),
        "valid_until": valid_until.strftime("%Y-%m-%d 23:59:59"),
        "status": "pending",
        "calculation_basis": amount_info["reason"]
    }

    return touch


def batch_generate_coupons(
    users_predictions: list,
    category_avg_price: dict,
    channel: str = "wechat",
    merchant_budget: float = 500,
    advance_days: int = 3
) -> dict:
    """
    批量为预测用户生成触达内容

    Args:
        users_predictions: 已排序的用户预测列表（含优先级）
        category_avg_price: 各品类均价 {"category": price}
        channel: 触达渠道
        merchant_budget: 预算上限
        advance_days: 提前几天触达

    Returns:
        {
            "touches": [...],
            "total_touch_count": int,
            "total_cost": float,
            "skipped": int,
            "remaining_budget": float
        }
    """
    issued = []
    total_cost = 0
    skipped = 0
    remaining_budget = merchant_budget

    for user_pred in users_predictions:
        user_id = user_pred["user_id"]
        category = user_pred["category"]

        if remaining_budget <= 0:
            skipped += 1
            continue

        category_price = category_avg_price.get(category, 100)

        touch = generate_touch(
            user_id=user_id,
            category=category,
            category_avg_price=category_price,
            user_historical_max=user_pred.get("max_amount", category_price),
            user_avg_price=user_pred.get("avg_amount", category_price),
            channel=channel,
            advance_days=advance_days,
            touch_history=user_pred.get("touch_history", [])
        )

        if touch is None:
            skipped += 1
            continue

        if touch["amount"] <= remaining_budget:
            issued.append(touch)
            total_cost += touch["amount"]
            remaining_budget -= touch["amount"]
        else:
            skipped += 1

    return {
        "touches": issued,
        "total_touch_count": len(issued),
        "total_cost": round(total_cost, 2),
        "skipped_count": skipped,
        "remaining_budget": round(remaining_budget, 2),
        "budget_utilization": f"{round((merchant_budget - remaining_budget) / merchant_budget * 100, 1)}%"
    }


if __name__ == "__main__":
    # 测试用例
    result = generate_touch(
        user_id="U12345678",
        category="护肤",
        category_avg_price=150.0,
        user_historical_max=298.0,
        user_avg_price=168.0,
        channel="wechat"
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))