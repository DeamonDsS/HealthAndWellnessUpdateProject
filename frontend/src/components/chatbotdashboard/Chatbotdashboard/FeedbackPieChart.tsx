// FeedbackPieChart.tsx

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';
import { IFeedbackSummary } from '../../../interface/chatbot/IModelManagement';

interface FeedbackPieChartProps {
  data: IFeedbackSummary;
}

const COLORS = {
  likes: '#10B981', // Green
  dislikes: '#EF4444', // Red
  not_rated: '#6B7280', // Gray
};

const FeedbackPieChart: React.FC<FeedbackPieChartProps> = ({ data }) => {
  const { t } = useTranslation("feedback");

  const chartData = [
    { name: t('pie_chart_likes'), value: data.likes, color: COLORS.likes },
    { name: t('pie_chart_dislikes'), value: data.dislikes, color: COLORS.dislikes },
    { name: t('pie_chart_not_rated'), value: data.not_rated, color: COLORS.not_rated },
  ].filter(item => item.value > 0);

  const total = data.likes + data.dislikes;
  const likePercentage = total > 0 ? ((data.likes / total) * 100).toFixed(1) : '0.0';

  return (
    // ⭐️ [แก้ไข] ปรับความสูงของ Container ให้เป็น Responsive ⭐️
    <div className="w-full h-72 sm:h-80 relative flex flex-col items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip
            formatter={(value: number, name: string) => [`${value.toLocaleString()} (${((value / (total + data.not_rated)) * 100).toFixed(1)}%)`, name]}
          />
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={50} // ปรับขนาดรูตรงกลาง
            outerRadius={70} // ปรับขนาดวง
            fill="#8884d8"
            paddingAngle={5}
            dataKey="value"
            labelLine={false}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Legend
            iconType="circle"
            formatter={(value, entry) => <span style={{ color: entry.color }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        {/* ⭐️ [แก้ไข] ปรับขนาดตัวอักษรให้เป็น Responsive ⭐️ */}
        <p className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{likePercentage}%</p>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{t('pie_chart_satisfaction')}</p>
      </div>
    </div>
  );
};

export default FeedbackPieChart;
