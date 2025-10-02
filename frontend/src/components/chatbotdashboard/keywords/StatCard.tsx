import React from 'react';
import { StatCardProps } from '../../../interface/chatbot/IKeyword';

const StatCard: React.FC<StatCardProps> = ({ 
  icon: Icon, 
  title, 
  value, 
  subValue, 
  isLoading, 
  iconBg, 
  iconColor, 
  valueColor 
}) => (
  <div className="bg-white/80 dark:bg-gray-800/70 backdrop-blur-md 
                  rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 
                  p-6 transition-all duration-300 
                  hover:shadow-2xl hover:-translate-y-1 hover:border-blue-300/50 dark:hover:border-blue-400/40">
    {isLoading ? (
      <div className="animate-pulse space-y-4">
        <div className="h-5 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
        <div className="h-9 bg-gray-300 dark:bg-gray-600 rounded w-3/4"></div>
        {subValue && <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-1/3"></div>}
      </div>
    ) : (
      <>
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">{title}</p>
          <div className={`p-3 rounded-xl bg-gradient-to-tr ${iconBg} shadow-md`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
        </div>
        
        <p className={`text-3xl font-extrabold ${valueColor} truncate leading-tight`} title={String(value || '')}>
          {typeof value === 'number' ? value.toLocaleString() : (value || '-')}
        </p>
        
        {subValue && (
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-2">
            {subValue}
          </p>
        )}
      </>
    )}
  </div>
);

export default StatCard;
