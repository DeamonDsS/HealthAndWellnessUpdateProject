import React from 'react';

interface GenderSelectionProps {
  value: number;
  onChange: (value: number) => void;
  error?: string;
}

export const GenderSelection: React.FC<GenderSelectionProps> = ({
  value,
  onChange,
  error
}) => {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        เพศ <span className="text-red-500">*</span>
      </label>
      <div className="flex space-x-4">
        <label className={`flex items-center space-x-2 cursor-pointer px-4 py-3 rounded-xl border transition-all duration-200 ${
          value === 1 
            ? 'bg-blue-50 border-blue-300 text-blue-700' 
            : 'bg-white border-gray-300 hover:bg-blue-50'
        }`}>
          <input
            type="radio"
            value={1}
            checked={value === 1}
            onChange={(e) => onChange(parseInt(e.target.value))}
            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
          />
          <span>👨 ชาย</span>
        </label>
        <label className={`flex items-center space-x-2 cursor-pointer px-4 py-3 rounded-xl border transition-all duration-200 ${
          value === 2 
            ? 'bg-pink-50 border-pink-300 text-pink-700' 
            : 'bg-white border-gray-300 hover:bg-pink-50'
        }`}>
          <input
            type="radio"
            value={2}
            checked={value === 2}
            onChange={(e) => onChange(parseInt(e.target.value))}
            className="w-4 h-4 text-pink-600 border-gray-300 focus:ring-pink-500"
          />
          <span>👩 หญิง</span>
        </label>
      </div>
      {error && (
        <p className="text-sm text-red-600 flex items-center">
          <span className="w-4 h-4 mr-1">⚠️</span>
          {error}
        </p>
      )}
    </div>
  );
};