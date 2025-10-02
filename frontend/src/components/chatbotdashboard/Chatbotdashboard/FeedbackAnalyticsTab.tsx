// FeedbackAnalyticsTab.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { ThumbsUp, ThumbsDown, Percent, MessageSquareWarning, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getFeedbackAnalytics } from '../../../services/chatbot/ModelManagementService';
import FeedbackPieChart from './FeedbackPieChart';
import TopDislikedTable from './TopDislikedTable';
import { IFeedbackAnalyticsResponse } from '../../../interface/chatbot/IModelManagement';

type Period = 'day' | 'week' | 'month';

const StatCard = ({ title, value, subtext, icon: Icon, colorClass }: { title: string, value: string, subtext?: string, icon: React.ElementType, colorClass: string }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
        <p className={`text-3xl font-bold mt-1 ${colorClass}`}>{value}</p>
        {subtext && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{subtext}</p>}
      </div>
      <div className={`p-3 rounded-full ${colorClass.replace('text-', 'bg-').replace('600', '100')} dark:${colorClass.replace('text-', 'bg-').replace('400', '900/30')}`}>
        <Icon className={`w-6 h-6 ${colorClass}`} />
      </div>
    </div>
  </div>
);

const FeedbackAnalyticsTab: React.FC = () => {
  const { t } = useTranslation("feedback");
  const [data, setData] = useState<IFeedbackAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('day');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getFeedbackAnalytics(period);
      const sanitizedResponse = {
        ...response,
        top_disliked: response.top_disliked || [],
      };
      setData(sanitizedResponse);
    } catch (error) {
      console.error("Failed to load feedback data", error);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center p-20">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <span className="ml-4 text-lg">{t('loading_data')}</span>
      </div>
    );
  }

  if (!data) {
    return <div className="text-center p-10 text-red-500">{t('error_loading_data')}</div>;
  }

  const totalFeedback = data.summary.likes + data.summary.dislikes;
  const satisfactionRate = totalFeedback > 0 ? ((data.summary.likes / totalFeedback) * 100) : 0;

  const periodTranslations: { [key in Period]: string } = {
    day: t('period_day'),
    week: t('period_week'),
    month: t('period_month'),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title={t('satisfaction_rate_title')}
          value={`${satisfactionRate.toFixed(1)}%`}
          subtext={t('ratings_subtext', { count: totalFeedback.toLocaleString() })}
          icon={Percent}
          colorClass="text-green-600 dark:text-green-400"
        />
        <StatCard 
          title={t('total_likes_title')}
          value={data.summary.likes.toLocaleString()}
          icon={ThumbsUp}
          colorClass="text-blue-600 dark:text-blue-400"
        />
        <StatCard 
          title={t('total_dislikes_title')}
          value={data.summary.dislikes.toLocaleString()}
          icon={ThumbsDown}
          colorClass="text-red-600 dark:text-red-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
                {/* ⭐️ [แก้ไข] ปรับ Layout ของ Header ให้เป็น Responsive ⭐️ */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <h3 className="text-lg font-semibold whitespace-nowrap">{t('analysis_title')}</h3>
                    <div className="w-full sm:w-auto flex items-center rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
                        {(['day', 'week', 'month'] as Period[]).map(p => (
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
                <FeedbackPieChart data={data.summary} />
            </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <MessageSquareWarning className="text-red-500" />
            {t('most_disliked_title')}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {t('most_disliked_description')}
          </p>
          <TopDislikedTable data={data.top_disliked} />
        </div>
      </div>
    </div>
  );
};

export default FeedbackAnalyticsTab;
