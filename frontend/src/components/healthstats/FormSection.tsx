import React, { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface FormSectionProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  bgColor: string;
  iconColor: string;
  children: ReactNode;
  isCollapsible?: boolean;
  isExpanded?: boolean;
  onToggle?: () => void;
}

export const FormSection: React.FC<FormSectionProps> = ({
  title,
  icon: Icon,
  bgColor,
  iconColor,
  children,
  isCollapsible = false,
  isExpanded = true,
  onToggle
}) => {
  return (
    <div className={`${bgColor} rounded-2xl p-6 transition-all duration-300`}>
      <div 
        className={`flex items-center justify-between mb-4 ${isCollapsible ? 'cursor-pointer' : ''}`}
        onClick={isCollapsible ? onToggle : undefined}
      >
        <h3 className="text-lg font-semibold text-gray-800 flex items-center">
          <Icon className={`w-5 h-5 mr-2 ${iconColor}`} />
          {title}
        </h3>
        {isCollapsible && (
          <ChevronDown 
            className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${
              isExpanded ? 'rotate-180' : ''
            }`} 
          />
        )}
      </div>
      
      <div className={`transition-all duration-300 overflow-hidden ${
        isExpanded ? 'opacity-100 max-h-none' : 'opacity-0 max-h-0'
      }`}>
        {children}
      </div>
    </div>
  );
};