// components/Header.tsx

import React from 'react';
import { Users, RefreshCw, Sun, Moon, Wifi, WifiOff } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  loading: boolean;
}

const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleTheme,
  onRefresh,
  isRefreshing,
  loading
}) => {
  const isOnline = navigator.onLine;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-1">
          Keyword Analytics
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-base flex items-center">
          <Users className="w-5 h-5 mr-2" />
          Dashboard / Keyword Analytics
        </p>
      </div>
      
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Connection Status Indicator */}
        {isOnline ? (
          <div className="flex items-center gap-2 px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-sm">
            <Wifi className="w-4 h-4" />
            Online
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
            <WifiOff className="w-4 h-4" />
            Offline
          </div>
        )}
        
        <button 
          onClick={onToggleTheme} 
          className="p-3 rounded-xl bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-lg border border-gray-200 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 transition-colors text-gray-800 dark:text-gray-200"
          aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        
        <button 
          onClick={onRefresh} 
          disabled={isRefreshing || loading} 
          className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl shadow-lg disabled:opacity-60 hover:from-blue-600 hover:to-indigo-700 transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default Header;