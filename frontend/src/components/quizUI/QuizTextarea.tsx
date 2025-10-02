// file: components/quizUI/QuizTextarea.tsx

import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const QuizTextarea: React.FC<TextareaProps> = ({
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
      <textarea
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200 resize-none ${error ? 'border-red-500' : ''} ${className}
                   dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400
                   dark:focus:ring-emerald-400 dark:focus:border-emerald-400
                   ${error ? 'dark:border-red-500' : ''}`}
        rows={4} // เพิ่ม default rows เพื่อให้มีขนาดเริ่มต้นที่เหมาะสม
        {...props}
      />
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};
