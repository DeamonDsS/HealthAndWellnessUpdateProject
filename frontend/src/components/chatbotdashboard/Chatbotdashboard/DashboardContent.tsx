// src/components/chatbotdashboard/Chatbotdashboard/DashboardContent.tsx

import React from 'react';
import { useTranslation } from 'react-i18next';
import DashboardStats from './DashboardStats';
import AnalyticsChart from './AnalyticsChart';
import MetricsCards from './MetricCards';

const DashboardContent: React.FC = () => {
  const { t } = useTranslation('dashboard');

  return (
    // ลบ Header เดิมออกไป เหลือแต่ content ล้วนๆ
    <div className="space-y-6">
      <DashboardStats />
      <MetricsCards />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <AnalyticsChart 
          title={t('charts.activeUsers.title')}
          metric="active_users" 
          dataLabel={t('charts.activeUsers.dataLabel')}
          barColor="#8884d8"
        />
        <AnalyticsChart 
          title={t('charts.totalSessions.title')}
          metric="total_sessions"
          dataLabel={t('charts.totalSessions.dataLabel')}
          barColor="#82ca9d"
        />
      </div>
    </div>
  );
};

export default DashboardContent;
