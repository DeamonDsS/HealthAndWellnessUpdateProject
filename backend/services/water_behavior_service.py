from fastapi import FastAPI, Request, HTTPException
import pandas as pd
import uvicorn
from pydantic import BaseModel, Field
from typing import List

# --- Pydantic Models for Data Validation (Good Practice) ---
class DailyLog(BaseModel):
    amount: int
    date: str

class UserWaterData(BaseModel):
    user_id: int
    daily: List[DailyLog]

app = FastAPI()

@app.post("/water-behavior")
# Use the Pydantic model for automatic validation and data parsing
async def water_behavior(data: UserWaterData):
    # The input `data` is now a validated Pydantic object, not a raw request.
    # This is more robust and secure.

    # --- 1. Check for Empty Data ---
    if not data.daily:
        # If the 'daily' list is empty, we can't calculate anything.
        # Return a default response that the frontend can handle.
        return {
            "user_id": data.user_id,
            "cluster": 0,  # Default to "Low Drinker" if no data
            "label": "Low Drinker",
            "avg_daily": 0,
            "daily": []
        }

    # --- 2. Create a DataFrame from the single user's data ---
    # No need for loops or grouping anymore.
    df = pd.DataFrame([log.dict() for log in data.daily])
    df["date"] = pd.to_datetime(df["date"])

    # --- 3. Calculate Statistics for the User ---
    total_intake = df["amount"].sum()
    # Use the number of days present in the data for a more accurate average
    unique_days = df["date"].nunique()
    avg_daily = total_intake / unique_days if unique_days > 0 else 0

    # --- 4. Determine Cluster Based on Rules ---
    # Your rule-based logic remains the same.
    if avg_daily < 1500:  # Adjusted threshold for better distribution
        cluster = 0
        label = "Low Drinker"
    elif avg_daily < 2500: # Target goal is often 2.5L
        cluster = 1
        label = "Inconsistent Drinker"
    else:
        cluster = 2
        label = "Consistent Hydrator"

    # --- 5. Prepare and Return the Response ---
    # The response is a single JSON object, which is what the Go backend now expects.
    result = {
        "user_id": data.user_id,
        "cluster": cluster,
        "label": label,
        "avg_daily": round(avg_daily),
        # Convert the daily records back to a list of dicts for the JSON response
        "daily": df.to_dict(orient="records")
    }

    return result


if __name__ == "__main__":
    # It's better to run FastAPI with a production-ready server like Gunicorn,
    # but uvicorn is great for development.
    uvicorn.run(app, host="0.0.0.0", port=8000)



# from fastapi import FastAPI, Request, HTTPException
# import pandas as pd
# import uvicorn
# from pydantic import BaseModel, Field
# from typing import List

# # --- Pydantic Models (ที่ปรับปรุงแล้ว) ---
# class DailyLog(BaseModel):
#     amount: int
#     date: str

# class UserGoal(BaseModel):
#     min_intake_ml: int = Field(..., alias="minIntakeMl")
#     max_intake_ml: int = Field(..., alias="maxIntakeMl")
#     notes: str | None = None

# class UserWaterData(BaseModel):
#     user_id: int
#     daily: List[DailyLog]
#     goal: UserGoal | None = None

# app = FastAPI()

# # --- ค่า Default สำหรับผู้ใช้ทั่วไป (ไม่มีโรค) ---
# DEFAULT_MIN_ML = 1500
# DEFAULT_MAX_ML = 2500

# @app.post("/water-behavior")
# async def water_behavior(data: UserWaterData):
#     # --- 1. จัดการข้อมูล Input และตั้งค่าเป้าหมาย (Goal) ---
    
#     # ถ้าผู้ใช้มีข้อมูล goal (เช่น มีโรคประจำตัว) ให้ใช้ค่านั้น
#     # ถ้าไม่มี ให้ใช้ค่า default สำหรับคนทั่วไป
#     min_goal = data.goal.min_intake_ml if data.goal else DEFAULT_MIN_ML
#     max_goal = data.goal.max_intake_ml if data.goal else DEFAULT_MAX_ML

#     # จัดการกรณีไม่มีข้อมูลการดื่มน้ำรายวัน (เหมือนเดิม)
#     if not data.daily:
#         return {
#             "user_id": data.user_id,
#             "cluster": 0,
#             "label": "Low Drinker",
#             "avg_daily": 0,
#             "daily": [],
#             "goal": {"min": min_goal, "max": max_goal} # ส่ง goal กลับไปด้วย
#         }

#     # --- 2. สร้าง DataFrame และคำนวณค่าเฉลี่ย (เหมือนเดิม) ---
#     df = pd.DataFrame([log.dict() for log in data.daily])
#     df["date"] = pd.to_datetime(df["date"])
#     total_intake = df["amount"].sum()
#     unique_days = df["date"].nunique()
#     avg_daily = total_intake / unique_days if unique_days > 0 else 0

#     # --- 3. *** DYNAMIC CLUSTERING LOGIC (ส่วนที่ปรับปรุง) *** ---
#     # ใช้ min_goal และ max_goal ที่ได้มาเป็นเกณฑ์ในการแบ่งกลุ่ม
    
#     cluster: int
#     label: str

#     # กรณีพิเศษ: ถ้าเป้าหมายคือ 0 (เช่น ผู้ป่วยที่ต้องคำนวณตามน้ำหนัก)
#     # อาจต้องมี logic เพิ่มเติม แต่ในที่นี้จะจัดกลุ่มตามค่าเฉลี่ยทั่วไปก่อน
#     if max_goal == 0:
#         # สำหรับเคส "คำนวณตามน้ำหนัก: 30–35 ml/kg"
#         # API นี้อาจไม่สามารถตัดสินใจได้ทันที อาจต้องคืนค่าพิเศษ
#         cluster = -1 # Cluster พิเศษสำหรับ "Needs Assessment"
#         label = "Needs Personalized Assessment"
#     elif avg_daily < min_goal:
#         # ดื่มน้อยกว่าเกณฑ์ขั้นต่ำที่แนะนำสำหรับโรคของเขา
#         cluster = 0
#         label = "Low Drinker (Below Guideline)"
#     elif avg_daily >= min_goal and avg_daily <= max_goal:
#         # ดื่มอยู่ในช่วงที่เหมาะสมตามคำแนะนำ
#         cluster = 2 # ย้ายมาเป็น 2 เพราะถือว่าทำได้ดีตามเป้าหมายเฉพาะบุคคล
#         label = "Consistent Hydrator (Within Guideline)"
#     else: # avg_daily > max_goal
#         # ดื่มมากกว่าเกณฑ์สูงสุดที่แนะนำ (อาจเป็นอันตรายสำหรับบางโรค เช่น โรคไต, หัวใจ)
#         cluster = 1 # ย้ายมาเป็น 1 เพื่อให้ความสนใจเป็นพิเศษ
#         label = "Over-Hydrating (Above Guideline)"

#     # --- 4. เตรียม Response (ปรับปรุงให้ส่ง Goal กลับไปด้วย) ---
#     result = {
#         "user_id": data.user_id,
#         "cluster": cluster,
#         "label": label,
#         "avg_daily": round(avg_daily),
#         "goal": {"min": min_goal, "max": max_goal}, # ส่ง Goal ที่ใช้ตัดสินใจกลับไปให้ Frontend
#         "daily": df.to_dict(orient="records")
#     }

#     return result

# if __name__ == "__main__":
#     uvicorn.run(app, host="0.0.0.0", port=8000)
