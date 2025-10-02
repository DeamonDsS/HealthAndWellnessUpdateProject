// src/pages/DailyTaskNew.tsx (ไฟล์เดิมของคุณที่แก้ไขใหม่)

import React from "react";
import { useOutletContext } from "react-router-dom";
import DailyTaskHeader from "./DailyTaskHeader";

// Import components ที่จะใช้ในหน้านี้
import Waterprogress from "../../components/waterintakes/waterprogress";
import Exerciseprogress from "../../components/exercise/exerciseprogress";
import TrainingRequestCard from "../../components/trainingRequest/trainingRequestCard";
import HealthTipCard from "../../components/healthme/HealthTipCard";
import HealthSubmission from "../../components/healthme/HealthSubmission";

interface DailyTaskContext {
  onOpenQuests: () => void;
  userPoints: number;
}

const DailyTaskNew: React.FC = () => {
  const { onOpenQuests, userPoints } = useOutletContext<DailyTaskContext>();

  return (
    <div className="flex-1 bg-gray-100 dark:bg-gray-900">
      {/* 1. ใช้ Header Component ที่เราสร้างขึ้น */}
      <DailyTaskHeader userPoints={userPoints} onOpenQuests={onOpenQuests} />

      {/* 2. สร้าง Layout หลักด้วย CSS Grid */}
      <main className="p-6">
        {/* 
          - grid-cols-1: บนมือถือ จะเป็น 1 คอลัมน์
          - lg:grid-cols-3: บนจอใหญ่ (lg) จะเป็น 3 คอลัมน์
          - gap-6: ระยะห่างระหว่างกล่องคือ 6 unit (24px)
        */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* --- Main Content Area (ใช้ 2 ส่วนของ Grid) --- */}
          {/* 
            - col-span-1: บนมือถือ จะกว้าง 1 คอลัมน์
            - lg:col-span-2: บนจอใหญ่ จะกว้าง 2 ใน 3 ส่วน
            - space-y-6: จัดระยะห่างแนวตั้งระหว่าง Component ข้างใน
          */}
          <div className="lg:col-span-2 space-y-6">
            {/* <HealthSubmission /> */}
            <Exerciseprogress />
            <Waterprogress />
          </div>

          {/* --- Sidebar Area (ใช้ 1 ส่วนของ Grid) --- */}
          {/* 
            - col-span-1: บนมือถือและจอใหญ่ จะกว้าง 1 คอลัมน์
            - space-y-6: จัดระยะห่างแนวตั้ง
          */}
          <div className="space-y-6">
            <HealthTipCard />
            <TrainingRequestCard />
          </div>

        </div>
      </main>
    </div>
  );
};

export default DailyTaskNew;
