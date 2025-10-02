// PerformanceTrendChart.tsx

import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';
import { IPerformanceTrendPoint } from '../../../interface/chatbot/IModelManagement';

interface PerformanceTrendChartProps {
  data: IPerformanceTrendPoint[];
  darkMode: boolean;
}

const PerformanceTrendChart: React.FC<PerformanceTrendChartProps> = ({ data, darkMode }) => {
  const { t } = useTranslation("performance");

  return (
    // ⭐️ [แก้ไข] ปรับความสูงของ Container ให้เป็น Responsive ⭐️
    <div className="w-full h-72 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#E5E7EB'} />
          
          {/* ⭐️ [แก้ไข] ปรับแกน X ให้แสดงข้อความไม่ซ้อนกันบนมือถือ ⭐️ */}
          <XAxis 
            dataKey="time_label" 
            stroke={darkMode ? '#9CA3AF' : '#6B7280'} 
            fontSize={10}
            interval="preserveStartEnd" // แสดงจุดเริ่มต้นและสิ้นสุดเสมอ
            minTickGap={30} // ระยะห่างขั้นต่ำระหว่าง Tick
          />
          
          <YAxis 
            stroke={darkMode ? '#9CA3AF' : '#6B7280'} 
            fontSize={10} 
            label={{ value: t('chart_y_axis_label'), angle: -90, position: 'insideLeft', fill: darkMode ? '#9CA3AF' : '#6B7280' }} 
          />
          <Tooltip
            contentStyle={{
              backgroundColor: darkMode ? '#1F2937' : '#FFFFFF',
              border: `1px solid ${darkMode ? '#374151' : '#E5E7EB'}`,
              borderRadius: '8px'
            }}
            formatter={(value: number) => [`${value.toFixed(2)}s`, t('chart_tooltip_label')]}
          />
          <Legend verticalAlign="top" height={36}/>
          <Area 
            type="monotone" 
            dataKey="avg_time" 
            name={t('chart_legend_label')} 
            stroke="#8884d8" 
            fill="#8884d8" 
            fillOpacity={0.3} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PerformanceTrendChart;
