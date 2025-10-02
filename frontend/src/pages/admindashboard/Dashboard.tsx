// src/pages/admin/Dashboard.tsx

import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Component ที่จะแสดงเนื้อหาหลักของแดชบอร์ด
import DashboardContent from '../../components/chatbotdashboard/Chatbotdashboard/DashboardContent'; 
// Component Header ที่ใช้ร่วมกัน
import { Headdashbord } from '../../components/pub/headdashbord'; 

const Dashboard: React.FC = () => {
  // เรียกใช้ useTranslation สำหรับ Header
  const { t } = useTranslation('dashboard');

  return (
    // กำหนด Layout หลักให้มีพื้นหลังและ padding ที่เหมาะสม
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <div className="max-w-full mx-auto p-4 sm:p-6">
        
        {/* --- 1. เรียกใช้ Headdashbord ที่นี่ --- */}
        <Headdashbord
          // ใช้ไอคอนและสีที่ตรงกับดีไซน์
          icon={<LayoutDashboard className="w-7 h-7 text-white" />} 
          head={t('header.title')}
          des={t('header.description')} // เพิ่มคำอธิบายให้ Header
        >
          {/* สามารถเพิ่มปุ่มหรือ Action อื่นๆ ที่นี่ได้ในอนาคต */}
        </Headdashbord>

        {/* --- 2. แสดงเนื้อหาหลักของแดชบอร์ด --- */}
        <div className="mt-6">
          <DashboardContent />
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
