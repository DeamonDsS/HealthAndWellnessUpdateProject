# analytics_engine/water_behavior_service.py
import statistics
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional, Union

import uvicorn
from fastapi import FastAPI
from pydantic import BaseModel, Field

WINDOW_DAYS = 7
DEFAULT_GOAL_ML = 2000
BKK = timezone(timedelta(hours=7))

# เกณฑ์ (ปรับได้ที่เดียว)
LOW_RATIO = 0.6        # avg ต่ำกว่า 60% ของเป้า = Low
HIT_RATE_MIN = 0.7     # ถึงเป้าอย่างน้อย 70% ของวัน
CV_MAX = 0.35          # ความแปรปรวนสัมพัทธ์ไม่เกิน 35%


class DailyLog(BaseModel):
    amount: int = Field(ge=0)
    date: str  # "YYYY-MM-DD"


class UserWaterData(BaseModel):
    user_id: int
    daily: List[DailyLog]
    goal_ml: Optional[int] = Field(default=None, gt=0)  # Go เป็นคนคำนวณส่งมา


class AllUsersWaterData(BaseModel):
    users: List[UserWaterData]


app = FastAPI()


def build_series(logs: List[DailyLog], end: date, days: int = WINDOW_DAYS):
    """รวมยอดรายวัน และเติมวันที่ไม่มีข้อมูลเป็น 0 ให้ครบทุกวันในช่วง"""
    totals = {}
    for log in logs:
        key = log.date[:10]
        totals[key] = totals.get(key, 0) + log.amount
    return [
        {"date": (end - timedelta(days=i)).isoformat(),
         "amount": totals.get((end - timedelta(days=i)).isoformat(), 0)}
        for i in range(days - 1, -1, -1)
    ]


def classify(amounts: List[int], goal: int):
    """คืน (cluster, label, metrics, reasons) ฟังก์ชันล้วน ทดสอบได้ง่าย"""
    avg = sum(amounts) / len(amounts)
    hit_rate = sum(a >= goal for a in amounts) / len(amounts)
    cv = statistics.pstdev(amounts) / avg if avg > 0 else 0.0
    ratio = avg / goal

    metrics = {
        "avg_daily": round(avg),
        "goal_ml": goal,
        "goal_hit_rate": round(hit_rate, 2),
        "consistency_cv": round(cv, 2),
    }

    if ratio < LOW_RATIO:
        return 0, "Low Drinker", metrics, [
            f"ค่าเฉลี่ย {round(avg)} ml ต่ำกว่า {int(LOW_RATIO * 100)}% ของเป้า ({goal} ml)"
        ]
    if hit_rate >= HIT_RATE_MIN and cv <= CV_MAX:
        return 2, "Consistent Hydrator", metrics, [
            f"ถึงเป้า {round(hit_rate * 100)}% ของวัน และแต่ละวันใกล้เคียงกัน"
        ]
    reasons = []
    if hit_rate < HIT_RATE_MIN:
        reasons.append(f"ถึงเป้าเพียง {round(hit_rate * 100)}% ของวัน")
    if cv > CV_MAX:
        reasons.append("ปริมาณน้ำแต่ละวันแกว่งมาก")
    return 1, "Inconsistent Drinker", metrics, reasons


def process_single_user(user: UserWaterData, end: Optional[date] = None):
    end = end or datetime.now(BKK).date()
    goal = user.goal_ml or DEFAULT_GOAL_ML
    series = build_series(user.daily, end)
    cluster, label, metrics, reasons = classify([s["amount"] for s in series], goal)
    return {
        "user_id": user.user_id,
        "cluster": cluster,
        "label": label,
        "daily": series,
        "reasons": reasons,
        **metrics,
    }


@app.post("/water-behavior")
async def water_behavior(data: Union[AllUsersWaterData, UserWaterData]):
    if isinstance(data, AllUsersWaterData):
        return [process_single_user(u) for u in data.users]
    return process_single_user(data)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)