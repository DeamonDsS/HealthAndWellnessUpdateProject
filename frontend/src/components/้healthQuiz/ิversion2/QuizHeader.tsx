import React from 'react';
import { Brain, Award, ArrowLeft } from 'lucide-react'; // 1. Import ArrowLeft

// 2. เพิ่ม onBack ใน Props และทำให้เป็น optional
interface QuizHeaderProps {
  score: number;
  questionsAnswered: number;
  totalQuestions: number;
  onBack?: () => void; // ฟังก์ชันสำหรับย้อนกลับ (optional)
}

const QuizHeader: React.FC<QuizHeaderProps> = ({
  score,
  onBack, // รับ prop ใหม่
}) => {
  return (
    // ปรับพื้นหลัง header และเส้นขอบสำหรับ Dark mode
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-100 dark:border-gray-800 sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 py-4">
        {/* ใช้ relative เพื่อให้สามารถวางปุ่ม Back แบบ absolute ได้ */}
        <div className="relative flex items-center justify-between">
          
          {/* 3. เพิ่มปุ่ม Back */}
          {/* ปุ่มจะแสดงก็ต่อเมื่อมีฟังก์ชัน onBack ส่งเข้ามา */}
          {onBack && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 -ml-2 sm:-ml-12">
              <button
                onClick={onBack}
                // ปรับสีปุ่มและ hover สำหรับ Dark mode
                className="p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                aria-label="Back to quiz list"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
            </div>
          )}

          {/* --- ส่วน Logo และชื่อควิซ --- */}
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 rounded-lg p-2">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              {/* ปรับสีข้อความสำหรับ Dark mode */}
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">HealthQuiz</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">Test your health knowledge</p>
            </div>
          </div>
          
          {/* --- ส่วนแสดงคะแนน --- */}
          <div className="flex items-center space-x-4">
            <div className="text-right">
              {/* สีของคะแนนจะใช้สีน้ำเงินเหมือนเดิม แต่จะคงที่เพื่อให้มองเห็นชัดใน Dark mode ด้วย */}
              <div className="flex items-center text-blue-600 dark:text-blue-400">
                <Award className="w-4 h-4 mr-1" />
                <span className="font-bold text-lg">{score}</span>
              </div>
              {/* ปรับสีข้อความสำหรับ Dark mode */}
              <p className="text-xs text-gray-500 dark:text-gray-400">points</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default QuizHeader;