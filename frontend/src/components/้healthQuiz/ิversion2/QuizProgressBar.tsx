import React from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
}

const QuizProgressBar: React.FC<ProgressBarProps> = ({ current, total }) => {
  // ตรวจสอบเพื่อป้องกันการหารด้วยศูนย์และค่าติดลบ
  const safeCurrent = Math.max(0, current);
  const safeTotal = Math.max(1, total);
  
  const percentage = (safeCurrent / safeTotal) * 100;

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2">
        {/* ปรับสีข้อความสำหรับ Dark mode */}
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Question {current} of {total}
        </span>
        {/* ปรับสีข้อความสำหรับ Dark mode */}
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {Math.round(percentage)}%
        </span>
      </div>
      {/* ปรับสีพื้นหลังของ Progress Bar สำหรับ Dark mode */}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <div
          // ปรับสี Bar สำหรับ Dark mode (สีน้ำเงินเข้มขึ้นเล็กน้อยเพื่อให้ตัดกับพื้นหลัง Dark)
          className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default QuizProgressBar;