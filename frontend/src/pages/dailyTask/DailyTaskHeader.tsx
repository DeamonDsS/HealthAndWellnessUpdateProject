// src/components/dailytask/DailyTaskHeader.tsx
import React from 'react';
import { Trophy } from 'lucide-react';

interface DailyTaskHeaderProps {
  userPoints: number;
  onOpenQuests: () => void;
}

const DailyTaskHeader: React.FC<DailyTaskHeaderProps> = ({ userPoints, onOpenQuests }) => {
  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left Side: Title */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            ภารกิจประจำวัน
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            ติดตามความคืบหน้าและทำภารกิจให้สำเร็จ
          </p>
        </div>

        {/* Right Side: Points and Button */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-purple-100 dark:bg-purple-900/50 px-3 py-1 rounded-full">
            <Trophy className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span className="text-sm font-semibold text-purple-600 dark:text-purple-300">
              {userPoints} pts
            </span>
          </div>
          <button
            onClick={onOpenQuests}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Weekly Quests
          </button>
        </div>
      </div>
    </header>
  );
};

export default DailyTaskHeader;
