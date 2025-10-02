import React from 'react';
import { Trophy, RotateCcw, Star, History, ArrowLeft } from 'lucide-react'; // 1. Import ArrowLeft

// 2. เพิ่ม onBackToList ใน Props
interface QuizResultsProps {
  score: number;
  totalQuestions: number;
  correctCount: number;
  onRestart: () => void;
  onViewHistory: () => void;
  onBackToList: () => void; // Prop สำหรับกลับไปหน้าเลือกควิซ
}

const QuizResults: React.FC<QuizResultsProps> = ({
  score,
  totalQuestions,
  correctCount,
  onRestart,
  onViewHistory,
  onBackToList, // รับ prop ใหม่
}) => {
  // ป้องกันการหารด้วยศูนย์ ถ้าเกิดกรณีที่ไม่มีคำถาม
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  
  // ปรับสีข้อความสำหรับ Dark mode
  const getPerformanceColor = () => {
    if (percentage >= 80) return "text-green-600 dark:text-green-400";
    if (percentage >= 60) return "text-blue-600 dark:text-blue-400";
    if (percentage >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getPerformanceMessage = () => {
    if (percentage >= 80) return "Excellent work!";
    if (percentage >= 60) return "Good job!";
    if (percentage >= 40) return "Not bad!";
    return "Keep practicing!";
  };

  return (
    // ปรับพื้นหลัง Card สำหรับ Dark mode
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8 max-w-lg mx-auto text-center animate-fade-in-up border dark:border-gray-700">
      {/* --- Header --- */}
      <div className="mb-6">
        {/* ปรับสี Icon สำหรับ Dark mode */}
        <Trophy className="w-20 h-20 text-yellow-500 dark:text-yellow-400 mx-auto mb-4" />
        {/* ปรับสีข้อความสำหรับ Dark mode */}
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Quiz Complete!</h2>
        <p className={`text-xl font-semibold ${getPerformanceColor()}`}>
          {getPerformanceMessage()}
        </p>
      </div>

      {/* --- Stats Grid --- */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {/* 1. Points Earned */}
        {/* ปรับสีพื้นหลังและข้อความสำหรับ Dark mode */}
        <div className="bg-blue-50 dark:bg-blue-900 rounded-lg p-4">
          <Star className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-200">{score}</div>
          <div className="text-sm text-blue-700 dark:text-blue-400">Points Earned</div>
        </div>
        
        {/* 2. Correct Answers */}
        {/* ปรับสีพื้นหลังและข้อความสำหรับ Dark mode */}
        <div className="bg-green-50 dark:bg-green-900 rounded-lg p-4">
          <Trophy className="w-8 h-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
          <div className="text-2xl font-bold text-green-900 dark:text-green-200">{correctCount}/{totalQuestions}</div>
          <div className="text-sm text-green-700 dark:text-green-400">Correct Answers</div>
        </div>
        
        {/* 3. Accuracy */}
        {/* ปรับสีพื้นหลังและข้อความสำหรับ Dark mode */}
        <div className="bg-purple-50 dark:bg-purple-900 rounded-lg p-4">
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-200 mb-1">{percentage}%</div>
          <div className="text-sm text-purple-700 dark:text-purple-400">Accuracy</div>
        </div>
      </div>

      {/* --- Action Buttons --- */}
      <div className="space-y-3">
        {/* 3. ปรับปรุงปุ่ม onRestart (Primary) */}
        {/* ปุ่มสีน้ำเงินหลัก ปรับ hover ให้เข้ากับ dark mode */}
        <button
          onClick={onRestart}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center dark:bg-blue-700 dark:hover:bg-blue-600"
        >
          <RotateCcw className="mr-2 w-4 h-4" />
          Try This Quiz Again
        </button>
        
        {/* 4. เพิ่มปุ่ม Back to List (Secondary) */}
        {/* ปุ่มสีเทาเข้ม ปรับสีสำหรับ dark mode */}
        <button
          onClick={onBackToList}
          className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Quiz List
        </button>

        {/* ปุ่ม View All My Sessions (Tertiary) */}
        {/* ปุ่มสีเทาอ่อน ปรับสีสำหรับ dark mode */}
        <button
          onClick={onViewHistory}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center dark:bg-gray-900 dark:hover:bg-gray-700 dark:text-gray-300"
        >
          <History className="mr-2 w-4 h-4" />
          View All My Sessions
        </button>
      </div>
    </div>
  );
};

export default QuizResults;