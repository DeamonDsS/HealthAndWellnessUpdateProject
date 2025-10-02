import React from 'react';
import { Hash, Users, TrendingUp } from 'lucide-react';
import StatCard from './StatCard';
import { KeywordAnalyticsData } from '../../../interface/chatbot/IKeyword';

interface StatsSectionProps {
  data: KeywordAnalyticsData | null;
  loading: boolean;
}

const StatsSection: React.FC<StatsSectionProps> = ({ data, loading }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <StatCard 
        icon={Hash} 
        title="Total Keywords" 
        value={data?.total_keywords} 
        isLoading={loading}
        iconBg="from-blue-200/70 to-blue-400/30 dark:from-blue-900/40 dark:to-blue-700/30"
        iconColor="text-blue-600 dark:text-blue-300"
        valueColor="text-blue-600 dark:text-blue-400"
      />
      <StatCard 
        icon={Users} 
        title="Unique Keywords" 
        value={data?.unique_keywords}
        isLoading={loading}
        iconBg="from-green-200/70 to-green-400/30 dark:from-green-900/40 dark:to-green-700/30"
        iconColor="text-green-600 dark:text-green-300"
        valueColor="text-green-600 dark:text-green-400"
      />
      <StatCard 
        icon={TrendingUp} 
        title="Top Keyword" 
        value={data?.top_keywords?.[0]?.keyword}
        subValue={data?.top_keywords?.[0] ? `${data.top_keywords[0].count.toLocaleString()} times` : undefined}
        isLoading={loading}
        iconBg="from-purple-200/70 to-purple-400/30 dark:from-purple-900/40 dark:to-purple-700/30"
        iconColor="text-purple-600 dark:text-purple-300"
        valueColor="text-purple-600 dark:text-purple-400"
      />
    </div>
  );
};

export default StatsSection;
