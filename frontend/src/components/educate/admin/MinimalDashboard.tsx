import React from "react";
import { useState, useMemo } from "react";
import {
  FileText,
  Heart,
  Eye,
  MessageCircle,
  TrendingUp,
  BarChart3,
  PieChart,
  Share2Icon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import TrendChart from "../TrendChart";
import StatusPieChart from "../StatusPieChart";
import { TrendPeriod } from "../TrendChart";

interface TrendData {
  label: string;
  views: number;
  date: string;
}

interface DataSummary {
  total_articles: number;
  total_likes: number;
  total_views: number;
  total_comments: number;
  total_shares: number;
  status_distribution: { [key: string]: number };
  top_articles: {
    ID: number;
    title: string;
    views_count: number;
    status_id: number;
  }[];
  monthly_views: { month: string; views: number }[];
  trend_data: {
    day: TrendData[];
    week: TrendData[];
    month: TrendData[];
    year: TrendData[];
  };
}

interface MinimalDashboardProps {
  data?: DataSummary;
}

// Default data structure
const defaultData: DataSummary = {
  total_articles: 0,
  total_likes: 0,
  total_views: 0,
  total_comments: 0,
  total_shares: 0,
  status_distribution: {},
  top_articles: [],
  monthly_views: [],
  trend_data: {
    day: [],
    week: [],
    month: [],
    year: []
  }
};
const MinimalDashboard: React.FC<MinimalDashboardProps> = ({ data }) => {
  const { t } = useTranslation("minimal_dashboard");
  const [showDetails, setShowDetails] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<TrendPeriod>('month');
  const safeData = data || defaultData;

  const maxViews = Math.max(...(safeData.top_articles?.map((a) => a.views_count || 0) || [0]), 1);
  
  const trendData = useMemo(() => {
    return safeData.trend_data?.[selectedPeriod] || [];
  }, [safeData.trend_data, selectedPeriod]);

  if (!data) {
    return (
      <div className="py-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-grshare_countay-400">{t("loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        {/* Total Articles */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_articles")}</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{safeData.total_articles.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg"><FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" /></div>
          </div>
        </div>
        {/* Total Likes */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_likes")}</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{safeData.total_likes.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg"><Heart className="w-6 h-6 text-red-600 dark:text-red-400" /></div>
          </div>
        </div>
        {/* Total Views */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_views")}</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{safeData.total_views.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-purple-50 dark:bg-purple-950 rounded-lg"><Eye className="w-6 h-6 text-purple-600 dark:text-purple-400" /></div>
          </div>
        </div>
        {/* Total Comments */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_comments")}</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{safeData.total_comments.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg"><MessageCircle className="w-6 h-6 text-green-600 dark:text-green-400" /></div>
          </div>
        </div>
        {/* Total Share */}
         <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_shares")}</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{safeData.total_shares.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-purple-50 dark:bg-purple-950 rounded-lg"><Share2Icon className="w-6 h-6 text-purple-600 dark:text-purple-400"  /></div>
          </div>
        </div>
        
      </div>

      {showDetails && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Status Distribution Pie Chart */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{t("status_distribution_title")}</h3>
                <PieChart className="w-5 h-5 text-gray-400" />
              </div>
              
              {Object.keys(safeData.status_distribution).length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t("no_status_data")}</p>
                </div>
              ) : (
                <StatusPieChart 
                  data={safeData.status_distribution}
                  totalArticles={safeData.total_articles}
                  height={280}
                />
              )}
              
              {/* Summary Stats */}
              {Object.keys(safeData.status_distribution).length > 0 && (
                <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-sm text-gray-500 dark:text-gray-400">{t("status_all")}</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">
                        {Object.keys(safeData.status_distribution).length} {t("s")}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-gray-500 dark:text-gray-400">{t("a_all")}</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">
                        {safeData.total_articles.toLocaleString()} {t("a")}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            {/* Top Articles */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{t("top_articles_title")}</h3>
                <BarChart3 className="w-5 h-5 text-gray-400" />
              </div>
              <div className="space-y-4">
                {!safeData.top_articles || safeData.top_articles.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">{t("no_article_data")}</p>
                ) : (
                  safeData.top_articles.map((article, index) => (
                    <div key={article.ID} className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{article.title || t("untitled")}</p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{(article.views_count || 0).toLocaleString()}</p>
                        <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                          <div className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full" style={{ width: `${((article.views_count || 0) / maxViews) * 100}%` }}></div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          {/* Views Trend Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{t("views_trend_title")}</h3>
              <TrendingUp className="w-5 h-5 text-gray-400" />
            </div>
            
            {/* Period Selection */}
            <div className="flex space-x-2 mb-6">
              {[
                { key: 'day', label: t("day")},
                { key: 'week', label: t("week") },
                { key: 'month', label: t("month") },
                { key: 'year', label: t("year") }
              ].map((period) => (
                <button
                  key={period.key}
                  onClick={() => setSelectedPeriod(period.key as TrendPeriod)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                    selectedPeriod === period.key
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>

            {/* Chart */}
            <div className="h-80">
              {trendData.length > 0 ? (
                <TrendChart 
                  data={trendData} 
                  period={selectedPeriod}
                  height={320}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t("no_trend_data")}</p>
                </div>
              )}
            </div>

            {/* Summary */}
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t("total_views")}</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">
                    {trendData.reduce((sum, item) => sum + item.views, 0).toLocaleString()}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t("average_views")}</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">
                    {trendData.length > 0 ? Math.round(trendData.reduce((sum, item) => sum + item.views, 0) / trendData.length).toLocaleString() : '0'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      <div className="text-center mt-4">
        <button onClick={() => setShowDetails((prev) => !prev)} className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-500 transition-colors">
          {showDetails ? t("hide_details") : t("show_details")}
        </button>
      </div>
    </div>
  );
};

export default MinimalDashboard;