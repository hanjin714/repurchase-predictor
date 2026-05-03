#!/usr/bin/env python3
"""
Agent 编排器 — repurchase-predictor 的核心调度层

代替原来的"定时任务跑脚本"模式，变为：

  1. PLANNER   → 本次执行目标是什么？有哪些待办？
  2. MEMORY    → 读取长期记忆（上次表现、用户偏好）
  3. PREDICT   → 计算购买周期 + 预测下次购买窗口
  4. SELECT    → 筛选目标用户（结合记忆中的个性化权重）
  5. GENERATE  → 生成触达内容
  6. TUNE      → 将本次结果写入记忆，供下周参考

每周 cron 触发一次，全流程无需人工干预。
"""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from memory_store import (
    get_merchant_memory,
    write_user_prediction_outcome,
)
from self_tuning_agent import auto_tune, select_users_for_next_cycle
from purchase_cycle_calculator import process_merchant_users
from coupon_generator import batch_generate_coupons
from report_generator import generate_weekly_report, format_report_text

import json
from datetime import datetime, timedelta


class RepurchaseAgent:
    """
    复购预测 Agent

    对话/协作接口：
    - run_weekly_cycle(business_id, users_data, orders_data, touch_records)
      → 返回 (周报文本, 下周推荐参数, 调参推理链)
    - diagnose_user(user_id, category)
      → 返回用户画像（来自记忆）
    - manual_tune(business_id, override_params)
      → 手动覆盖参数
    """

    def __init__(self, business_id: str, config: dict = None):
        self.business_id = business_id
        self.config = config or {
            "advance_days": 3,
            "discount_rate": 0.10,
            "budget": 500,
            "channel": "wechat"
        }
        self.memory = get_merchant_memory(business_id)

    # ─── 步骤 1：规划 ────────────────────────────────

    def plan(self) -> dict:
        """
        规划本次执行：决定发券范围、预算分配、重点品类
        """
        tuned = self.memory.get("tuned_params", {})
        roi_history = tuned.get("roi_history", [])
        avg_roi = sum(roi_history[-4:]) / len(roi_history[-4:]) if len(roi_history) >= 4 else 3.0

        plan = {
            "execution_id": f"run_{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "execution_date": datetime.now().strftime("%Y-%m-%d"),
            "this_cycle_focus": "",
            "budget_override": None,
            "confidence_threshold": "medium",  # 默认中置信起步
        }

        # 如果上几周 ROI 持续走低，降低预算
        if len(roi_history) >= 3 and all(r < 2.5 for r in roi_history[-3:]):
            plan["budget_override"] = self.config["budget"] * 0.7
            plan["this_cycle_focus"] = "保守模式：缩减预算，专注高置信用户"
        elif avg_roi > 4.0:
            plan["this_cycle_focus"] = "扩张模式：ROI表现优秀，可扩大预算"
            plan["budget_override"] = self.config["budget"] * 1.3

        # 从记忆读取最优提前天数
        stored_advance = tuned.get("optimal_advance_days")
        if stored_advance:
            plan["advance_days"] = stored_advance
        else:
            plan["advance_days"] = self.config["advance_days"]

        print(f"[Planner] 执行计划：{plan['this_cycle_focus'] or '标准模式'}")
        return plan

    # ─── 步骤 2-3：预测 + 用户筛选 ──────────────────

    def predict_and_select(self, users_data: list, categories: list) -> dict:
        """
        计算所有用户的购买周期，然后结合记忆做智能筛选
        """
        # 基础预测
        raw_predictions = process_merchant_users(
            self.business_id, users_data, categories)

        # Agent 筛选（结合记忆中的个性化权重）
        high_priority, medium_priority, excluded = select_users_for_next_cycle(
            raw_predictions)

        print(f"[Predict] 高优先级:{len(high_priority)} 中:{len(medium_priority)} "
              f"排除:{len(excluded)} 原始:{len(raw_predictions)}")

        return {
            "high_priority": high_priority,
            "medium_priority": medium_priority,
            "excluded": excluded,
            "all_predictions": raw_predictions
        }

    # ─── 步骤 4：生成触达内容 ───────────────────────────

    def generate_touch(
        self,
        selected_users: list,
        category_avg_price: dict,
        budget: float,
        advance_days: int,
        channel: str = "wechat"
    ) -> dict:
        """
        为筛选出的用户生成触达内容
        """
        result = batch_generate_coupons(
            users_predictions=selected_users,
            category_avg_price=category_avg_price,
            channel=channel,
            merchant_budget=budget,
            advance_days=advance_days
        )
        return result

    # ─── 步骤 5：追踪预测结果 ────────────────────────

    def track_predictions(
        self,
        predictions: list,
        actual_purchases: list,
        touch_records: list
    ):
        """
        将本次预测结果写入用户记忆，供下周一循环使用
        """
        purchased_set = {(p["user_id"], p["category"]) for p in actual_purchases}
        touch_map = {(c["user_id"], c["category"]): c for c in touch_records}

        for pred in predictions:
            key = (pred["user_id"], pred["category"])
            converted = key in purchased_set
            touch_used = converted and touch_map.get(key, {}).get("status") == "used"
            actual_date = None
            for p in actual_purchases:
                if (p["user_id"], p["category"]) == key:
                    actual_date = p.get("order_date")
                    break

            write_user_prediction_outcome(
                user_id=pred["user_id"],
                category=pred["category"],
                predicted_date=pred.get("prediction", {}).get("predicted_date", ""),
                actual_date=actual_date,
                converted=converted,
                coupon_used=touch_used
            )

    # ─── 步骤 6：调参 ───────────────────────────────

    def tune(self, last_week_metrics: dict) -> dict:
        """
        调用自我调参引擎，决定下周参数
        """
        return auto_tune(self.business_id, last_week_metrics, self.config)

    # ─── 完整周循环 ─────────────────────────────────

    def run_weekly_cycle(
        self,
        users_data: list,
        categories: list,
        actual_purchases: list,
        touch_records: list,
        category_avg_price: dict,
        last_week_metrics: dict = None
    ) -> dict:
        """
        完整周循环：预测 → 触达 → 追踪 → 调参 → 生成周报
        """
        print(f"\n{'='*50}")
        print(f"[Agent] {self.business_id} 周循环开始")
        print(f"{'='*50}")

        # 1. 规划
        plan = self.plan()
        budget = plan["budget_override"] or self.config["budget"]
        advance_days = plan.get("advance_days", self.config["advance_days"])
        channel = self.config.get("channel", "wechat")

        # 2-3. 预测 + 筛选
        pred_result = self.predict_and_select(users_data, categories)

        # 4. 触达（先高优先级，再中优先级，预算耗尽即停）
        all_selected = pred_result["high_priority"] + pred_result["medium_priority"]
        touch_result = self.generate_touch(
            all_selected, category_avg_price, budget, advance_days, channel)

        # 5. 追踪（写入记忆）
        if actual_purchases and touch_records:
            self.track_predictions(
                pred_result["all_predictions"], actual_purchases, touch_records)

        # 6. 调参（基于上周 metrics，不是本周——因为本周结果还没发生）
        if last_week_metrics:
            tune_result = self.tune(last_week_metrics)
            recommended_params = tune_result["recommended_params"]
            reasoning_chain = tune_result["reasoning_chain"]
        else:
            tune_result = None
            recommended_params = self.config
            reasoning_chain = []

        # 7. 生成周报
        if actual_purchases or touch_records:
            report = generate_weekly_report(
                week_start_date=(datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d"),
                business_id=self.business_id,
                touch_records=touch_records,
                purchases_made=actual_purchases,
                gmv_increment=touch_result.get("total_cost", 0) * 3,
                gross_margin=0.35,
                predictions=pred_result["all_predictions"]
            )
            report_text = format_report_text(report)
        else:
            report = None
            report_text = "（尚无转化数据，周报将在下周生成）"

        # 汇总
        summary = {
            "execution_id": plan["execution_id"],
            "plan_focus": plan["this_cycle_focus"] or "标准模式",
            "touch_count": touch_result["total_touch_count"],
            "high_priority_used": len(pred_result["high_priority"]),
            "excluded_users": len(pred_result["excluded"]),
            "budget_used": round(touch_result.get("total_cost", 0), 2),
            "report": report_text,
            "tuning": {
                "reasoning_chain": reasoning_chain,
                "recommended_params": recommended_params,
            }
        }

        print(f"[Agent] 周循环完成：触达{touch_result['total_touch_count']}次，"
              f"高优先级{summary['high_priority_used']}个，排除了{summary['excluded_users']}个用户")
        return summary

    def diagnose_user(self, user_id: str, category: str) -> dict:
        """诊断单个用户的记忆画像"""
        from memory_store import get_user_memory
        insights = get_user_memory(user_id, category)
        if not insights:
            return {"status": "no_memory", "message": "该用户暂无历史记忆"}
        return {
            "status": "found",
            "user_id": user_id,
            "category": category,
            "churn_risk": insights.get("churn_risk_score", "unknown"),
            "discount_sensitivity": insights.get("discount_sensitivity", "unknown"),
            "preferred_send_hour": insights.get("preferred_send_hour", "unknown"),
            "prediction_accuracy_history": insights.get("prediction_accuracy_history", [])[-4:],
            "tuning_weight": insights.get("tuning_weight", 1.0),
        }


if __name__ == "__main__":
    print("RepurchaseAgent 初始化测试")
    agent = RepurchaseAgent("B12345")
    print(f"记忆读取：{agent.memory}")
    print(f"本周计划：{agent.plan()}")
