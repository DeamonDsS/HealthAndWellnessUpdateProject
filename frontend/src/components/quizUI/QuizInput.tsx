// file: components/quizUI/QuizInput.tsx (Revised for consistency)

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const QuizInput: React.FC<InputProps> = ({
  label,
  error,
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
      <input
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200 ${error ? 'border-red-500' : ''} ${className}
                   dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 
                   dark:focus:ring-emerald-400 dark:focus:border-emerald-400
                   ${error ? 'dark:border-red-500' : ''}`}
        {...props}
      />
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};
