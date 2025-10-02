import React from 'react';
import { Activity } from 'lucide-react';

interface BMIDisplayProps {
  bmi: number | null;
  weight?: number;
  height?: number;
}

export const BMIDisplay: React.FC<BMIDisplayProps> = ({ bmi, weight, height }) => {
  const getBMICategory = (bmiValue: number) => {
    if (bmiValue < 18.5) return { category: 'น้ำหนักน้อย', color: 'text-blue-600', bgColor: 'bg-blue-50' };
    if (bmiValue < 25) return { category: 'น้ำหนักปกติ', color: 'text-green-600', bgColor: 'bg-green-50' };
    if (bmiValue < 30) return { category: 'น้ำหนักเกิน', color: 'text-yellow-600', bgColor: 'bg-yellow-50' };
    return { category: 'อ้วน', color: 'text-red-600', bgColor: 'bg-red-50' };
  };

  if (!bmi || !weight || !height) {
    return null;
  }

  const { category, color, bgColor } = getBMICategory(bmi);

  return (
    <div className={`${bgColor} rounded-xl p-4 border border-gray-200`}>
      <div className="flex items-center gap-2 mb-2">
        <Activity className="w-5 h-5 text-gray-600" />
        <span className="font-medium text-gray-700">ดัชนีมวลกาย (BMI)</span>
      </div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-bold text-gray-800">{bmi}</p>
          <p className={`text-sm ${color} font-medium`}>{category}</p>
        </div>
        <div className="text-right text-sm text-gray-600">
          <p>{weight} กก.</p>
          <p>{height} ซม.</p>
        </div>
      </div>
    </div>
  );
};