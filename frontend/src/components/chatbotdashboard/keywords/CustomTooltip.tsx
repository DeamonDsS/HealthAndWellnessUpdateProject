// components/CustomTooltip.tsx

import React from 'react';

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
        <p className="font-medium text-gray-900 dark:text-gray-100">
          {payload[0].payload?.fullKeyword || label}
        </p>
        <p className="text-blue-600 dark:text-blue-400">
          Count: {payload[0].value?.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

export default CustomTooltip;