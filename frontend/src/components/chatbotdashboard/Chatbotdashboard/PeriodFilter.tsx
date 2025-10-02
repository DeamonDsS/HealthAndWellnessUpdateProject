// src/components/chatbotdashboard/Chatbotdashboard/PeriodFilter.tsx (โค้ดที่แก้ไขแล้ว)

import React from 'react';
import { useTranslation } from 'react-i18next'; // 1. Import useTranslation
import { Period } from '../../../services/chatbot/Dashboard'; // ตรวจสอบ Path

interface PeriodFilterProps {
  selectedPeriod: Period;
  onPeriodChange: (period: Period) => void;
}

// 2. เปลี่ยน label เป็น key สำหรับการแปลภาษา
const periods: { value: Period; labelKey: string }[] = [
  { value: 'day', labelKey: 'periods.day' },
  { value: 'week', labelKey: 'periods.week' },
  { value: 'month', labelKey: 'periods.month' },
];

const PeriodFilter: React.FC<PeriodFilterProps> = ({ selectedPeriod, onPeriodChange }) => {
  const { t } = useTranslation('dashboard'); // 3. เรียกใช้ hook และระบุ namespace

  return (
    <div className="flex items-center bg-gray-100 dark:bg-gray-700 p-1 rounded-lg mt-4 sm:mt-0">
      {periods.map((period) => (
        <button
          key={period.value}
          onClick={() => onPeriodChange(period.value)}
          className={`
            px-4 py-1.5 text-sm font-semibold rounded-md transition-colors duration-300
            ${
              selectedPeriod === period.value
                ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }
          `}
        >
          {t(period.labelKey)} {/* 4. ใช้ t() function เพื่อแสดงผลข้อความ */}
        </button>
      ))}
    </div>
  );
};

export default PeriodFilter;
