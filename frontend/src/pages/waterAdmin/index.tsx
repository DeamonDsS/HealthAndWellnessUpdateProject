// src/pages/admin/WaterAdminDashboard.tsx
import { useState, useEffect } from "react";
import { Bar, Pie } from "react-chartjs-2";
import "chart.js/auto";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Droplets,
  PieChart,
  BarChart3,
  Users,
  RefreshCw, // เพิ่มไอคอนสำหรับ Loading
} from "lucide-react";
import { Headdashbord } from "../../components/pub/headdashbord";
import {
  getAllUserClusters,
  GetUsersByIdWater,
} from "../../services/waterintakes";
import { useTranslation } from "react-i18next"; // 👈 1. Import useTranslation

// --- Interfaces ---
export interface UserCluster {
  user_id: number;
  cluster: number;
  label: string; // "Low Drinker", "Inconsistent Drinker", "Consistent Hydrator"
  avg_daily: number;
  daily: { date: string; amount: number }[];
  user_name?: string;
  avatar_url?: string;
}

export interface UserDetails {
  ID: number;
  user_name: string;
  avatar_url: string;
}

const WaterAdminDashboard = () => {
  const { t } = useTranslation("water_admin"); // 👈 2. เรียกใช้ hook

  // --- State Management ---
  const [allUsers, setAllUsers] = useState<UserCluster[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserCluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for Filters and Pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [clusterFilter, setClusterFilter] = useState<string>(""); // "0", "1", "2", ""
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // --- Data Fetching ---
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const clusterData = await getAllUserClusters();
        const usersArray = Array.isArray(clusterData) ? clusterData : [];

        if (usersArray.length === 0) {
          setAllUsers([]);
          setLoading(false);
          return;
        }

        const userDetailPromises = usersArray.map((user) =>
          GetUsersByIdWater(user.user_id)
        );
        const userDetailsResults = await Promise.all(userDetailPromises);

        const userDetailsMap = new Map<number, UserDetails>();
        userDetailsResults.forEach((detail) => {
          if (detail && detail.ID) {
            userDetailsMap.set(detail.ID, detail);
          }
        });

        const combinedData = usersArray.map((clusterUser) => {
          const details = userDetailsMap.get(clusterUser.user_id);
          return {
            ...clusterUser,
            user_name:
              details?.user_name ||
              `${t("table_user_id_prefix")} ${clusterUser.user_id}`,
            avatar_url: details?.avatar_url,
          };
        });

        setAllUsers(combinedData);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(t("error_loading_data"));
        setAllUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [t]); // เพิ่ม t ใน dependency array

  // --- Filtering and Pagination Logic ---
  useEffect(() => {
    let result = allUsers;

    if (searchTerm) {
      result = result.filter(
        (user) =>
          user.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          String(user.user_id).includes(searchTerm)
      );
    }

    if (clusterFilter) {
      result = result.filter((user) => String(user.cluster) === clusterFilter);
    }

    setFilteredUsers(result);
    setCurrentPage(1);
  }, [searchTerm, clusterFilter, allUsers]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = Array.isArray(filteredUsers)
    ? filteredUsers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
      )
    : [];

  // --- Chart Data Preparation ---
  const getTranslatedLabel = (label: string) => {
    switch (label) {
      case "Low Drinker":
        return t("group_low");
      case "Inconsistent Drinker":
        return t("group_inconsistent");
      case "Consistent Hydrator":
        return t("group_consistent");
      default:
        return label;
    }
  };

  const clusterCounts = allUsers.reduce((acc, user) => {
    const translatedLabel = getTranslatedLabel(user.label);
    acc[translatedLabel] = (acc[translatedLabel] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieChartData = {
    labels: Object.keys(clusterCounts),
    datasets: [
      {
        data: Object.values(clusterCounts),
        backgroundColor: [
          "rgba(239, 68, 68, 0.8)",
          "rgba(245, 158, 11, 0.8)",
          "rgba(16, 185, 129, 0.8)",
        ],
        borderColor: ["#ef4444", "#f59e0b", "#10b981"],
        borderWidth: 2,
      },
    ],
  };

  const avgIntakeByCluster = allUsers.reduce((acc, user) => {
    const translatedLabel = getTranslatedLabel(user.label);
    if (!acc[translatedLabel]) {
      acc[translatedLabel] = { total: 0, count: 0 };
    }
    acc[translatedLabel].total += user.avg_daily;
    acc[translatedLabel].count += 1;
    return acc;
  }, {} as Record<string, { total: number; count: number }>);

  const barChartData = {
    labels: Object.keys(avgIntakeByCluster),
    datasets: [
      {
        label: t("chart_bar_label"),
        data: Object.values(avgIntakeByCluster).map((d) => d.total / d.count),
        backgroundColor: [
          "rgba(239, 68, 68, 0.8)",
          "rgba(245, 158, 11, 0.8)",
          "rgba(16, 185, 129, 0.8)",
        ],
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: "rgb(148, 163, 184)" } } },
    scales: {
      x: {
        grid: { color: "rgba(148, 163, 184, 0.1)" },
        ticks: { color: "rgb(148, 163, 184)" },
      },
      y: {
        grid: { color: "rgba(148, 163, 184, 0.1)" },
        ticks: { color: "rgb(148, 163, 184)" },
      },
    },
  };

  const getClusterBadgeColor = (label: string) => {
    // ใช้ label ภาษาอังกฤษเดิมในการกำหนดสี
    switch (label) {
      case "Low Drinker":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
      case "Inconsistent Drinker":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
      case "Consistent Hydrator":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mb-4" />
        <p className="text-gray-600 dark:text-gray-400">{t("loading_text")}</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 sm:px-6 py-8">
        <Headdashbord
          icon={<Droplets />}
          head={t("header_title")}
          des={t("header_description")}
        />

        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 p-4 sm:p-6 shadow-lg mb-6">
          <div className="flex items-center space-x-2 mb-4">
            <Filter className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t("filters_title")}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={t("search_placeholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <select
                value={clusterFilter}
                onChange={(e) => setClusterFilter(e.target.value)}
                className="w-full px-4 py-3 border dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t("filter_all_groups")}</option>
                <option value="2">{t("group_consistent")}</option>
                <option value="1">{t("group_inconsistent")}</option>
                <option value="0">{t("group_low")}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 p-4 sm:p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <PieChart className="mr-2 h-5 w-5 text-emerald-500" />{" "}
              {t("chart_pie_title")}
            </h3>
            <div className="h-64 sm:h-72">
              <Pie
                data={pieChartData}
                options={{
                  ...chartOptions,
                  plugins: {
                    ...chartOptions.plugins,
                    legend: { position: "bottom" },
                  },
                }}
              />
            </div>
          </div>
          <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 p-4 sm:p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <BarChart3 className="mr-2 h-5 w-5 text-blue-500" />{" "}
              {t("chart_bar_title")}
            </h3>
            <div className="h-64 sm:h-72">
              <Bar data={barChartData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 shadow-lg overflow-hidden">
          <div className="p-4 border-b dark:border-slate-700 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <Users className="mr-2 h-5 w-5" /> {t("table_header_title")}
            </h3>
            <span className="text-sm text-gray-500">
              {t("table_users_found", { count: filteredUsers.length })}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-gray-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    {t("table_col_user")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    {t("table_col_group")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    {t("table_col_avg_intake")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-700">
                {paginatedUsers.map((user) => (
                  <tr
                    key={user.user_id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {user.avatar_url ? (
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={user.avatar_url}
                              alt={user.user_name || ""}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                              <span className="text-sm font-semibold text-gray-500">
                                {user.user_name?.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {user.user_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {t("table_user_id_display")} {user.user_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getClusterBadgeColor(
                          user.label
                        )}`}
                      >
                        {getTranslatedLabel(user.label)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {user.avg_daily.toLocaleString()}{" "}
                        {t("table_intake_suffix")}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-4">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {t("pagination_page_info", { currentPage, totalPages })}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 border rounded-lg disabled:opacity-50 flex items-center gap-1 text-sm"
                >
                  <ChevronLeft size={16} />
                  <span className="hidden sm:inline">
                    {t("pagination_previous")}
                  </span>
                </button>
                <button
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 border rounded-lg disabled:opacity-50 flex items-center gap-1 text-sm"
                >
                  <span className="hidden sm:inline">
                    {t("pagination_next")}
                  </span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WaterAdminDashboard;