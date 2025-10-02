import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { useTranslation } from "react-i18next";
import {
  getChartData,
  Period,
  Metric,
} from "../../../services/chatbot/Dashboard";
import PeriodFilter from "./PeriodFilter";
import { FiAlertCircle } from "react-icons/fi";

type ChartDisplayData = { name: string; value: number };

interface AnalyticsChartProps {
  title: string;
  metric: Metric;
  dataLabel: string;
  barColor: string;
  barColorDark?: string;
}

const LoadingState: React.FC = () => {
  const { t } = useTranslation("dashboard");
  return (
    <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-sm font-medium">{t("charts.loading")}</p>
    </div>
  );
};

const ErrorState: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useTranslation("dashboard");
  return (
    <div className="h-full flex flex-col items-center justify-center text-red-500 dark:text-red-400">
      <FiAlertCircle className="w-10 h-10 mb-3" />
      <p className="text-sm font-semibold">{message}</p>
      <p className="text-xs text-gray-500 mt-1">{t("charts.error.retry")}</p>
    </div>
  );
};

const AnalyticsChart: React.FC<AnalyticsChartProps> = ({
  title,
  metric,
  dataLabel,
  barColor,
  barColorDark,
}) => {
  const { t } = useTranslation("dashboard");
  const [data, setData] = useState<ChartDisplayData[]>([]);
  const [period, setPeriod] = useState<Period>("day");
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const observer = new MutationObserver(() =>
      setIsDarkMode(document.documentElement.classList.contains("dark"))
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    setIsDarkMode(document.documentElement.classList.contains("dark"));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getChartData(metric, period);
        setData(
          response.chart_data.map((item) => ({
            name: item.time_label,
            value: item.count,
          }))
        );
        setTotalCount(response.total_count || 0);
      } catch (err) {
        setError(t("charts.error.loadFailed"));
        setData([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, metric, t]);

  const currentBarColor = isDarkMode ? barColorDark || barColor : barColor;

  const renderCustomizedLabel = (props: any) => {
    const { x, y, width, value } = props;
    if (value === 0) return null;
    return (
      <text
        x={x + width / 2}
        y={y}
        dy={-4}
        fill={isDarkMode ? "#a0aec0" : "#4a5568"}
        fontSize={11}
        textAnchor="middle"
      >
        {value}
      </text>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200/80 dark:border-gray-700/60 p-4 sm:p-6 transition-all duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3 sm:gap-0">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">
            {title}
          </h2>
          <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">
            {totalCount.toLocaleString()}
            <span className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 ml-2">
              {dataLabel}
            </span>
          </p>
        </div>
        <PeriodFilter selectedPeriod={period} onPeriodChange={setPeriod} />
      </div>
      <div className="w-full h-[300px] mt-6">
        {loading && <LoadingState />}
        {error && <ErrorState message={error} />}
        {!loading && !error && (
          <ResponsiveContainer>
            <BarChart
              data={data}
              margin={{ top: 20, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                strokeOpacity={0.2}
                className="stroke-gray-300 dark:stroke-gray-600"
              />
              <XAxis
                dataKey="name"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                className="fill-gray-500 dark:fill-gray-400"
              />
              <YAxis
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                className="fill-gray-500 dark:fill-gray-400"
              />
              <Tooltip
                cursor={{ fill: "rgba(156, 163, 175, 0.1)" }}
                contentStyle={{
                  background: "rgba(255, 255, 255, 0.8)",
                  backdropFilter: "blur(4px)",
                  border: "1px solid rgba(209, 213, 219, 0.5)",
                  borderRadius: "0.75rem",
                  boxShadow:
                    "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
                  color: "#374151",
                }}
                labelStyle={{ fontWeight: "bold" }}
              />
              <Bar
                dataKey="value"
                name={dataLabel}
                fill={currentBarColor}
                radius={[4, 4, 0, 0]}
              >
                <LabelList dataKey="value" content={renderCustomizedLabel} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default AnalyticsChart;
