// src/pages/user/UserChatHistory.tsx

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Search,
  Eye,
  Clock,
  User,
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sun,
  Moon,
  RefreshCw,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import UserConversationModal from "./UserConversationModal";
import {
  deleteConversationAPI,
  fetchUserConversationsAPI,
  UserConversation,
} from "../../services/service-chatbot/userChatHistoryService";

const UserChatHistory: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("userHistory");

  const [allConversations, setAllConversations] = useState<UserConversation[]>(
    []
  );
  const [filteredConversations, setFilteredConversations] = useState<
    UserConversation[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedConversation, setSelectedConversation] =
    useState<UserConversation | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<number | null>(null);
  const [isProcessingDelete, setIsProcessingDelete] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const toggleTheme = () => setDarkMode((prev) => !prev);

  const itemsPerPage = 5;

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUserConversationsAPI();
      setAllConversations(data);
    } catch (err: any) {
      setError(err.message || t("errors.loadHistoryFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadConversations();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  useEffect(() => {
    const lowercasedFilter = searchTerm.toLowerCase();
    const filteredData = allConversations.filter(
      (conv) =>
        conv.initial_complaint.toLowerCase().includes(lowercasedFilter) ||
        new Date(conv.started_at)
          .toLocaleDateString(i18n.language, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
          .toLowerCase()
          .includes(lowercasedFilter)
    );
    setFilteredConversations(filteredData);
    setCurrentPage(1);
  }, [searchTerm, allConversations, i18n.language]);

  const handleViewDetails = (conversation: UserConversation) => {
    setSelectedConversation(conversation);
    setIsModalOpen(true);
  };

  const handleDeleteRequest = (sessionId: number) => {
    setSessionToDelete(sessionId);
    setShowConfirmModal(true);
  };

  const confirmDelete = async () => {
    if (!sessionToDelete) return;
    setIsProcessingDelete(true);
    setError(null);
    try {
      await deleteConversationAPI(sessionToDelete);
      setAllConversations((prev) =>
        prev.filter((c) => c.session_id !== sessionToDelete)
      );
    } catch (err: any) {
      setError(err.message || t("errors.deleteFailed"));
    } finally {
      setIsProcessingDelete(false);
      setShowConfirmModal(false);
      setSessionToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowConfirmModal(false);
    setSessionToDelete(null);
  };

  const totalPages = Math.ceil(filteredConversations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentConversations = filteredConversations.slice(
    startIndex,
    endIndex
  );

  if (loading && !isRefreshing) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 p-4 md:p-8">
        {/* Loading Skeleton */}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-slate-900 dark:to-indigo-900 p-4 md:p-8 text-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              {t("header.title")}
            </h1>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              onClick={() => navigate("/")}
              className="flex items-center space-x-2 px-4 py-3 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm text-gray-800 dark:text-gray-200 rounded-xl hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700 font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t("header.backButton")}</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-3 rounded-xl bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm text-gray-800 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700"
              title={t("header.toggleTheme")}
            >
              {darkMode ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 font-medium"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {isRefreshing ? t("header.refreshing") : t("header.refresh")}
              </span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
            <input
              type="text"
              placeholder={t("search.placeholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-600 bg-white/50 dark:bg-gray-700/50 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div
            className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl relative mb-6 flex items-center gap-4"
            role="alert"
          >
            <AlertCircle className="w-6 h-6" />
            <div>
              <strong className="font-bold">{t("errors.title")}</strong>
              <span className="block sm:inline ml-2">{error}</span>
            </div>
          </div>
        )}

        {/* Conversation List */}
        <div className="space-y-6">
          {currentConversations.map((conversation) => (
            <div
              key={conversation.session_id}
              className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6 hover:shadow-2xl hover:scale-[1.01] transition-all duration-300"
            >
              <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
                <div className="flex items-start gap-5 flex-1">
                  {/* --- ICON (No Profile Picture) --- */}
                  <div className="flex-1 min-w-0">
                    <h3
                      className="text-xl font-semibold text-gray-900 dark:text-white mb-2 truncate"
                      title={conversation.initial_complaint}
                    >
                      {conversation.initial_complaint || t("card.noTopic")}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-gray-600 dark:text-gray-400 mb-3">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        <span className="text-base">
                          {new Date(conversation.started_at).toLocaleDateString(
                            i18n.language,
                            { year: "numeric", month: "long", day: "numeric" }
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-5 h-5" />
                        <span className="text-base">
                          {t("card.messageCount", {
                            count: conversation.message_count,
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="text-gray-500 dark:text-gray-500 text-sm flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>
                        {t("card.lastUpdated")}:{" "}
                        {new Date(conversation.last_updated).toLocaleString(
                          i18n.language,
                          {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex-shrink-0 w-full sm:w-auto flex items-center justify-center gap-3">
                  <button
                    onClick={() => handleViewDetails(conversation)}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl font-medium text-lg"
                  >
                    <Eye className="w-5 h-5" /> {t("card.viewDetails")}
                  </button>
                  <button
                    onClick={() => handleDeleteRequest(conversation.session_id)}
                    disabled={
                      isProcessingDelete &&
                      sessionToDelete === conversation.session_id
                    }
                    className="p-3 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    title={t("card.deleteTooltip")}
                  >
                    {isProcessingDelete &&
                    sessionToDelete === conversation.session_id ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
                    ) : (
                      <Trash2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 mt-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                {t("pagination.showing", {
                  start: startIndex + 1,
                  end: Math.min(endIndex, filteredConversations.length),
                  total: filteredConversations.length,
                })}
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium px-2 text-gray-700 dark:text-gray-300">
                  {t("pagination.page", {
                    current: currentPage,
                    total: totalPages,
                  })}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modals */}
        {selectedConversation && (
          <UserConversationModal
            conversation={selectedConversation}
            isOpen={isModalOpen}
            onClose={() => {
              setIsModalOpen(false);
              setSelectedConversation(null);
            }}
            onDelete={handleDeleteRequest}
          />
        )}

        {showConfirmModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 text-center sm:p-0">
              <div
                className="fixed inset-0 transition-opacity bg-black/50 backdrop-blur-sm"
                onClick={cancelDelete}
              />
              <div className="inline-block px-6 pt-6 pb-6 overflow-hidden text-left align-bottom transition-all transform bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-2xl shadow-2xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-200 dark:border-gray-700">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-14 w-14 rounded-2xl sm:mx-0 sm:h-12 sm:w-12 shadow-lg bg-gradient-to-br from-red-100 to-red-200 dark:from-red-900 dark:to-red-800">
                    <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                    <h3 className="text-xl leading-6 font-bold text-gray-900 dark:text-white mb-2">
                      {t("deleteModal.title")}
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                        {t("deleteModal.body")}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 sm:mt-4 sm:flex sm:flex-row-reverse gap-3">
                  <button
                    type="button"
                    disabled={isProcessingDelete}
                    onClick={confirmDelete}
                    className="w-full inline-flex justify-center items-center rounded-xl border border-transparent shadow-lg px-6 py-3 text-base font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 focus:ring-red-500"
                  >
                    {isProcessingDelete ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        {t("deleteModal.deleting")}
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        {t("deleteModal.confirm")}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isProcessingDelete}
                    onClick={cancelDelete}
                    className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-300 dark:border-gray-600 shadow-sm px-6 py-3 bg-white dark:bg-gray-700 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {t("deleteModal.cancel")}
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

export default UserChatHistory;
