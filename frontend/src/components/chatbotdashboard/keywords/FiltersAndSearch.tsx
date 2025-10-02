// components/FiltersAndSearch.tsx

import React from 'react';
import { Search, Download } from 'lucide-react';
import { Period } from '../../../interface/chatbot/IKeyword';

interface FiltersAndSearchProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  period: Period;
  setPeriod: (period: Period) => void;
  loading: boolean;
  onExport: () => void;
  isExporting: boolean;
  hasData: boolean;
}

const FiltersAndSearch: React.FC<FiltersAndSearchProps> = ({
  searchTerm,
  setSearchTerm,
  period,
  setPeriod,
  loading,
  onExport,
  isExporting,
  hasData
}) => (
  <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 mb-6">
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search keywords..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 bg-white/50 dark:bg-gray-700/50 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
          disabled={loading}
        />
      </div>
      <div className="flex space-x-3">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
          className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700/50 focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100"
          disabled={loading}
        >
          <option value="day">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
        <button 
          onClick={onExport}
          disabled={isExporting || loading || !hasData}
          className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-md"
        >
          <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
          <span>{isExporting ? 'Exporting...' : 'Export Data'}</span>
        </button>
      </div>
    </div>
  </div>
);

export default FiltersAndSearch;