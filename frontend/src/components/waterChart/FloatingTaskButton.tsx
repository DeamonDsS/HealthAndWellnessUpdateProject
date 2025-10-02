// src/components/pub/FloatingTaskButton.tsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const FloatingTaskButton: React.FC = () => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/health/task&quest');
  };

  return (
    <button
      onClick={handleClick}
      // ✨✨✨ START: แก้ไขตำแหน่งตรงนี้ ✨✨✨
      className="fixed top-24 right-6 z-50 flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-full shadow-lg hover:scale-110 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800 transition-all duration-300 ease-in-out group"
      // ✨✨✨ END: แก้ไขตำแหน่งตรงนี้ ✨✨✨
      aria-label="Go to Tasks and Quests"
    >
      <ShieldCheck className="w-8 h-8 transition-transform duration-300 group-hover:rotate-12" />
      
      {/* Tooltip จะปรับตำแหน่งตามปุ่มโดยอัตโนมัติ */}
      <span className="absolute bottom-1/2 transform translate-y-1/2 -translate-x-full -left-2 w-auto min-w-max px-3 py-2 bg-gray-800 text-white text-sm rounded-md shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
        Tasks & Quests
      </span>
    </button>
  );
};

export default FloatingTaskButton;
