import React from 'react';

const SkeletonRow: React.FC = () => (
  <tr className="border-b dark:border-gray-700 animate-pulse">
    <td className="px-6 py-4">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-8"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-32"></div>
    </td>
    <td className="px-6 py-4 text-right">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-12 ml-auto"></div>
    </td>
    <td className="px-6 py-4 text-right">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-12 ml-auto"></div>
    </td>
  </tr>
);

export default SkeletonRow;