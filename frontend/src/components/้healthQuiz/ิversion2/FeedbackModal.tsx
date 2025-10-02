import React from "react";
import { CheckCircle, XCircle, ArrowRight } from "lucide-react";
// การ import ถูกต้องแล้ว!
import { QuizQuestion, QuizChoice } from "../../../interface/quiz";

interface FeedbackModalProps {
  isCorrect: boolean;
  question: QuizQuestion;
  selectedChoice: QuizChoice;
  correctChoice: QuizChoice | undefined; // 1. ปรับ Type ให้รับ undefined ได้
  onNext: () => void;
  pointsEarned: number;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isCorrect,
  question,
  selectedChoice,
  correctChoice,
  onNext,
  pointsEarned,
}) => {
  return (
    // ปรับพื้นหลังมืดให้สว่างขึ้นเล็กน้อยใน Dark mode
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
      {/* ปรับพื้นหลัง Modal สำหรับ Dark mode */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 sm:p-8 max-w-md w-full mx-4 transform transition-all animate-fade-in-up border dark:border-gray-700">
        {/* ส่วน Header ของ Modal (Correct/Incorrect) */}
        <div className="text-center mb-6">
          {isCorrect ? (
            <div className="flex flex-col items-center">
              {/* ปรับสี Icon สำหรับ Dark mode */}
              <CheckCircle className="w-16 h-16 text-green-500 dark:text-green-400 mb-3" />
              {/* ปรับสีข้อความสำหรับ Dark mode */}
              <h3 className="text-2xl font-bold text-green-700 dark:text-green-400">
                Correct!
              </h3>
              <p className="text-green-600 dark:text-green-500 mt-1">
                +{pointsEarned} points
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {/* ปรับสี Icon สำหรับ Dark mode */}
              <XCircle className="w-16 h-16 text-red-500 dark:text-red-400 mb-3" />
              {/* ปรับสีข้อความสำหรับ Dark mode */}
              <h3 className="text-2xl font-bold text-red-700 dark:text-red-400">
                Incorrect
              </h3>
              <p className="text-red-600 dark:text-red-500 mt-1">0 points</p>
            </div>
          )}
        </div>

        {/* ส่วนแสดงคำตอบ */}
        <div className="mb-6">
          {/* ปรับสีข้อความสำหรับ Dark mode */}
          <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
            Your answer:{" "}
            <span className="font-medium">{selectedChoice.choice_text}</span>
          </div>

          {/* 2. เพิ่มการตรวจสอบว่า correctChoice มีค่าก่อนแสดงผล */}
          {!isCorrect && correctChoice && (
            // ปรับสีข้อความสำหรับ Dark mode
            <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              Correct answer:{" "}
              <span className="font-medium text-green-600 dark:text-green-400">
                {correctChoice.choice_text}
              </span>
            </div>
          )}
        </div>

        {/* ส่วน Explanation */}
        {/* ปรับพื้นหลังและข้อความทั้งหมดสำหรับ Dark mode */}
        <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
            Explanation
          </h4>
          <p className="text-blue-800 dark:text-blue-400 text-sm leading-relaxed">
            {question.explanation || "No explanation provided."}{" "}
            {/* เพิ่ม Fallback text */}
          </p>
        </div>

        {/* ปุ่ม Continue */}
        {/* ปุ่มคงสีน้ำเงินหลักไว้ แต่ปรับ hover ให้เข้ากับ dark mode */}
        <button
          onClick={onNext}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center group dark:bg-blue-700 dark:hover:bg-blue-600"
        >
          Continue
          <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};

export default FeedbackModal;
