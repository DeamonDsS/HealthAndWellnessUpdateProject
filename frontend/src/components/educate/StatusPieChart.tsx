import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useTranslation } from 'react-i18next';

interface StatusData {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

interface StatusPieChartProps {
  data: { [key: string]: number };
  totalArticles: number;
  height?: number;
}

const STATUS_COLORS: { [key: string]: string } = {
  'Draft': '#94A3B8',
  'Review': '#F59E0B',
  'Published': '#10B981',
  'Rejected': '#EF4444',
  'Archived': '#6B7280',
  'Pending Edit': '#8B5CF6',
  'Other': '#64748B'
};

const StatusPieChart: React.FC<StatusPieChartProps> = ({ 
  data, 
  totalArticles, 
  height = 300 
}) => {
  const { t } = useTranslation(['minimal_dashboard', 'db_content']);

  const chartData: StatusData[] = Object.entries(data).map(([status, count]) => {
    const statusKey = `db_content:status_${status.toLowerCase().replace(/ /g, '_')}`;
    const translatedName = t(statusKey, status); 

    return {
      name: translatedName,
      value: count,
      color: STATUS_COLORS[status] || STATUS_COLORS['Other'],
      percentage: totalArticles > 0 ? (count / totalArticles) * 100 : 0
    };
  }).filter(item => item.value > 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">
            {data.name}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t('tooltip_count', { count: data.value.toLocaleString() })}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t('tooltip_percentage', { percentage: data.percentage.toFixed(1) })}
          </p>
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <p className="text-sm text-gray-500 dark:text-gray-400">{t('no_status_data')}</p>
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height: height + 80 }}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            nameKey="name" 
          >
            {chartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color}
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      
      <div className="flex flex-wrap justify-center gap-4 mt-2">
        {chartData.map((entry, index) => (
          <div key={index} className="flex items-center space-x-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {entry.name} ({entry.percentage.toFixed(1)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatusPieChart;
