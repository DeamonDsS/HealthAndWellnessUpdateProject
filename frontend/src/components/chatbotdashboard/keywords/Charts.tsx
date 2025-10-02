// components/Charts.tsx

import React from "react";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import CustomTooltip from "./CustomTooltip";
import {
  ChartData,
  PieChartData,
  TrendData,
  TrendPeriod,
  Period,
} from "../../../interface/chatbot/IKeyword";

// Chart Colors
const COLORS = [
  "#3B82F6",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#06B6D4",
  "#84CC16",
  "#F97316",
];

interface KeywordBarChartProps {
  data: ChartData[];
  loading: boolean;
  darkMode: boolean;
  period: Period;
  onPeriodChange: (period: Period) => void;
}

export const KeywordBarChart: React.FC<KeywordBarChartProps> = ({
  data,
  loading,
  darkMode,
  period,
  onPeriodChange,
}) => {
  const getChartTitle = (period: Period) => {
    switch (period) {
      case "day":
        return "Top Keywords Distribution (Last 24 Hours)";
      case "week":
        return "Top Keywords Distribution (Last 7 Days)";
      case "month":
        return "Top Keywords Distribution (Last 30 Days)";
      default:
        return "Top Keywords Distribution";
    }
  };

  return (
    <div className="xl:col-span-2 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          {getChartTitle(period)}
        </h3>

        {/* Period Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Period:
          </span>
          <div className="flex rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
            {[
              { value: "day" as Period, label: "Day" },
              { value: "week" as Period, label: "Week" },
              { value: "month" as Period, label: "Month" },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => onPeriodChange(option.value)}
                disabled={loading}
                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  period === option.value
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={darkMode ? "#374151" : "#E5E7EB"}
            />
            <XAxis
              dataKey="keyword"
              stroke={darkMode ? "#9CA3AF" : "#6B7280"}
              fontSize={12}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis stroke={darkMode ? "#9CA3AF" : "#6B7280"} fontSize={12} />
            <Tooltip
              content={<CustomTooltip />}
              labelStyle={{ color: darkMode ? "#F9FAFB" : "#111827" }}
              contentStyle={{
                backgroundColor: darkMode ? "#1F2937" : "#FFFFFF",
                border: `1px solid ${darkMode ? "#374151" : "#E5E7EB"}`,
                borderRadius: "8px",
              }}
            />
            <Bar
              dataKey="count"
              fill={darkMode ? "#3B82F6" : "#3B82F6"}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

interface KeywordPieChartProps {
  data: PieChartData[];
  loading: boolean;
  darkMode: boolean;
  period: Period;
  onPeriodChange: (period: Period) => void;
}

export const KeywordPieChart: React.FC<KeywordPieChartProps> = ({
  data,
  loading,
  darkMode,
  period,
  onPeriodChange,
}) => {
  const getChartTitle = (period: Period) => {
    switch (period) {
      case "day":
        return "Keywords Share (Last 24 Hours)";
      case "week":
        return "Keywords Share (Last 7 Days)";
      case "month":
        return "Keywords Share (Last 30 Days)";
      default:
        return "Keywords Share";
    }
  };

  return (
    <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex flex-col items-start justify-between mb-6 gap-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
          <PieChartIcon className="w-5 h-5" />
          {getChartTitle(period)}
        </h3>

        {/* Period Selector */}
        <div className="flex items-center space-x-2 self-end">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Period:
          </span>
          <div className="flex rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
            {[
              { value: "day" as Period, label: "Day" },
              { value: "week" as Period, label: "Week" },
              { value: "month" as Period, label: "Month" },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => onPeriodChange(option.value)}
                disabled={loading}
                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  period === option.value
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: any) => [value.toLocaleString(), "Count"]}
              labelStyle={{ color: darkMode ? "#F9FAFB" : "#111827" }}
              contentStyle={{
                backgroundColor: darkMode ? "#1F2937" : "#FFFFFF",
                border: `1px solid ${darkMode ? "#374151" : "#E5E7EB"}`,
                borderRadius: "8px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}

      {/* Legend */}
      {!loading && (
        <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
          {data.slice(0, 6).map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              ></div>
              <span
                className="text-gray-600 dark:text-gray-400 truncate"
                title={item.name}
              >
                {item.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface TrendChartProps {
  data: TrendData[];
  loading: boolean;
  darkMode: boolean;
  period: TrendPeriod;
  onPeriodChange: (period: TrendPeriod) => void;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  loading,
  darkMode,
  period,
  onPeriodChange,
}) => {
  const getTrendTitle = (period: string) => {
    switch (period) {
      case "day":
        return "Keywords Trend (Last 24 Hours)";
      case "week":
        return "Keywords Trend (Last 7 Days)";
      case "month":
        return "Keywords Trend (Last 30 Days)";
      default:
        return "Keywords Trend";
    }
  };

  return (
    <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6 mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h3 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-200">
          {getTrendTitle(period)}
        </h3>

        {/* Period Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Period:
          </span>
          <div className="flex rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
            {[
              { value: "day" as TrendPeriod, label: "Day" },
              { value: "week" as TrendPeriod, label: "Week" },
              { value: "month" as TrendPeriod, label: "Month" },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => onPeriodChange(option.value)}
                disabled={loading}
                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  period === option.value
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={darkMode ? "#374151" : "#E5E7EB"}
            />
            <XAxis
              dataKey={period === "day" ? "hour" : "day"}
              stroke={darkMode ? "#9CA3AF" : "#6B7280"}
              fontSize={10}
              tick={{ angle: -25 }}
              height={50}
            />
            <YAxis stroke={darkMode ? "#9CA3AF" : "#6B7280"} fontSize={10} />
            <Tooltip
              labelStyle={{ color: darkMode ? "#F9FAFB" : "#111827" }}
              contentStyle={{
                backgroundColor: darkMode ? "#1F2937" : "#FFFFFF",
                border: `1px solid ${darkMode ? "#374151" : "#E5E7EB"}`,
                borderRadius: "8px",
              }}
              formatter={(value: any, name: string) => [
                value.toLocaleString(),
                name,
              ]}
            />
            <Area
              type="monotone"
              dataKey="keywords"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.1}
              strokeWidth={2}
              name="Total Keywords"
            />
            <Area
              type="monotone"
              dataKey="unique"
              stroke="#10B981"
              fill="#10B981"
              fillOpacity={0.1}
              strokeWidth={2}
              name="Unique Keywords"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}

      {/* Legend */}
      {!loading && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 mt-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Total Keywords
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Unique Keywords
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
