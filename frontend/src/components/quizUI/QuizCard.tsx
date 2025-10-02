// file: components/quizUI/QuizCard.tsx

import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const QuizCard: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div 
      className={`
        bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/20 
        dark:bg-gray-800/80 dark:border-gray-700/50 dark:shadow-2xl
        ${className}
      `}
    >
      {children}
    </div>
  );
};

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, className = '' }) => {
  return (
    <div className={`px-6 py-4 border-b border-gray-100 dark:border-gray-700 ${className}`}>
      {children}
    </div>
  );
};

interface CardContentProps {
  children: React.ReactNode;
  className?: string;
}

export const CardContent: React.FC<CardContentProps> = ({ children, className = '' }) => {
  return (
    <div className={`px-6 py-4 ${className}`}>
      {children}
    </div>
  );
};
