from fastapi import FastAPI, Request, HTTPException
import pandas as pd
import uvicorn
from pydantic import BaseModel, Field
from typing import List, Union # 👈 1. Import Union

# --- Pydantic Models ---
# Model สำหรับข้อมูลการดื่มน้ำรายวัน (ไม่เปลี่ยนแปลง)
class DailyLog(BaseModel):
    amount: int
    date: str

# Model สำหรับข้อมูลของผู้ใช้หนึ่งคน (ไม่เปลี่ยนแปลง)
class UserWaterData(BaseModel):
    user_id: int
    daily: List[DailyLog]

# 👈 2. Model ใหม่สำหรับรับข้อมูลผู้ใช้หลายคน
# เราจะใช้ Model นี้สำหรับ Request จาก Admin Dashboard
class AllUsersWaterData(BaseModel):
    users: List[UserWaterData]

app = FastAPI()

# --- Helper Function ---
# 👈 3. แยก Logic การประมวลผลออกมาเป็นฟังก์ชันที่ใช้ซ้ำได้
# ฟังก์ชันนี้จะรับข้อมูลของผู้ใช้หนึ่งคนและคืนผลลัพธ์การจัดกลุ่ม
def process_single_user(user_data: UserWaterData):
    """ประมวลผลข้อมูลของผู้ใช้หนึ่งคนและคืนผลลัพธ์เป็น Dictionary"""
    if not user_data.daily:
        # กรณีไม่มีข้อมูลการดื่มน้ำ ให้คืนค่าเริ่มต้น
        return {
            "user_id": user_data.user_id,
            "cluster": 0,
            "label": "Low Drinker",
            "avg_daily": 0,
            "daily": []
        }

    # สร้าง DataFrame เพื่อคำนวณ
    df = pd.DataFrame([log.dict() for log in user_data.daily])
    df["date"] = pd.to_datetime(df["date"])

    # คำนวณค่าเฉลี่ย
    total_intake = df["amount"].sum()
    unique_days = df["date"].nunique()
    avg_daily = total_intake / unique_days if unique_days > 0 else 0

    # จัดกลุ่มตาม Logic เดิม
    if avg_daily < 1500:
        cluster = 0
        label = "Low Drinker"
    elif avg_daily < 2500:
        cluster = 1
        label = "Inconsistent Drinker"
    else:
        cluster = 2
        label = "Consistent Hydrator"

    # เตรียมผลลัพธ์สำหรับผู้ใช้คนนี้
    return {
        "user_id": user_data.user_id,
        "cluster": cluster,
        "label": label,
        "avg_daily": round(avg_daily),
        "daily": df.to_dict(orient="records")
    }


@app.post("/water-behavior")
# 👈 4. ใช้ Union เพื่อระบุว่า data สามารถเป็นได้ทั้งสองรูปแบบ
async def water_behavior(data: Union[UserWaterData, AllUsersWaterData]):
    """
    Endpoint ที่รองรับทั้งข้อมูลผู้ใช้คนเดียวและหลายคน
    - ถ้าเป็น UserWaterData: จะประมวลผลและคืนผลลัพธ์สำหรับผู้ใช้คนนั้น
    - ถ้าเป็น AllUsersWaterData: จะประมวลผลผู้ใช้ทุกคนในลิสต์และคืนผลลัพธ์เป็น Array
    """
    # 👈 5. ใช้ isinstance เพื่อตรวจสอบประเภทของข้อมูลที่เข้ามา
    if isinstance(data, UserWaterData):
        # กรณีเป็นข้อมูลผู้ใช้คนเดียว (Single User Request)
        # เรียกใช้ฟังก์ชัน Helper และคืนผลลัพธ์โดยตรง
        result = process_single_user(data)
        return result

    elif isinstance(data, AllUsersWaterData):
        # กรณีเป็นข้อมูลผู้ใช้หลายคน (Admin/Batch Request)
        # วนลูปประมวลผลผู้ใช้ทีละคนโดยใช้ฟังก์ชัน Helper เดิม
        all_results = [process_single_user(user) for user in data.users]
        # ส่งผลลัพธ์ทั้งหมดกลับไปในรูปแบบ Array
        return all_results

    # กรณีเกิดข้อผิดพลาด (ไม่ควรเกิดขึ้นถ้า Pydantic ทำงานถูกต้อง)
    raise HTTPException(status_code=400, detail="Invalid request data format")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
