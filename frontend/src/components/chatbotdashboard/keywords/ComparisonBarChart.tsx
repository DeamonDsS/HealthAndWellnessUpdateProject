// components/chatbotdashboard/keywords/ComparisonBarChart.tsx

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Globe, MessageSquare } from "lucide-react";
import { ComparisonRow } from "./UnifiedComparisonTable";
import { useTranslation } from "react-i18next";

interface ComparisonBarChartProps {
  data: Omit<ComparisonRow, "rank">[]; // รับข้อมูลดิบก่อนแบ่งหน้า
  loading: boolean;
  darkMode: boolean;
}

const ComparisonBarChart: React.FC<ComparisonBarChartProps> = ({
  data,
  loading,
  darkMode,
}) => {
  const { t } = useTranslation("keywordDashboard");
  const chartData = data.slice(0, 10);

  if (loading) {
    return (
      <div className="h-80 flex items-center justify-center bg-white/70 dark:bg-gray-800/70 rounded-2xl shadow-xl mb-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6 mb-8">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-6">
        {t("compare_chart_title")}
      </h3>
      <div className="w-full h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 5, right: 5, left: -15, bottom: 50 }} // เพิ่ม bottom margin
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={darkMode ? "#374151" : "#E5E7EB"}
            />
            <XAxis
              dataKey="keyword"
              stroke={darkMode ? "#9CA3AF" : "#6B7280"}
              fontSize={10}
              angle={-45} // ปรับมุม
              textAnchor="end"
              interval={0} // แสดงทุก label
            />
            <YAxis stroke={darkMode ? "#9CA3AF" : "#6B7280"} fontSize={10} />
            <Tooltip
              cursor={{
                fill: darkMode
                  ? "rgba(156, 163, 175, 0.1)"
                  : "rgba(229, 231, 235, 0.5)",
              }}
              contentStyle={{
                backgroundColor: darkMode ? "#1F2937" : "#FFFFFF",
                border: `1px solid ${darkMode ? "#374151" : "#E5E7EB"}`,
                borderRadius: "8px",
              }}
            />
            <Legend
              formatter={(value) => {
                const isWeb = value === "webCount";
                return (
                  <span className="text-gray-700 dark:text-gray-300 flex items-center text-xs">
                    {isWeb ? (
                      <Globe className="w-3 h-3 mr-1.5 text-blue-500" />
                    ) : (
                      <MessageSquare className="w-3 h-3 mr-1.5 text-green-500" />
                    )}
                    {isWeb ? t("tab_web") : t("tab_line")}
                  </span>
                );
              }}
              wrapperStyle={{ paddingTop: "40px" }} // เพิ่ม padding ด้านบน
            />
            <Bar
              dataKey="webCount"
              name="webCount"
              fill="#3B82F6"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="lineCount"
              name="lineCount"
              fill="#10B981"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ComparisonBarChart;
