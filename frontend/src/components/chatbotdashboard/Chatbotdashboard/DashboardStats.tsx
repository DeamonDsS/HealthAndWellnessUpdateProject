import React, { useState, useEffect } from 'react';
import { Users, Activity, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardStatsData } from '../../../interface/chatbot/dashboard';
import { getDashboardStats } from '../../../services/chatbot/Dashboard';

const DashboardStats: React.FC = () => {
  const { t } = useTranslation('dashboard');
  const [stats, setStats] = useState<DashboardStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setStats(await getDashboardStats());
      } catch (err) {
        setError(err instanceof Error ? err.message : t('stats.unknownError'));
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [t]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[...Array(3)].map((_, index) => (
          <div key={index} className="bg-gray-200 dark:bg-gray-700 rounded-xl p-6 animate-pulse h-[120px]"></div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-6 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300 rounded-xl border border-red-200 dark:border-red-800">
        <div className="flex items-center justify-center gap-2">
          <AlertCircle className="w-6 h-6" />
          <span className="font-semibold">{t('stats.error')}: {error}</span>
        </div>
      </div>
    );
  }

  const displayStats = stats || { total_users_online: 0, total_users: 0, chatbot_status: 'offline' };

  const statsCards = [
    { titleKey: 'stats.onlineUsers', value: displayStats.total_users_online, icon: Users, bgColor: 'bg-gradient-to-br from-emerald-400 to-green-600' },
    { titleKey: 'stats.totalUsers', value: displayStats.total_users, icon: Users, bgColor: 'bg-gradient-to-br from-blue-400 to-indigo-600' },
    { titleKey: 'stats.chatbotStatus', value: displayStats.chatbot_status, icon: Activity, bgColor: displayStats.chatbot_status.toLowerCase() === 'online' ? 'bg-gradient-to-br from-pink-500 to-red-500' : 'bg-gradient-to-br from-gray-500 to-gray-700' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      {statsCards.map((stat, index) => {
        const IconComponent = stat.icon;
        const isOnline = stat.titleKey === 'stats.chatbotStatus' && String(stat.value).toLowerCase() === 'online';
        const displayValue = stat.titleKey === 'stats.chatbotStatus' ? t(`stats.statusValues.${String(stat.value).toLowerCase()}`) : stat.value;

        return (
          <div key={index} className={`${stat.bgColor} rounded-xl shadow-lg p-6 flex flex-col justify-between h-[120px]`}>
            <div className="flex items-start justify-between">
              <IconComponent className="w-7 h-7 text-white/80" />
              <div className={`w-3 h-3 rounded-full bg-white/90 ${isOnline ? 'animate-pulse' : ''}`}></div>
            </div>
            <div>
              <p className="text-sm text-white/80 font-medium">{t(stat.titleKey)}</p>
              <p className="text-3xl font-bold text-white capitalize">{displayValue}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DashboardStats;
