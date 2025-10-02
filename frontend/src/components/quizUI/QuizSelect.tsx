// file: components/quizUI/QuizSelect.tsx

import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label:string }[];
}

export const QuizSelect: React.FC<SelectProps> = ({
  label,
  error,
  options,
  className = '',
  ...props
}) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
      )}
      <select
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200 bg-white ${error ? 'border-red-500' : ''} ${className}
                   dark:bg-gray-700 dark:border-gray-600 dark:text-white
                   dark:focus:ring-emerald-400 dark:focus:border-emerald-400
                   ${error ? 'dark:border-red-500' : ''}`}
        {...props}
      >
        {options.map((option) => (
          // เพิ่มสไตล์ให้ option สำหรับบางเบราว์เซอร์ที่รองรับ
          <option 
            key={option.value} 
            value={option.value} 
            className="dark:bg-gray-700 dark:text-white"
          >
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};
