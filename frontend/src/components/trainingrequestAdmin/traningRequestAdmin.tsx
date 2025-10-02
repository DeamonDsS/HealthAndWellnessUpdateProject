// file: TrainingRequestAdmin.tsx

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { useTrainingRequests } from "../quizData/hook/useTrainingRequests";
import { useUserName, useUserID } from "../pub/decodetoken";
import { CreateNotification } from "../../services/notification";

// Import Icons
import {
  FileText,
  CheckCircle,
  Settings,
  Dumbbell,
  Clock,
  XCircle,
  Search,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
// Import Sub-components
import { TabButton } from "./requestUi/TabButton";
import { RequestCard } from "./requestUi/RequestCard";
import { RequestModal } from "./requestUi/RequestModal";
import { Headdashbord } from "../pub/headdashbord";

// --- Configuration ---
const tabs = [
  { key: "A", label: "คำขอทั้งหมด", icon: <FileText className="w-4 h-4" /> },
  { key: "B", label: "รออนุมัติ", icon: <Clock className="w-4 h-4" /> },
  { key: "C", label: "อนุมัติแล้ว", icon: <CheckCircle className="w-4 h-4" /> },
  { key: "D", label: "ปฏิเสธ", icon: <XCircle className="w-4 h-4" /> },
  { key: "E", label: "จัดการ", icon: <Settings className="w-4 h-4" /> },
];

const statusMap = {
  A: null,
  B: "training_pending",
  C: "training_approved",
  D: "training_rejected",
  E: null, // Tab 'จัดการ' อาจแสดงทั้งหมดหรือมี logic เฉพาะ
};

// --- Main Component ---
const TrainingRequestAdmin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"A" | "B" | "C" | "D" | "E">("A");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const { t } = useTranslation("request_admin");

  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  const AdminUserName = useUserName();
  const AdminID = parseInt(useUserID() || "1", 10);

  const {
    requests,
    loading,
    error,
    approveRequest,
    rejectRequest,
    deleteRequest,
    refreshRequests,
  } = useTrainingRequests();

  // --- Memoized Calculations ---
  const counts = useMemo(
    () => ({
      pending: requests.filter((req) => req.Status.name === "training_pending")
        .length,
      approved: requests.filter(
        (req) => req.Status.name === "training_approved"
      ).length,
      rejected: requests.filter(
        (req) => req.Status.name === "training_rejected"
      ).length,
    }),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const statusToFilter = statusMap[activeTab];
    let filtered = statusToFilter
      ? requests.filter((req) => req.Status.name === statusToFilter)
      : requests;

    if (searchTerm) {
      filtered = filtered.filter(
        (req) =>
          req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          req.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return filtered;
  }, [requests, activeTab, searchTerm]);

  // --- Handlers ---
  const createAndSendNotification = async (request: any, keytext: string) => {
    const notificationContent = {
      key: keytext,
      options: {
        adminName: AdminUserName,
        title: request.title,
      },
    };
    await CreateNotification({
      content: JSON.stringify(notificationContent),
      target_id: request.ID,
      user_id: AdminID,
      receiver_id: request.user_id,
      target_type_id: 9,
      link: FNUrl + "/health/submission",
    });
  };

  const handleApprove = async (id: number, request: any) => {
    const success = await approveRequest(id);
    if (success) {
      setSelectedRequest(null);
      createAndSendNotification(request, "training_approved");
    }
  };

  const handleReject = async (id: number, request: any) => {
    const success = await rejectRequest(id);
    if (success) {
      setSelectedRequest(null);
      createAndSendNotification(request, "training_reject");
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm(t("delete_confirm"))) {
      await deleteRequest(id);
    }
  };

  // --- Animation Variants ---
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.5 } },
  };

  const listVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
  };

  // --- Render ---
  const renderContent = () => {
    if (loading)
      return (
        <div className="flex justify-center items-center p-20">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      );
    if (error)
      return (
        <div className="p-6 m-6 bg-red-50 text-red-700 rounded-lg">
          Error: {error}
        </div>
      );
    if (filteredRequests.length === 0) {
      return (
        <div className="text-center py-20">
          <FileText className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
            ไม่พบข้อมูล
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            ไม่พบคำขอที่ตรงกับเงื่อนไขของคุณ
          </p>
        </div>
      );
    }
    return (
      <motion.div
        variants={listVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" // <--- Updated line
      >
        {filteredRequests.map((request) => (
          <RequestCard
            key={request.ID}
            request={request}
            onViewDetails={() => setSelectedRequest(request)}
            onApprove={() => {
              if (typeof request.ID === "number") {
                handleApprove(request.ID, request);
              }
            }}
            onReject={() => {
              if (typeof request.ID === "number") {
                handleReject(request.ID, request);
              }
            }}
            onDelete={() => {
              if (typeof request.ID === "number") {
                handleDelete(request.ID);
              }
            }}
            showActions={activeTab === "B" || activeTab === "E"}
            isManageTab={activeTab === "E"}
          />
        ))}
      </motion.div>
    );
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-900 h-full text-gray-800 dark:text-gray-200"
    >
      <Headdashbord
        icon={<Dumbbell />}
        head={t("header_title")}
        des={t("header_description")}
      />

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto px-4 sm:px-0"> 
          {tabs.map((tab) => (
            <TabButton
              key={tab.key}
              label={tab.label}
              icon={tab.icon}
              isActive={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              count={
                tab.key === "B"
                  ? counts.pending
                  : tab.key === "C"
                  ? counts.approved
                  : tab.key === "D"
                  ? counts.rejected
                  : undefined
              }
            />
          ))}
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-6">
          {/* Search and Refresh Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
            <div className="relative w-full sm:flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="ค้นหาด้วยหัวข้อหรือรายละเอียด..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            <button
              onClick={refreshRequests}
              disabled={loading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              {t("refresh_button")}
            </button>
          </div>

          {/* Animated Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Modal */}
      <RequestModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </motion.div>
  );
};

export default TrainingRequestAdmin;
