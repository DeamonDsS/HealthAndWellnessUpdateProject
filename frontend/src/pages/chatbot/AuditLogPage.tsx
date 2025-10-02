import React, { useState, useEffect } from "react";
import { Bar, Pie } from "react-chartjs-2";
import {
  Search,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Activity,
  PieChart,
  BarChart3,
} from "lucide-react";
import "chart.js/auto";
import {
  GetActivityLog,
  GetActionFrequency,
  GetTargetTypeBreakdown,
} from "../../services/activityLog";
import { useTranslation } from "react-i18next";
import { Headdashbord } from "../../components/pub/headdashbord";

// Interface definitions
export interface ActivityLogJoin {
  id: number;
  user_id: number;
  ip_address: string;
  user_name: string;
  action: string;
  target_type_id: number;
  target_name: string;
  target_id: number;
  created_at: string;
}

export interface ActionFrequency {
  action: string;
  count: number;
}

export interface TargetTypeBreakdown {
  target_type: string;
  count: number;
}

export interface AuditLogResponse {
  data: ActivityLogJoin[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

// These mappings are now for internal logic, not for display
const TARGET_TYPES = [
  { id: '1', name: 'article' },
  { id: '2', name: 'user' },
  { id: '3', name: 'tag' },
  { id: '4', name: 'report' },
  { id: '5', name: 'category' },
  { id: '6', name: 'comment' },
  { id: '7', name: 'quiz' },
  { id: '8', name: 'quest' },
  { id: '9', name: 'request' },
];

const ACTION_TYPES = [
  { id: '1', name: 'create' },
  { id: '2', name: 'edit' },
  { id: '3', name: 'archive' },
  { id: '4', name: 'delete' },
  { id: '5', name: 'restore' },
  { id: '6', name: 'approve' },
  { id: '7', name: 'reject' },
  { id: '8', name: 'need_revision' }, 
  { id: '9', name: 'report' },
  { id: '10', name: 'view' },
  { id: '11', name: 'like' },
  { id: '12', name: 'favorite' },
  { id: '13', name: 'unlike' },
  { id: '14', name: 'unfavorite' },
  { id: '15', name: 'reply' },
  { id: '16', name: 'done' },
  { id: '17', name: 'login' },
  { id: '18', name: 'logout' },
];

const AuditLog = () => {
  const { t, i18n } = useTranslation("audit_log");
  const [logs, setLogs] = useState<ActivityLogJoin[]>([]);
  const [actionData, setActionData] = useState<ActionFrequency[]>([]);
  const [targetData, setTargetData] = useState<TargetTypeBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<Omit<AuditLogResponse, "data">>({
    page: 1,
    page_size: 20,
    total_count: 0,
    total_pages: 0,
  });
  const [filters, setFilters] = useState({
    user_name: "",
    action: "",
    target_type_id: "",
    date_from: "",
    date_to: "",
    page: 1,
  });

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchLogs(),
        fetchActionFrequency(),
        fetchTargetBreakdown(),
      ]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });

      const res = await GetActivityLog(params);
      setLogs(res.data || []);
      setMeta({
        page: res.page || 1,
        page_size: res.page_size || 20,
        total_count: res.total_count || 0,
        total_pages: res.total_pages || 0,
      });
    } catch (error) {
      console.error("Error fetching logs:", error);
      setLogs([]);
    }
  };

  const fetchActionFrequency = async () => {
    try {
      const res = await GetActionFrequency();
      setActionData(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error("Error fetching action frequency:", error);
      setActionData([]);
    }
  };

  const fetchTargetBreakdown = async () => {
    try {
      const res = await GetTargetTypeBreakdown();
      setTargetData(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error("Error fetching target breakdown:", error);
      setTargetData([]);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFilters({ ...filters, [e.target.name]: e.target.value, page: 1 });
  };

  const nextPage = () => {
    if (filters.page < meta.total_pages) {
      setFilters({ ...filters, page: filters.page + 1 });
    }
  };

  const prevPage = () => {
    if (filters.page > 1) {
      setFilters({ ...filters, page: filters.page - 1 });
    }
  };

  const clearFilters = () => {
    setFilters({
      user_name: "",
      action: "",
      target_type_id: "",
      date_from: "",
      date_to: "",
      page: 1,
    });
  };

  const getActionBadgeColor = (action: string) => {
    switch (action.toLowerCase()) {
      case "login":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300";
      case "create":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
      case "edit":
      case "update":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
      case "delete":
      case "reject":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
      case "view":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300";
      case "approve":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
      case "like":
        return "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300";
      case "archive":
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300";
    }
  };

  const getActionDisplayName = (action: string) => t(`action_types.${action.toLowerCase().replace(' ', '_')}`, action);
  const getTargetTypeDisplayName = (targetTypeName: string) => t(`target_types.${targetTypeName.toLowerCase()}`, targetTypeName);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: "rgb(148, 163, 184)",
          font: {
            size: 12,
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: "rgba(148, 163, 184, 0.1)" },
        ticks: { color: "rgb(148, 163, 184)", font: { size: 11 } },
      },
      y: {
        grid: { color: "rgba(148, 163, 184, 0.1)" },
        ticks: { color: "rgb(148, 163, 184)", font: { size: 11 } },
      },
    },
  };

  const barChartData = {
    labels: actionData.map((a) => getActionDisplayName(a.action)),
    datasets: [
      {
        label: t("chart_label_frequency"),
        data: actionData.map((a) => a.count),
        backgroundColor: "rgba(59, 130, 246, 0.8)",
        borderColor: "rgba(59, 130, 246, 1)",
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const pieChartData = {
    labels: targetData.map((t) => getTargetTypeDisplayName(t.target_type)),
    datasets: [
      {
        data: targetData.map((t) => t.count),
        backgroundColor: [ "rgba(16, 185, 129, 0.8)", "rgba(245, 158, 11, 0.8)", "rgba(239, 68, 68, 0.8)", "rgba(147, 51, 234, 0.8)", "rgba(59, 130, 246, 0.8)", "rgba(236, 72, 153, 0.8)" ],
        borderColor: [ "rgba(16, 185, 129, 1)", "rgba(245, 158, 11, 1)", "rgba(239, 68, 68, 1)", "rgba(147, 51, 234, 1)", "rgba(59, 130, 246, 1)", "rgba(236, 72, 153, 1)" ],
        borderWidth: 2,
      },
    ],
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">{t("loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 transition-colors duration-300">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <Headdashbord
          icon={<Activity className="w-7 h-7 text-white"/>}
          head={t("header_title")}
          des={t("header_description")}
        />

        {/* Filters */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-gray-200 dark:border-slate-700 p-6 shadow-lg mb-3">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("filters_title")}
              </h2>
            </div>
            <button
              onClick={clearFilters}
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            >
              {t("clear_all")}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                name="user_name"
                placeholder={t("search_user_placeholder")}
                value={filters.user_name}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>

            <div>
              <select
                name="action"
                value={filters.action}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">{t("all_actions")}</option>
                {ACTION_TYPES.map((action) => (
                  <option key={action.id} value={action.name}>
                    {t(`action_types.${action.name.replace(' ', '_')}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                name="target_type_id"
                value={filters.target_type_id}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">{t("all_target_types")}</option>
                {TARGET_TYPES.map((target) => (
                  <option key={target.id} value={target.id}>
                    {t(`target_types.${target.name}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="date"
                name="date_from"
                value={filters.date_from}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>

            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="date"
                name="date_to"
                value={filters.date_to}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-gray-200 dark:border-slate-700 p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("action_frequency_chart_title")}
              </h3>
            </div>
            <div className="h-64">
              {actionData.length > 0 ? (
                <Bar data={barChartData} options={chartOptions} />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                  {t("no_action_data")}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-gray-200 dark:border-slate-700 p-6 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <PieChart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("target_breakdown_chart_title")}
              </h3>
            </div>
            <div className="h-64">
              {targetData.length > 0 ? (
                <Pie
                  data={pieChartData}
                  options={{
                    ...chartOptions,
                    plugins: {
                      ...chartOptions.plugins,
                      legend: {
                        ...chartOptions.plugins.legend,
                        position: "bottom" as const,
                      },
                    },
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                  {t("no_target_data")}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Activity Log Table */}
        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-gray-200 dark:border-slate-700 shadow-lg overflow-hidden mt-3">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("recent_activity_title")}
              </h3>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {meta.total_count > 0
                  ? t("showing_results", {
                      start: (filters.page - 1) * meta.page_size + 1,
                      end: Math.min(
                        filters.page * meta.page_size,
                        meta.total_count
                      ),
                      total: meta.total_count,
                    })
                  : t("showing_results_empty")}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_id")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_user")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_action")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_target")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_target_id")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_ip")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t("table_header_time")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        #{log.id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-semibold">
                              {log.user_name.split(" ").map((n) => n[0]).join("").toUpperCase()}
                            </div>
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {log.user_name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionBadgeColor(
                            log.action
                          )}`}
                        >
                          {getActionDisplayName(log.action)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                        {log.target_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {log.target_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-gray-400">
                        {log.ip_address}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {new Date(log.created_at).toLocaleString(
                          i18n.language === 'th' ? 'th-TH' : 'en-US'
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center space-y-3">
                        <div className="p-3 bg-gray-100 dark:bg-slate-800 rounded-full">
                          <Activity className="h-6 w-6 text-gray-400" />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400">
                          {t("no_logs_found_title")}
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500">
                          {t("no_logs_found_subtitle")}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {meta.total_pages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {t("pagination_page")}{" "}
                    <span className="font-medium">{filters.page}</span>{" "}
                    {t("pagination_of")}{" "}
                    <span className="font-medium">{meta.total_pages}</span>
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={prevPage}
                    disabled={filters.page === 1}
                    className="relative inline-flex items-center px-3 py-2 border border-gray-300 dark:border-slate-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    {t("pagination_previous")}
                  </button>

                  <button
                    onClick={nextPage}
                    disabled={filters.page === meta.total_pages}
                    className="relative inline-flex items-center px-3 py-2 border border-gray-300 dark:border-slate-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    {t("pagination_next")}
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AuditLog;