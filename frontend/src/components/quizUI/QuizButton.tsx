// file: components/quizUI/QuizButton.tsx

import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
}

export const QuizButton: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variantClasses = {
    primary: `
      bg-emerald-600 hover:bg-emerald-700 text-white focus:ring-emerald-500 shadow-md hover:shadow-lg
      dark:bg-emerald-500 dark:hover:bg-emerald-600 dark:focus:ring-emerald-400
    `,
    secondary: `
      bg-gray-100 hover:bg-gray-200 text-gray-900 focus:ring-gray-500 border border-gray-300
      dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 dark:border-gray-600 dark:focus:ring-gray-400
    `,
    danger: `
      bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 shadow-md hover:shadow-lg
      dark:bg-red-500 dark:hover:bg-red-600 dark:focus:ring-red-400
    `,
    ghost: `
      bg-transparent hover:bg-gray-100 text-gray-700 focus:ring-gray-500
      dark:hover:bg-gray-700 dark:text-gray-300 dark:focus:ring-gray-400
    `
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
      {children}
    </button>
  );
};
