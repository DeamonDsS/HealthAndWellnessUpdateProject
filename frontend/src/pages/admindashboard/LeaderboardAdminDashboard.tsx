// src/pages/admin/LeaderboardAdminDashboard.tsx
import { useState, useEffect } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Users,
  RefreshCw,
  RotateCcw, // Icon for the reset button
} from "lucide-react";
import { Headdashbord } from "../../components/pub/headdashbord";
import {
  GetAllLeaderboardByPoint,
  ResetLeaderboardPoint,
} from "../../services/leaderboard";

// --- Interfaces ---
export interface LeaderboardEntry {
  id: number;
  point: number;
  user: {
    ID: number;
    user_name: string;
    avatar_url: string;
  };
  accessory: any;
  rank?: number;
}

const LeaderboardAdminDashboard = () => {
  // --- State Management ---
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [filteredData, setFilteredData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // State for Filters and Pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // --- Data Fetching ---
  const fetchLeaderboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await GetAllLeaderboardByPoint();
      if (response && response.data) {
        const rankedData = response.data.map(
          (entry: LeaderboardEntry, index: number) => ({
            ...entry,
            rank: index + 1,
          })
        );
        setLeaderboardData(rankedData);
        setFilteredData(rankedData);
      } else {
        throw new Error("Failed to fetch or invalid data format");
      }
    } catch (err) {
      console.error("Error fetching leaderboard data:", err);
      setError("Failed to load leaderboard data. Please try again later.");
      setLeaderboardData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboardData();
  }, []);

  // --- Filtering and Pagination Logic ---
  useEffect(() => {
    let result = leaderboardData;
    if (searchTerm) {
      result = result.filter(
        (entry) =>
          entry.user.user_name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          String(entry.user.ID).includes(searchTerm)
      );
    }
    setFilteredData(result);
    setCurrentPage(1);
  }, [searchTerm, leaderboardData]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = Array.isArray(filteredData)
    ? filteredData.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
      )
    : [];

  // --- Event Handlers ---
  const handleResetPoints = async () => {
    // Use the browser's built-in confirm dialog
    const isConfirmed = window.confirm(
      "Are you sure you want to reset all user points to 0? This action cannot be undone."
    );

    if (isConfirmed) {
      setIsResetting(true);
      try {
        const response = await ResetLeaderboardPoint();
        if (response && response.status === 200) {
          // Use a simple alert for success feedback
          window.alert("All leaderboard points have been reset successfully.");
          fetchLeaderboardData(); // Refetch data to update the view
        } else {
          throw new Error(response.data?.message || "Failed to reset points");
        }
      } catch (err) {
        console.error("Error resetting points:", err);
        // Use a simple alert for error feedback
        window.alert("An error occurred. Could not reset points.");
      } finally {
        setIsResetting(false);
      }
    }
  };

  // --- Render Logic ---
  if (loading && leaderboardData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mb-4" />
        <p className="text-gray-600 dark:text-gray-400">Loading Leaderboard...</p>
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
          icon={<Trophy />}
          head="Leaderboard Management"
          des="View, manage, and reset user leaderboard points."
        />

        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 p-4 sm:p-6 shadow-lg mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="relative flex-grow w-full md:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by user name or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleResetPoints}
              disabled={isResetting}
              className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors"
            >
              {isResetting ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <RotateCcw className="w-5 h-5" />
              )}
              <span>Reset All Points</span>
            </button>
          </div>
        </div>

        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border dark:border-slate-700 shadow-lg overflow-hidden">
          <div className="p-4 border-b dark:border-slate-700 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <Users className="mr-2 h-5 w-5" /> User Rankings
            </h3>
            <span className="text-sm text-gray-500">
              {filteredData.length} user(s) found
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-gray-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    User
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-700">
                {paginatedData.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-lg font-bold text-gray-800 dark:text-gray-200">
                        {entry.rank}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {entry.user.avatar_url ? (
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={entry.user.avatar_url}
                              alt={entry.user.user_name || ""}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                              <span className="text-sm font-semibold text-gray-500">
                                {entry.user.user_name?.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {entry.user.user_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            User ID: {entry.user.ID}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                        {entry.point.toLocaleString()}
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
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 border rounded-lg disabled:opacity-50 flex items-center gap-1 text-sm"
                >
                  <ChevronLeft size={16} />
                  <span className="hidden sm:inline">Previous</span>
                </button>
                <button
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 border rounded-lg disabled:opacity-50 flex items-center gap-1 text-sm"
                >
                  <span className="hidden sm:inline">Next</span>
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

export default LeaderboardAdminDashboard;
