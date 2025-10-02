import React from 'react';

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  completedSections: string[];
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  currentStep,
  totalSteps,
  completedSections
}) => {
  const progress = (completedSections.length / totalSteps) * 100;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">ความคืบหน้า</span>
        <span className="text-sm text-gray-500">{completedSections.length}/{totalSteps}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>เริ่มต้น</span>
        <span>เสร็จสิ้น</span>
      </div>
    </div>
  );
};