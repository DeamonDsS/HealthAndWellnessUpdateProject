// src/contexts/WaterGoalContext.tsx

import React, { createContext, useState, useEffect, useContext, ReactNode, useCallback } from 'react';
import { useUserID } from '../pub/decodetoken';
import { GetChronicDiseaseWaterintakeByHealthstatId } from '../../services/chronicdiseases';
import { GetHealthstatsByUserId } from '../../services/healthstats';

// 1. กำหนดหน้าตาของข้อมูลใน Context
interface WaterGoalContextType {
  dailyGoal: number;
  goalNotes: string[];
  isLoading: boolean;
  isConflicting: boolean;
  error: string | null;
  setCustomGoal: (goalInMl: number) => void; // ฟังก์ชันสำหรับบันทึกค่าใหม่
  resetCustomGoal: () => void; // <-- ฟังก์ชันใหม่สำหรับรีเซ็ต
}

// 2. สร้าง Context พร้อมค่าเริ่มต้น
const WaterGoalContext = createContext<WaterGoalContextType | undefined>(undefined);

// 3. สร้าง Provider Component
interface WaterGoalProviderProps {
  children: ReactNode;
}

export const WaterGoalProvider: React.FC<WaterGoalProviderProps> = ({ children }) => {
  const [dailyGoal, setDailyGoal] = useState<number>(2500);
  const [goalNotes, setGoalNotes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isConflicting, setIsConflicting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  // State เพื่อบังคับให้ useEffect ทำงานอีกครั้ง
  const [triggerFetch, setTriggerFetch] = useState(0); 

  const userId = useUserID();

  const setCustomGoal = (goalInMl: number) => {
    if (!userId || userId === "0") return;
    try {
      // บันทึกค่าลงใน localStorage โดยใช้ key ที่ผูกกับ user ID
      localStorage.setItem(`custom_water_goal_${userId}`, goalInMl.toString());
      // อัปเดต state ทันทีเพื่อให้ UI เปลี่ยนแปลง
      setDailyGoal(goalInMl);
      // เมื่อตั้งค่าเอง เราอาจจะเคลียร์ notes เก่าทิ้ง
      setGoalNotes(["เป้าหมายนี้ถูกกำหนดโดยคุณ"]);
      setIsConflicting(false);
    } catch (error) {
      console.error("Failed to save custom water goal:", error);
    }
  };

  // ✅ ใช้ useCallback ห่อหุ้มฟังก์ชัน fetch เพื่อป้องกันการสร้างฟังก์ชันใหม่โดยไม่จำเป็น
  const fetchWaterGoal = useCallback(async () => {
    if (!userId || userId === "0") {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setIsConflicting(false);
    
    try {
       // --- ตรวจสอบ Custom Goal ใน localStorage ก่อน ---
      const customGoalStr = localStorage.getItem(`custom_water_goal_${userId}`);
      if (customGoalStr) {
        const customGoal = parseInt(customGoalStr, 10);
        if (!isNaN(customGoal) && customGoal > 0) {
          setDailyGoal(customGoal);
          setGoalNotes(["เป้าหมายนี้ถูกกำหนดโดยคุณ"]);
          setIsLoading(false); // เจอค่าที่ตั้งเองแล้ว ไม่ต้องเรียก API
          return; // จบการทำงานของฟังก์ชันทันที
        }
      }

      // --- หากไม่มี Custom Goal ให้ดึงข้อมูลจาก API ---
      const healthStatsRes = await GetHealthstatsByUserId(parseInt(userId));

      let currentGoal = 2500; // ค่าเริ่มต้น
      let notes: string[] = [];
      let conflict = false;

      if (healthStatsRes.status === 200 && Array.isArray(healthStatsRes.data) && healthStatsRes.data.length > 0) {
        // ใช้ข้อมูลสุขภาพล่าสุด (ตัวแรกของ Array)
        const latestHealthStat = healthStatsRes.data[0];
        if (latestHealthStat && latestHealthStat.ID != null) {
          const healthStatsId = latestHealthStat.ID;
          const waterGoalRes = await GetChronicDiseaseWaterintakeByHealthstatId(healthStatsId);

          if (waterGoalRes.status === 200) {
            const { min_intake_liters, max_intake_liters, notes: apiNotes } = waterGoalRes.data;

            if (min_intake_liters === 0 && max_intake_liters === 0) {
              conflict = true; // กรณีมีโรคที่ขัดแย้งกัน
            } else if (min_intake_liters > 0) {
              currentGoal = min_intake_liters * 1000; // แปลงลิตรเป็นมิลลิลิตร
            }
            
            if (apiNotes && Array.isArray(apiNotes)) {
              notes = apiNotes;
            }
          }
        }
      }
      
      setDailyGoal(currentGoal);
      setGoalNotes(notes);
      setIsConflicting(conflict);

    } catch (err) {
      console.error("Failed to fetch water goal in context:", err);
      setError("Failed to load personalized water goal.");
      // กรณีเกิดข้อผิดพลาด ให้กลับไปใช้ค่า default
      setDailyGoal(2500);
      setGoalNotes([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]); // Dependency array มีแค่ userId เพราะฟังก์ชันนี้ขึ้นอยู่กับ user ID เท่านั้น

  // ✅ useEffect หลักจะทำงานเมื่อ Component ถูก mount, userId เปลี่ยน, หรือ triggerFetch เปลี่ยน
  useEffect(() => {
    fetchWaterGoal();
  }, [userId, triggerFetch, fetchWaterGoal]);

  // <-- ฟังก์ชันสำหรับรีเซ็ตค่า -->
  const resetCustomGoal = () => {
    if (!userId || userId === "0") return;
    try {
      // ลบค่าที่กำหนดเองออกจาก localStorage. [1, 2, 8]
      localStorage.removeItem(`custom_water_goal_${userId}`);
      // สั่งให้ useEffect ทำงานอีกครั้งเพื่อดึงข้อมูลจาก API ใหม่. [3, 4, 6]
      setTriggerFetch(prev => prev + 1);
    } catch (error) {
      console.error("Failed to reset water goal:", error);
    }
  };

  const value = { dailyGoal, goalNotes, isLoading, isConflicting, error, setCustomGoal, resetCustomGoal };

  return (
    <WaterGoalContext.Provider value={value}>
      {children}
    </WaterGoalContext.Provider>
  );
};

// 4. สร้าง Custom Hook เพื่อความสะดวกในการใช้งาน
export const useWaterGoal = (): WaterGoalContextType => {
  const context = useContext(WaterGoalContext);
  if (context === undefined) {
    throw new Error('useWaterGoal must be used within a WaterGoalProvider');
  }
  return context;
};
