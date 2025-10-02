import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { IEvaluationResultResponse } from '../../../interface/chatbot/IModelManagement';

interface ResultChartViewProps {
  data: IEvaluationResultResponse[];
  darkMode: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-4 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
        <p className="font-bold text-gray-900 dark:text-gray-100 mb-2">{`Q${label}: ${payload[0].payload.QuestionText.substring(0, 50)}...`}</p>
        <p style={{ color: payload[0].color }}>
          {`${payload[0].name}: ${payload[0].value.toFixed(2)}s`}
        </p>
        <p style={{ color: payload[1].color }}>
          {`${payload[1].name}: ${payload[1].value}/100`}
        </p>
      </div>
    );
  }
  return null;
};

const ResultChartView: React.FC<ResultChartViewProps> = ({ data, darkMode }) => {
  const chartData = data.map((item, index) => ({
    ...item,
    questionLabel: `${index + 1}`,
  }));

  return (
    <div className="w-full h-[450px] p-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 5, right: 20, left: -10, bottom: 40 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#E5E7EB'} />
          <XAxis 
            dataKey="questionLabel" 
            label={{ value: 'Question Number', position: 'insideBottom', offset: -25 }}
            stroke={darkMode ? '#9CA3AF' : '#6B7280'}
          />
          {/* ===== 👇 จุดที่แก้ไข 👇 ===== */}
          <YAxis 
            yAxisId="left" 
            orientation="left" 
            stroke="#3B82F6" 
            label={{ 
              value: 'Response Time (s)', 
              angle: -90, 
              position: 'insideLeft',
              dx: -10 // เพิ่ม dx เพื่อขยับข้อความไปทางซ้าย
            }} 
          />
          <YAxis yAxisId="right" orientation="right" stroke="#10B981" label={{ value: 'Score', angle: -90, position: 'insideRight' }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: '20px' }} />
          <Bar yAxisId="left" dataKey="ResponseTime" name="Response Time" fill="#3B82F6" barSize={20} />
          <Line yAxisId="right" type="monotone" dataKey="Score" name="Score" stroke="#10B981" strokeWidth={2} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ResultChartView;
