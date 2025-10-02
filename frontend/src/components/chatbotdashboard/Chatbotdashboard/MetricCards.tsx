import React, { useState, useEffect } from "react";
import { MessageSquare, Clock, AlertCircle } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  LabelList,
} from "recharts";
import { useTranslation } from "react-i18next";
import { getMetricsData, Period } from "../../../services/chatbot/Dashboard";
import { MetricsData } from "../../../interface/chatbot/dashboard";
import PeriodFilter from "./PeriodFilter";

const BAR_COLORS = ["#a5b4fc", "#818cf8", "#6366f1", "#4f46e5", "#4338ca"];

const MetricsCards: React.FC = () => {
  const { t } = useTranslation("dashboard");
  const [selectedPeriod, setSelectedPeriod] = useState<Period>("day");
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        setError(null);
        setMetrics(await getMetricsData(selectedPeriod));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t("metrics.unknownError")
        );
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, [selectedPeriod, t]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, index) => (
          <div
            key={index}
            className="bg-gray-200 dark:bg-gray-700 rounded-xl p-6 animate-pulse h-[220px]"
          ></div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300 p-6 rounded-xl flex items-center gap-4 col-span-full">
        <AlertCircle className="w-8 h-8" />
        <div>
          <p className="font-bold">{t("metrics.errorTitle")}</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const displayData = metrics || {
    top_keywords: [],
    unanswered_questions: 0,
    avg_response_time: 0,
  };
  const topKeywords = (displayData.top_keywords || []).slice(0, 5);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg p-6 text-white flex flex-col h-[220px]">
        <div className="absolute top-4 right-4 z-10">
          <PeriodFilter
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
          />
        </div>
        <h3 className="font-bold text-white mb-2">
          {t("metrics.topKeywords.title")}
        </h3>
        <div className="flex-grow w-full">
          {topKeywords.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topKeywords}
                margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="white"
                  strokeOpacity={0.1}
                />
                <XAxis
                  dataKey="keyword"
                  stroke="white"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#E0E7FF" }}
                />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: "rgba(255, 255, 255, 0.1)" }}
                  contentStyle={{
                    background: "rgba(30, 41, 59, 0.7)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    borderRadius: "0.5rem",
                    color: "#FFFFFF",
                  }}
                />
                <Bar
                  dataKey="count"
                  name={t("metrics.topKeywords.countLabel")}
                  radius={[4, 4, 0, 0]}
                >
                  {topKeywords.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={BAR_COLORS[index % BAR_COLORS.length]}
                    />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="top"
                    fill="#FFFFFF"
                    fontSize={12}
                    fontWeight="bold"
                    offset={5}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-white/70 text-sm">
                {t("metrics.topKeywords.noData", {
                  period: t(`periods.${selectedPeriod}`),
                })}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="relative bg-gradient-to-br from-orange-400 to-red-500 rounded-xl shadow-lg p-6 text-white flex flex-col justify-between h-[220px]">
        <div className="absolute top-4 right-4 z-10">
          <PeriodFilter
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
          />
        </div>
        <div className="flex items-start gap-4">
          <div className="bg-white/20 p-3 rounded-lg">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-white/90">
              {t("metrics.unanswered.title")}
            </h3>
            <p className="text-4xl font-bold">
              {displayData.unanswered_questions}{" "}
              <span className="text-2xl font-light">
                {t("metrics.unanswered.unit")}
              </span>
            </p>
          </div>
        </div>
        <div className="w-full h-px bg-white/20 my-2"></div>
        <div className="flex items-start gap-4">
          <div className="bg-white/20 p-3 rounded-lg">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-white/90">
              {t("metrics.responseTime.title")}
            </h3>
            <p className="text-4xl font-bold">
              {displayData.avg_response_time.toFixed(2)}{" "}
              <span className="text-2xl font-light">
                {t("metrics.responseTime.unit")}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetricsCards;
