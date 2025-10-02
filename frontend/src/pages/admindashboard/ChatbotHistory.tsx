import React, { useState, useEffect, useCallback } from "react";
import {
  MessageSquare,
  Search,
  Eye,
  Clock,
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Trash2,
  RefreshCw,
  Filter,
  Calendar,
} from "lucide-react";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation
import ConversationModal from "../../components/chatbot-test/ConversationModal";
import { GetUsersById } from "../../services/auth";
import { User } from "../../interface/auth"; // สมมติว่ามี interface นี้
import {
  getDashboardCards,
  getConversationHistory,
  softDeleteSessions,
  restoreSessions,
} from "../../services/chatbot/Dashboard";
import { ConversationHistoryItem } from "./../../interface/chatbot-test/IChatbot";
import { DashboardCardsResponse } from "./../../interface/chatbot-test/IChatbot";
import { Headdashbord } from "../../components/pub/headdashbord";


function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

const ChatHistory: React.FC = () => {
  // 2. เรียกใช้ useTranslation hook และระบุ namespace
  const { t } = useTranslation(["chatHistory"]);

  const [stats, setStats] = useState<DashboardCardsResponse>({
    total_conversations: 0,
    critical_cases: 0,
    pending_review: 0,
    resolved: 0,
  });
  const [sessions, setSessions] = useState<ConversationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(""); // Default to empty for "All Active"
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSession, setSelectedSession] =
    useState<ConversationHistoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "delete" | "restore" | null
  >(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [patientProfiles, setPatientProfiles] = useState<Record<string, User>>({}); 

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode((prev) => !prev);

  const itemsPerPage = 10;
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const extractNumericId = (idString: string): string | null => {
  if (!idString) return null;
  const match = idString.match(/\d+$/); // หาตัวเลขที่อยู่ท้ายสุดของ string
  if (!match) return null;
  return parseInt(match[0], 10).toString(); // แปลงเป็นตัวเลขแล้วกลับเป็น string เพื่อตัด '0' นำหน้า
};

  const fetchData = useCallback(async () => {
    setLoading(true);
    setSelectedIds(new Set());
    try {
      const [cardsData, historyData] = await Promise.all([
        getDashboardCards(),
        getConversationHistory(statusFilter, debouncedSearchTerm),
      ]);
      setStats(cardsData);
      setSessions(historyData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
      setCurrentPage(1);
    }
  }, [statusFilter, debouncedSearchTerm]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ChatHistory.tsx (แก้ไขฟังก์ชันเดิม)

const fetchPatientProfile = useCallback(async (patientUserId: string) => {
  // ใช้ patientUserId ตัวเต็ม ('user_007') เป็น key ในการเช็ค state
  if (patientProfiles[patientUserId]) {
    return;
  }

  // --- ส่วนที่แก้ไข ---
  const numericId = extractNumericId(patientUserId);

  // ถ้าแปลง ID ไม่ได้ ก็ไม่ต้องทำอะไรต่อ
  if (!numericId) {
    console.warn(`Could not extract numeric ID from: ${patientUserId}`);
    return;
  }
  // --- จบส่วนที่แก้ไข ---

  try {
    // ส่ง numericId ("7") ไปให้ API
    const response = await GetUsersById(numericId);
    if (response && response.data) {
      // แต่ตอนเก็บใน state ให้ใช้ patientUserId ตัวเต็ม ('user_007') เป็น key เหมือนเดิม
      // เพื่อให้ตอนแสดงผลในตารางสามารถหาเจอได้ง่ายๆ
      setPatientProfiles(prevProfiles => ({
        ...prevProfiles,
        [patientUserId]: response.data,
      }));
    }
  } catch (error) {
    console.error(`Failed to fetch profile for ID ${numericId} (from ${patientUserId}):`, error);
  }
}, [patientProfiles]);

useEffect(() => {
  if (sessions.length > 0) {
    sessions.forEach(session => {
      // เช็คด้วย key ตัวเต็ม 'user_007'
      if (session.patient_user_id && !patientProfiles[session.patient_user_id]) {
        // ส่ง 'user_007' ไปให้ฟังก์ชัน
        fetchPatientProfile(session.patient_user_id);
      }
    });
  }
}, [sessions, fetchPatientProfile, patientProfiles]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setTimeout(() => setIsRefreshing(false), 300);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allIds = new Set(currentSessions.map((s) => s.session_id));
      setSelectedIds(allIds);
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: number) => {
    const newSelectedIds = new Set(selectedIds);
    if (newSelectedIds.has(id)) {
      newSelectedIds.delete(id);
    } else {
      newSelectedIds.add(id);
    }
    setSelectedIds(newSelectedIds);
  };

  const confirmBulkAction = async () => {
    if (!confirmAction) return;
    setIsProcessing(true);
    try {
      if (confirmAction === "delete") {
        await softDeleteSessions(Array.from(selectedIds));
      } else if (confirmAction === "restore") {
        await restoreSessions(Array.from(selectedIds));
      }
      await fetchData();
    } catch (error) {
      console.error(`Failed to ${confirmAction} sessions:`, error);
    } finally {
      setIsProcessing(false);
      setShowConfirmModal(false);
      setConfirmAction(null);
    }
  };

  const cancelBulkAction = () => {
    setShowConfirmModal(false);
    setConfirmAction(null);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setConfirmAction("delete");
    setShowConfirmModal(true);
  };

  const handleBulkRestore = () => {
    if (selectedIds.size === 0) return;
    setConfirmAction("restore");
    setShowConfirmModal(true);
  };

  const getStatusChip = (status: string) => {
    const baseClasses =
      "inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full transition-colors duration-200";

    if (status === "Critical") {
      return (
        <span
          className={`${baseClasses} bg-gradient-to-r from-red-100 to-red-200 dark:from-red-900 dark:to-red-800 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-600 shadow-sm`}
        >
          <AlertTriangle className="w-3 h-3 mr-1.5" />
          {t("statusCritical")}
        </span>
      );
    } else if (
      status === "Pending" ||
      status === "Active" ||
      status === "AdminMode"
    ) {
      return (
        <span
          className={`${baseClasses} bg-gradient-to-r from-yellow-100 to-yellow-200 dark:from-yellow-900 dark:to-yellow-800 text-yellow-800 dark:text-yellow-200 border border-yellow-300 dark:border-yellow-600 shadow-sm`}
        >
          <Clock className="w-3 h-3 mr-1.5" />
          {t("statusPending")}
        </span>
      );
    } else {
      return (
        <span
          className={`${baseClasses} bg-gradient-to-r from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 text-green-800 dark:text-green-200 border border-green-300 dark:border-green-600 shadow-sm`}
        >
          <CheckCircle className="w-3 h-3 mr-1.5" />
          {t("statusResolved")}
        </span>
      );
    }
  };

  const getHealthScoreColor = (score?: number) => {
    if (score === undefined) return "text-gray-500 dark:text-gray-400";
    if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
    if (score >= 20) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const getHealthScoreBg = (score?: number) => {
    if (score === undefined) return "bg-gray-500";
    if (score >= 80) return "bg-emerald-500";
    if (score >= 20) return "bg-amber-500";
    return "bg-red-500";
  };

  const handleViewDetails = (session: ConversationHistoryItem) => {
    setSelectedSession(session);
    setIsModalOpen(true);
  };

  const totalPages = Math.ceil(sessions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentSessions = sessions.slice(startIndex, endIndex);
  const isAllSelected =
    currentSessions.length > 0 &&
    currentSessions.every((session) => selectedIds.has(session.session_id));
  const isPartiallySelected =
    currentSessions.some((session) => selectedIds.has(session.session_id)) &&
    !isAllSelected;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-slate-900 dark:to-indigo-900 p-6">
        <div className="animate-pulse max-w-full mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-lg w-80 mb-2"></div>
              <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-64"></div>
            </div>
            <div className="flex space-x-3">
              <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
              <div className="h-10 w-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg"
              >
                <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
              </div>
            ))}
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 mb-8 shadow-lg">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
            <div className="space-y-4">
              {[...Array(itemsPerPage)].map((_, i) => (
                <div
                  key={i}
                  className="h-16 bg-gray-200 dark:bg-gray-700 rounded-xl"
                ></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-slate-900 dark:to-indigo-900 p-6 text-gray-900 dark:text-gray-100">
      <div className="max-w-full mx-auto">
        <Headdashbord
      icon={<MessageSquare className="w-7 h-7 text-white" />}
      head={t("dashboardTitle")}
      des={t("dashboardSubtitle")}
    >
      {/* ปุ่ม Refresh จะถูกส่งเข้าไปเป็น children */}
      <button
        onClick={handleRefresh}
        disabled={isRefreshing}
        className="flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 font-medium"
      >
        <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
        <span className="hidden lg:inline">{isRefreshing ? t("refreshing") : t("refresh")}</span>
      </button>
    </Headdashbord>



        {selectedIds.size > 0 && (
          <div className="sticky top-4 z-20 mb-6 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-xl rounded-2xl p-4 flex items-center justify-between border border-blue-200 dark:border-blue-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold">
                {selectedIds.size}
              </div>
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {t(selectedIds.size > 1 ? "itemsSelected" : "itemSelected", {
                  count: selectedIds.size,
                })}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              {statusFilter === "trash" ? (
                <button
                  onClick={handleBulkRestore}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg"
                >
                  <RotateCw className="w-4 h-4" />
                  {isProcessing ? t("restoring") : t("restoreSelected")}
                </button>
              ) : (
                <button
                  onClick={handleBulkDelete}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-pink-600 rounded-xl hover:from-red-600 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg"
                >
                  <Trash2 className="w-4 h-4" />
                  {isProcessing ? t("movingToTrash") : t("moveToTrash")}
                </button>
              )}
              <button
                onClick={() => setSelectedIds(new Set())}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-600 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-500 transition-all duration-200"
              >
                {t("cancel")}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {t("totalConversations")}
                </p>
                <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  {stats.total_conversations.toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {t("criticalCases")}
                </p>
                <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                  {stats.critical_cases.toLocaleString()}
                </p>
                <div className="flex items-center text-xs text-red-600 dark:text-red-400 mt-1">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  <span>{t("requiresAttention")}</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {t("pendingReview")}
                </p>
                <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.pending_review.toLocaleString()}
                </p>
                <div className="flex items-center text-xs text-amber-600 dark:text-amber-400 mt-1">
                  <Clock className="w-3 h-3 mr-1" />
                  <span>{t("inQueue")}</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 hover:transform hover:scale-105 transition-all duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {t("resolved")}
                </p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.resolved.toLocaleString()}
                </p>
                <div className="flex items-center text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  <span>{t("successfullyHandled")}</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-600 bg-white/50 dark:bg-gray-700/50 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 dark:placeholder-gray-500 backdrop-blur-sm"
              />
            </div>
            <div className="flex space-x-3">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pl-10 pr-8 py-4 border border-gray-200 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 transition-all duration-200 backdrop-blur-sm appearance-none cursor-pointer"
                >
                  <option value="">{t("allActive")}</option>
                  <option value="Critical">{t("critical")}</option>
                  <option value="Pending">{t("pending")}</option>
                  <option value="Resolved">{t("resolved")}</option>
                  <option value="trash">{t("trash")}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                {t("conversationHistory")} ({sessions.length.toLocaleString()}{" "}
                {t("results")})
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isPartiallySelected;
                      }}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableId")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tablePatient")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableInitialComplaint")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableHealthScore")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableMessages")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableStatus")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableLastUpdated")}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {t("tableActions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                {currentSessions.map((session, index) => {
                   const profile = patientProfiles[session.patient_user_id];
                   return (
                  <tr
                    key={session.session_id}
                    className={`hover:bg-blue-50 dark:hover:bg-gray-700/50 transition-all duration-200 ${
                      selectedIds.has(session.session_id)
                        ? "bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-300 dark:ring-blue-600"
                        : ""
                    } ${
                      index % 2 === 0
                        ? "bg-white/30 dark:bg-gray-800/30"
                        : "bg-gray-50/30 dark:bg-gray-700/30"
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(session.session_id)}
                        onChange={() => handleSelectOne(session.session_id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                      {session.session_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-800">
                          {profile && profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={session.patient_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-sm font-bold">
                {session.patient_name.charAt(0)}
              </span>
            )}
                        </div>
                        <div className="ml-4">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {session.patient_name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                            {session.patient_user_id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <div
                        className="text-sm text-gray-900 dark:text-white truncate font-medium"
                        title={session.initial_complaint}
                      >
                        {session.initial_complaint}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {t("startedAt")}:{" "}
                        {new Date(session.started_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`text-sm font-bold ${getHealthScoreColor(
                            session.health_score
                          )}`}
                        >
                          {session.health_score}/100
                        </div>
                        <div className="flex-1">
                          <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${getHealthScoreBg(
                                session.health_score
                              )}`}
                              style={{ width: `${session.health_score}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white font-bold flex items-center">
                        <MessageSquare className="w-4 h-4 mr-1 text-blue-500" />
                        {session.message_count}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusChip(session.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {new Date(session.last_updated).toLocaleDateString()}
                        </span>
                        <span className="text-xs">
                          {new Date(session.last_updated).toLocaleTimeString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => handleViewDetails(session)}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-xs font-medium rounded-xl text-white bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 shadow-md hover:shadow-lg"
                      >
                        <Eye className="w-3 h-3 mr-1.5" />
                        {t("viewDetails")}
                      </button>
                    </td>
                  </tr>
)})}
              </tbody>
            </table>
          </div>

                      {/* --- Pagination Responsive --- */}
          {totalPages > 1 && (
            <div className="px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                {/* --- แสดงผลบนจอใหญ่ (sm ขึ้นไป) --- */}
                <p className="text-sm text-gray-600 dark:text-gray-400 hidden sm:block">
                  {t("showing")} <span className="font-semibold">{startIndex + 1}</span> {t("to")} <span className="font-semibold">{Math.min(endIndex, sessions.length)}</span> {t("of")} <span className="font-semibold">{sessions.length.toLocaleString()}</span> {t("results")}
                </p>
                
                {/* --- แสดงผลทุกขนาดจอ --- */}
                <div className="flex-1 sm:flex-none flex justify-between sm:justify-end items-center gap-2">
                  <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                    disabled={currentPage === 1} 
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  
                  <span className="text-sm font-medium">
                    {/* ใช้ t() จาก namespace อื่นสำหรับคำว่า "หน้า" และ "จาก" */}
                    {t('pagination_page')} {currentPage} {t('pagination_of')} {totalPages}
                  </span>

                  <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                    disabled={currentPage === totalPages} 
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {selectedSession && (
  <ConversationModal
    session={selectedSession}
    isOpen={isModalOpen}
    onClose={() => {
      setIsModalOpen(false);
      setSelectedSession(null);
    }}
    onStatusChange={fetchData}
    patientProfile={patientProfiles[selectedSession.patient_user_id]}
    // --- เพิ่มบรรทัดนี้เข้าไป ---
    patientUserId={selectedSession.patient_user_id} 
  />
)}

        {showConfirmModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 transition-opacity bg-black/50 backdrop-blur-sm"
                onClick={cancelBulkAction}
              />
              <div className="inline-block px-6 pt-6 pb-6 overflow-hidden text-left align-bottom transition-all transform bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-2xl shadow-2xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-200 dark:border-gray-700">
                <div className="sm:flex sm:items-start">
                  <div
                    className={`mx-auto flex-shrink-0 flex items-center justify-center h-14 w-14 rounded-2xl sm:mx-0 sm:h-12 sm:w-12 shadow-lg ${
                      confirmAction === "delete"
                        ? "bg-gradient-to-br from-red-100 to-red-200 dark:from-red-900 dark:to-red-800"
                        : "bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800"
                    }`}
                  >
                    {confirmAction === "delete" ? (
                      <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
                    ) : (
                      <RotateCw className="h-6 w-6 text-green-600 dark:text-green-400" />
                    )}
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                    <h3 className="text-xl leading-6 font-bold text-gray-900 dark:text-white mb-2">
                      {confirmAction === "delete"
                        ? t("confirmDeleteTitle")
                        : t("confirmRestoreTitle")}
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                        {confirmAction === "delete"
                          ? t("confirmDeleteBody", { count: selectedIds.size })
                          : t("confirmRestoreBody", {
                              count: selectedIds.size,
                            })}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 sm:mt-4 sm:flex sm:flex-row-reverse gap-3">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={confirmBulkAction}
                    className={`w-full inline-flex justify-center items-center rounded-xl border border-transparent shadow-lg px-6 py-3 text-base font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ${
                      confirmAction === "delete"
                        ? "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 focus:ring-red-500"
                        : "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 focus:ring-green-500"
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        {confirmAction === "delete"
                          ? t("movingToTrash")
                          : t("restoring")}
                      </>
                    ) : (
                      <>
                        {confirmAction === "delete" ? (
                          <>
                            <Trash2 className="w-4 h-4 mr-2" />
                            {t("confirmDeleteButton")}
                          </>
                        ) : (
                          <>
                            <RotateCw className="w-4 h-4 mr-2" />
                            {t("confirmRestoreButton")}
                          </>
                        )}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={cancelBulkAction}
                    className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-300 dark:border-gray-600 shadow-sm px-6 py-3 bg-white dark:bg-gray-700 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {t("cancel")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatHistory;
