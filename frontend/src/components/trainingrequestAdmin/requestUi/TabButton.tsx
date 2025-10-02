// file: TabButton.tsx

import React from "react";
import { motion } from "framer-motion";

interface TabButtonProps {
  label: string;
  // **FIX:** เปลี่ยน Type ของ icon
  icon: React.ReactNode; 
  isActive: boolean;
  onClick: () => void;
  count?: number;
}

export const TabButton: React.FC<TabButtonProps> = ({ label, icon, isActive, onClick, count }) => {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-2 px-4 sm:px-6 py-4 font-semibold transition-colors whitespace-nowrap text-sm
        ${isActive
          ? "text-blue-600 dark:text-blue-400"
          : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
        }
      `}
    >
      {icon} {/* ตอนนี้ icon เป็น JSX ที่ถูกต้องแล้ว */}
      <span>{label}</span>
      {count !== undefined && count > 0 && (
        <span className="ml-1 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-200 text-xs font-bold px-2 py-0.5 rounded-full">
          {count}
        </span>
      )}
      {isActive && (
        <motion.div
          layoutId="activeTabIndicator"
          className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"
        />
      )}
    </button>
  );
};
