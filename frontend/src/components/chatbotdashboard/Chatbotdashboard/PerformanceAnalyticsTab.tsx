// PerformanceAnalyticsTab.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { Clock, BarChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getPerformanceAnalytics } from '../../../services/chatbot/ModelManagementService'; 
import { IPerformanceAnalyticsResponse } from './../../../interface/chatbot/IModelManagement';
import SlowestQuestionsTable from './SlowestQuestionsTable';
import { useTheme } from '../../../ThemeProvider';
import PerformanceTrendChart from './PerformanceTrendChart';

type Period = 'day' | 'week' | 'month' | 'year';

const StatCard = ({ title, value, icon: Icon }: { title: string, value: string, icon: React.ElementType }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">{value}</p>
      </div>
      <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full">
        <Icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
      </div>
    </div>
  </div>
);

const PerformanceAnalyticsTab: React.FC = () => {
  const { t } = useTranslation("performance");
  const [data, setData] = useState<IPerformanceAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('day');
  const { theme } = useTheme();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getPerformanceAnalytics(period);
      setData(response);
    } catch (error) {
      console.error("Failed to load performance data", error);
      setData(null); 
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return <div className="text-center p-10">{t('loading_data')}</div>;
  }

  if (!data) {
    return <div className="text-center p-10 text-red-500">{t('error_loading_data')}</div>;
  }

  const periodTranslations: { [key in Period]: string } = {
    day: t('period_day'),
    week: t('period_week'),
    month: t('period_month'),
    year: t('period_year'),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title={t('avg_response_time_title')} 
          value={`${data.avg_response_time.toFixed(2)}s`} 
          icon={Clock} 
        />
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
        {/* ⭐️ [แก้ไข] ปรับ Layout ของ Header ให้เป็น Responsive ⭐️ */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 whitespace-nowrap">
            <BarChart /> {t('response_time_trend_title')}
          </h3>
          <div className="w-full sm:w-auto flex items-center rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
            {(['day', 'week', 'month', 'year'] as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`w-full sm:w-auto px-3 py-1.5 text-sm rounded-md transition-colors duration-200 ${
                  period === p 
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {periodTranslations[p]}
              </button>
            ))}
          </div>
        </div>
        <PerformanceTrendChart data={data?.response_time_trend ?? []} darkMode={theme === 'dark'} />
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">{t('slowest_questions_title')}</h3>
        <SlowestQuestionsTable data={data?.slowest_questions ?? []} />
      </div>
    </div>
  );
};

export default PerformanceAnalyticsTab;
