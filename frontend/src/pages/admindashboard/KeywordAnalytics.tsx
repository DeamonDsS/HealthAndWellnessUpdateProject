import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  PieChart as PieChartIcon,
  TrendingUp,
  Hash,
  Search,
  Download,
  Globe,
  MessageSquare,
  LayoutGrid,
  Users,
  Menu,
  X,
  BarChart3,
  Sun, // ⭐️ 1. เพิ่มไอคอน
  Moon, // ⭐️ 1. เพิ่มไอคอน
} from "lucide-react";
import { useTranslation } from "react-i18next";

// Import Components
import { Headdashbord } from "../../components/pub/headdashbord";
import {
  KeywordBarChart,
  KeywordPieChart,
  TrendChart,
} from "../../components/chatbotdashboard/keywords/Charts";
import StatCard from "../../components/chatbotdashboard/keywords/StatCard";
import ErrorDisplay from "../../components/chatbotdashboard/keywords/ErrorDisplay";
import {
  generateTrendData,
  prepareBarChartData,
  preparePieChartData,
  filterKeywordsBySearch,
  paginateKeywords,
} from "../../components/chatbotdashboard/keywords/dataProcessing";
import ComparisonBarChart from "./../../components/chatbotdashboard/keywords/ComparisonBarChart";
import UnifiedComparisonTable, {
  ComparisonRow,
} from "./../../components/chatbotdashboard/keywords/UnifiedComparisonTable";
import {
  getRawKeywordsAPI,
  exportKeywordsAPI,
  handleError,
  filterDataByPeriod,
  processRawDataToAnalytics,
} from "../../services/chatbot/Keyword";
import { useTheme } from "../../ThemeProvider"; // ⭐️ 2. Import useTheme กลับมา
import {
  RawKeywordData,
  TrendPeriod,
  ErrorState,
  Period,
} from "./../../interface/chatbot/IKeyword";
import EnhancedPagination from "../../components/pagination/EnhancedPagination";

const KeywordDashboard: React.FC = () => {
  const { t } = useTranslation("keywordDashboard");
  const { theme, toggleTheme } = useTheme(); // ⭐️ 3. เรียกใช้ useTheme
  const isDarkMode = theme === "dark"; // ⭐️ 3. สร้างตัวแปร isDarkMode

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorState | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "web" | "line" | "compare">("all");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [allRawData, setAllRawData] = useState<RawKeywordData[]>([]);
  const [tablePeriod, setTablePeriod] = useState<Period>("day");
  const [barChartPeriod, setBarChartPeriod] = useState<Period>("day");
  const [pieChartPeriod, setPieChartPeriod] = useState<Period>("day");
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>("day");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [compareCurrentPage, setCompareCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // ... (ส่วน Logic ทั้งหมดเหมือนเดิม ไม่ต้องแก้ไข) ...
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const combinedData = await getRawKeywordsAPI();
      setAllRawData(combinedData);
    } catch (err: any) {
      setError(handleError(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const dataForCurrentTab = useMemo(() => {
    if (activeTab === "all" || activeTab === "compare") return allRawData;
    return allRawData.filter((item: RawKeywordData) => item.source === activeTab);
  }, [allRawData, activeTab]);

  const trendChartData = useMemo(() => {
    const dataToProcess = filterDataByPeriod(dataForCurrentTab, trendPeriod);
    return generateTrendData(dataToProcess, trendPeriod);
  }, [dataForCurrentTab, trendPeriod]);

  const barChartAnalyticsData = useMemo(() => {
    const dataToProcess = filterDataByPeriod(dataForCurrentTab, barChartPeriod);
    const analytics = processRawDataToAnalytics(dataToProcess);
    return prepareBarChartData(analytics.top_keywords);
  }, [dataForCurrentTab, barChartPeriod]);

  const pieChartAnalyticsData = useMemo(() => {
    const dataToProcess = filterDataByPeriod(dataForCurrentTab, pieChartPeriod);
    const analytics = processRawDataToAnalytics(dataToProcess);
    return preparePieChartData(analytics.top_keywords);
  }, [dataForCurrentTab, pieChartPeriod]);

  const mainAnalyticsData = useMemo(() => {
    const dataToProcess = filterDataByPeriod(dataForCurrentTab, tablePeriod);
    return processRawDataToAnalytics(dataToProcess);
  }, [dataForCurrentTab, tablePeriod]);

  const topKeywords = useMemo(() => mainAnalyticsData?.top_keywords || [], [mainAnalyticsData]);
  const filteredKeywords = useMemo(() => filterKeywordsBySearch(topKeywords, searchTerm), [topKeywords, searchTerm]);
  const paginatedData = useMemo(() => paginateKeywords(filteredKeywords, currentPage, ITEMS_PER_PAGE), [filteredKeywords, currentPage]);

  const unifiedComparisonData = useMemo((): Omit<ComparisonRow, 'rank'>[] => {
    const dataToProcess = filterDataByPeriod(allRawData, tablePeriod);
    const webData = dataToProcess.filter((d: RawKeywordData) => d.source === "web");
    const lineData = dataToProcess.filter((d: RawKeywordData) => d.source === "line");
    const webAnalytics = processRawDataToAnalytics(webData);
    const lineAnalytics = processRawDataToAnalytics(lineData);
    const lineKeywordMap = new Map<string, number>();
    lineAnalytics.top_keywords.forEach((kw) => lineKeywordMap.set(kw.keyword, kw.count));
    const combinedList: Omit<ComparisonRow, "rank">[] = [];
    webAnalytics.top_keywords.forEach((webKw) => {
      const lineMatchCount = lineKeywordMap.get(webKw.keyword);
      combinedList.push({ keyword: webKw.keyword, webCount: webKw.count, lineCount: lineMatchCount ?? null, isCommon: lineMatchCount !== undefined });
      if (lineMatchCount !== undefined) lineKeywordMap.delete(webKw.keyword);
    });
    lineKeywordMap.forEach((count, keyword) => combinedList.push({ keyword: keyword, webCount: null, lineCount: count, isCommon: false }));
    return combinedList.sort((a, b) => ((b.webCount || 0) + (b.lineCount || 0)) - ((a.webCount || 0) + (a.lineCount || 0)));
  }, [allRawData, tablePeriod]);

  const paginatedComparisonData = useMemo(() => {
    const totalPages = Math.ceil(unifiedComparisonData.length / ITEMS_PER_PAGE);
    const startIndex = (compareCurrentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedItems = unifiedComparisonData.slice(startIndex, endIndex).map((item, index) => ({ ...item, rank: startIndex + index + 1 }));
    return { items: paginatedItems, totalPages, startIndex, endIndex };
  }, [unifiedComparisonData, compareCurrentPage]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= paginatedData.totalPages) setCurrentPage(newPage);
  };

  const handleComparePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= paginatedComparisonData.totalPages) setCompareCurrentPage(newPage);
  };

  const handleExport = async () => {
    try {
      await exportKeywordsAPI();
    } catch (err) {
      setError(handleError(err as any, t));
    }
  };

  if (error) return <ErrorDisplay error={error} onRetry={fetchData} />;

  const TABS = [
    { id: "all", name: t("tab_all"), icon: LayoutGrid },
    { id: "web", name: t("tab_web"), icon: Globe },
    { id: "line", name: t("tab_line"), icon: MessageSquare },
    { id: "compare", name: t("tab_compare"), icon: Users },
  ];

  const periodTranslations: { [key in Period]: string } = {
    day: t('period_day'),
    week: t('period_week'),
    month: t('period_month'),
    year: t('period_year'),
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-800 dark:text-gray-200">
      <Headdashbord
        icon={<BarChart3 className="w-7 h-7 text-white" />}
        head={t('header_title')}
        des={t('header_description', { period: periodTranslations[tablePeriod] })}
        actions={
          // ⭐️ 4. เพิ่มปุ่มสลับธีมกลับเข้ามาใน actions
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors duration-200"
              title={t("export_button_tooltip")}
            >
              <Download className="w-5 h-5" />
            </button>
            <button 
              onClick={toggleTheme} 
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors duration-200" 
              title={t("theme_button_tooltip")}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        }
      />

      <div className="px-3 sm:px-4 md:px-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            {/* Desktop Navigation */}
            <nav className="hidden sm:flex space-x-2 px-4 sm:px-6" aria-label="Tabs">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.name}
                </button>
              ))}
            </nav>

            {/* Mobile Navigation */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  {(() => {
                    const currentTab = TABS.find(tab => tab.id === activeTab);
                    const IconComponent = currentTab?.icon;
                    return IconComponent ? <IconComponent className="w-5 h-5 text-blue-600 dark:text-blue-400" /> : null;
                  })()}
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {TABS.find(tab => tab.id === activeTab)?.name}
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  {isMobileMenuOpen ? <X className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                </button>
              </div>

              {isMobileMenuOpen && (
                <div className="bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-600">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id as any);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        activeTab === tab.id
                          ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span className="font-medium">{tab.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="p-4 md:p-6">
            {activeTab === "compare" ? (
              <div className="space-y-8">
                {/* ⭐️ 5. ส่ง prop darkMode ให้กราฟ */}
                <ComparisonBarChart data={unifiedComparisonData} loading={loading} darkMode={isDarkMode} />
                <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">{t("compare_table_title")}</h3>
                  <UnifiedComparisonTable data={paginatedComparisonData.items} loading={loading} />
                  {!loading && (
                    <EnhancedPagination currentPage={compareCurrentPage} totalPages={paginatedComparisonData.totalPages} onPageChange={handleComparePageChange} totalResults={unifiedComparisonData.length} startIndex={paginatedComparisonData.startIndex} endIndex={paginatedComparisonData.endIndex} />
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  <StatCard title={t("stat_total_keywords")} value={mainAnalyticsData?.total_keywords} icon={Hash} isLoading={loading} iconBg="bg-blue-100 dark:bg-blue-900/30" iconColor="text-blue-600 dark:text-blue-400" valueColor="text-blue-600 dark:text-blue-400" />
                  <StatCard title={t("stat_unique_keywords")} value={mainAnalyticsData?.unique_keywords} icon={PieChartIcon} isLoading={loading} iconBg="bg-green-100 dark:bg-green-900/30" iconColor="text-green-600 dark:text-green-400" valueColor="text-green-600 dark:text-green-400" />
                  <StatCard title={t("stat_top_keyword")} value={topKeywords[0]?.keyword} subValue={topKeywords[0] ? `${topKeywords[0].count.toLocaleString()} ${t("stat_uses_suffix")}` : "-"} icon={TrendingUp} isLoading={loading} iconBg="bg-purple-100 dark:bg-purple-900/30" iconColor="text-purple-600 dark:text-purple-400" valueColor="text-purple-600 dark:text-purple-400" />
                </div>

                {/* ⭐️ 5. ส่ง prop darkMode ให้กราฟ */}
                <TrendChart data={trendChartData} loading={loading} darkMode={isDarkMode} period={trendPeriod} onPeriodChange={setTrendPeriod} />

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 my-8">
                  {/* ⭐️ 5. ส่ง prop darkMode ให้กราฟ */}
                  <KeywordBarChart data={barChartAnalyticsData} loading={loading} darkMode={isDarkMode} period={barChartPeriod} onPeriodChange={setBarChartPeriod} />
                  <KeywordPieChart data={pieChartAnalyticsData} loading={loading} darkMode={isDarkMode} period={pieChartPeriod} onPeriodChange={setPieChartPeriod} />
                </div>

                <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{t("table_title")}</h3>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <div className="flex items-center rounded-lg bg-gray-100 dark:bg-gray-700 p-1 self-start">
                        {(["day", "week", "month"] as Period[]).map((p) => (
                          <button key={p} onClick={() => setTablePeriod(p)} className={`w-full sm:w-auto px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${tablePeriod === p ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                            {periodTranslations[p]}
                          </button>
                        ))}
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                        <input type="text" placeholder={t("search_placeholder")} value={searchTerm} onChange={handleSearchChange} className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 border border-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 transition-colors duration-200" />
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr>
                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">{t("table_header_rank")}</th>
                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">{t("table_header_keyword")}</th>
                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 text-right">{t("table_header_count")}</th>
                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 text-right">{t("table_header_usage")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (<tr><td colSpan={4} className="text-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div></td></tr>) 
                        : paginatedData.keywords.length === 0 ? (<tr><td colSpan={4} className="text-center p-8 text-gray-500 dark:text-gray-400">{t("no_keywords_found")}</td></tr>) 
                        : (paginatedData.keywords.map((kw, index) => {
                            const percent = mainAnalyticsData?.total_keywords ? ((kw.count / mainAnalyticsData.total_keywords) * 100).toFixed(1) : "0";
                            return (
                              <tr key={kw.keyword} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-150">
                                <td className="p-4 text-sm text-gray-500 dark:text-gray-400">{paginatedData.startIndex + index + 1}</td>
                                <td className="p-4 font-medium text-gray-800 dark:text-gray-200">
                                  <span className="inline-block px-2 py-1 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-semibold">{kw.keyword}</span>
                                </td>
                                <td className="p-4 text-gray-600 dark:text-gray-300 text-right font-mono">{kw.count.toLocaleString()}</td>
                                <td className="p-4 text-gray-600 dark:text-gray-300 text-right font-mono">{percent}%</td>
                              </tr>
                            );
                          }))}
                      </tbody>
                    </table>
                  </div>
                  {!loading && (<EnhancedPagination currentPage={currentPage} totalPages={paginatedData.totalPages} onPageChange={handlePageChange} totalResults={filteredKeywords.length} startIndex={paginatedData.startIndex} endIndex={paginatedData.endIndex} />)}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeywordDashboard;
