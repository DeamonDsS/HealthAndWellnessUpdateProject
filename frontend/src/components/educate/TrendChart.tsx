import React from 'react';
import {

  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';


export interface TrendData {
  label: string; 
  views: number;
  date: string;
}

export type TrendPeriod = 'day' | 'week' | 'month' | 'year';
interface TrendChartProps {
  data: TrendData[];
  period: TrendPeriod;
  height?: number;
}


export const formatViewsCount = (count: number): string => {
  if (count >= 1000000) {
    return (count / 1000000).toFixed(1) + 'M';
  } else if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'K';
  }
  return count.toString();
};


const TrendChart: React.FC<TrendChartProps> = ({ 
  data, 
  period, 
  height = 300 
}) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">
            {label}
          </p>
          <p className="text-sm text-blue-600 dark:text-blue-400">
            Views: {payload[0].value.toLocaleString()}
          </p>
        </div>
      );
    }
    return null;
  };

  const formatYAxisTick = (value: number) => {
    return formatViewsCount(value);
  };

  const getStrokeWidth = () => {
    switch (period) {
      case 'day':
        return 2;
      case 'week':
        return 2.5;
      case 'month':
        return 2;
      case 'year':
        return 3;
      default:
        return 2;
    }
  };

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{
            top: 10,
            right: 30,
            left: 0,
            bottom: 0,
          }}
        >
          <defs>
            <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.05}/>
            </linearGradient>
          </defs>
          <CartesianGrid 
            strokeDasharray="3 3" 
            className="stroke-gray-200 dark:stroke-gray-700"
            opacity={0.5}
          />
          <XAxis 
            dataKey="label"
            className="text-xs text-gray-500 dark:text-gray-400"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            className="text-xs text-gray-500 dark:text-gray-400"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12 }}
            tickFormatter={formatYAxisTick}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="views"
            stroke="#3B82F6"
            strokeWidth={getStrokeWidth()}
            fill="url(#colorViews)"
            dot={{ 
              fill: '#3B82F6', 
              strokeWidth: 2, 
              stroke: '#ffffff',
              r: period === 'year' ? 4 : 3
            }}
            activeDot={{ 
              r: 5, 
              fill: '#3B82F6',
              stroke: '#ffffff',
              strokeWidth: 2
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;