// file: components/้healthQuiz/ิversion2/QuestionCard.tsx

import React from 'react';
import { QuizQuestion, QuizChoice } from '../../../interface/quiz';
import DifficultyBadge from './DifficultyBadge';

interface QuestionCardProps {
  question: QuizQuestion;
  selectedChoiceId: number | null;
  onChoiceSelect: (choiceId: number) => void;
  disabled?: boolean;
}

const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  selectedChoiceId,
  onChoiceSelect,
  disabled = false
}) => {
  // --- Safety Net ---
  // 1. ตรวจสอบว่า question object มีอยู่จริงหรือไม่
  if (!question) {
    return <div className="text-center p-8 text-red-500 dark:text-red-400">Question data is missing.</div>;
  }

  // 2. สร้าง safeChoices เพื่อป้องกัน error ถ้า .choices ไม่มีอยู่
  const safeChoices: QuizChoice[] = Array.isArray(question.choices) ? question.choices : [];

  const getChoiceButtonStyles = (choice: QuizChoice) => {
    // สไตล์พื้นฐานสำหรับปุ่ม
    const baseStyles = "w-full p-4 text-left rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900";
    
    // โหมด Disabled (แสดงเฉลย)
    if (disabled) {
      if (choice.is_correct) {
        // เฉลยที่ถูกต้อง (สีเขียว)
        return `${baseStyles} bg-green-50 border-green-300 text-green-800 dark:bg-green-900 dark:border-green-700 dark:text-green-300`;
      } else if (choice.ID === selectedChoiceId && !choice.is_correct) {
        // คำตอบที่ผู้ใช้เลือกผิด (สีแดง)
        return `${baseStyles} bg-red-50 border-red-300 text-red-800 dark:bg-red-900 dark:border-red-700 dark:text-red-300`;
      } else {
        // ตัวเลือกอื่น ๆ (สีเทา)
        return `${baseStyles} bg-gray-50 border-gray-200 text-gray-600 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400`;
      }
    }
    
    // โหมดปกติ (กำลังทำข้อสอบ)
    if (selectedChoiceId === choice.ID) {
      // ตัวเลือกที่ถูกเลือกอยู่ (สีน้ำเงิน)
      return `${baseStyles} bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-900 dark:border-blue-700 dark:text-blue-300`;
    }
    
    // ตัวเลือกที่ยังไม่ได้ถูกเลือก (สีขาว/พื้นหลัง)
    return `${baseStyles} bg-white border-gray-200 text-gray-800 hover:border-blue-200 hover:bg-blue-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:hover:border-blue-500 dark:hover:bg-gray-600`;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8 max-w-2xl mx-auto border border-transparent dark:border-gray-700">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <DifficultyBadge difficulty={question.difficulty} />
          <span className="text-sm text-gray-500 dark:text-gray-400 capitalize">
            {question.category.replace('_', ' ')}
          </span>
        </div>
        
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100 leading-relaxed">
          {question.question_text}
        </h2>
      </div>

      <div className="space-y-3">
        {/* --- 3. แก้ไขจาก 'Choices' เป็น 'safeChoices' --- */}
        {safeChoices.map((choice, index) => (
          <button
            key={choice.ID}
            onClick={() => onChoiceSelect(choice.ID)}
            disabled={disabled}
            className={getChoiceButtonStyles(choice)}
          >
            <div className="flex items-center">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-sm font-medium flex items-center justify-center mr-3 dark:bg-gray-900 dark:text-gray-300">
                {String.fromCharCode(65 + index)}
              </span>
              <span className="text-base">{choice.choice_text}</span>
            </div>
          </button>
        ))}
        {/* 4. เพิ่ม Fallback UI เผื่อกรณีที่ไม่มี choices */}
        {safeChoices.length === 0 && (
          <div className="text-center py-4 text-gray-500 dark:text-gray-400">
            No choices available for this question.
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionCard;