import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  Filter,
  Eye,
  Check,
  X,
  Clock,
  Dumbbell,
  Apple,
  ChevronDown,
  BarChart3,
  CheckCircle,
  XCircle,
  AlertCircle,
  MessageSquare,
  Loader,
} from "lucide-react";
import {
  GetAllDailysubmissions,
  ApproveDailysubmission,
  RejectDailysubmission,
} from "../../services/dailysubmission";
import { useUserID, useUserName } from "../pub/decodetoken";
import { CreateNotification } from "../../services/notification";
import { Headdashbord } from "../pub/headdashbord";
import ImageViewerModal from "./ImageViewerModal";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

interface AdminDailysubmissionPayload {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt?: string | null;
  user_id: number;
  User: {
    user_name: string;
    email: string;
    avatar_url: string;
  };
  type: string;
  image_url: string;
  description: string;
  Reason: string;
  status_id: number;
  dailylog_id: number;
  reviewed_at?: string | null;
  Status: {
    ID: number;
    name: string;
    name_th: string;
  };
}

interface Submission {
  id: number;
  type: "exercise" | "food";
  imageUrl: string;
  description: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  userId: number;
  statusId: number;
  status: {
    id: number;
    name: "pending" | "approved" | "rejected";
    color: string;
  };
  user: {
    id: number;
    name: string;
    email: string;
    avatar?: string;
  };
  dailylogId: number;
  reason?: string;
}

const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const modalContentVariants = {
  hidden: { y: -50, opacity: 0, scale: 0.95 },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 30 },
  },
  exit: { y: 50, opacity: 0, scale: 0.95 },
} as const;

const getStatusColorAdvanced = (
  status: string
): { background: string; text: string } => {
  switch (status.toLowerCase()) {
    case "approved":
      return { background: "#10B981", text: "#FFFFFF" };
    case "rejected":
      return { background: "#EF4444", text: "#FFFFFF" };
    case "pending":
      return { background: "#F59E0B", text: "#FFFFFF" };
    case "under_review":
    case "reviewing":
      return { background: "#3B82F6", text: "#FFFFFF" };
    case "draft":
      return { background: "#6B7280", text: "#FFFFFF" };
    default:
      return { background: "#6B7280", text: "#FFFFFF" };
  }
};

const transformApiPayload = (
  payload: AdminDailysubmissionPayload[]
): Submission[] => {
  return payload.map((item) => ({
    id: item.ID,
    type: item.type as "exercise" | "food",
    imageUrl: item.image_url,
    description: item.description,
    reviewedAt: item.reviewed_at || null,
    createdAt: item.CreatedAt,
    updatedAt: item.UpdatedAt,
    userId: item.user_id,
    statusId: item.status_id,
    status: {
      id: item.Status.ID,
      name: getStatusNameFromId(item.status_id),
      color: getStatusColorAdvanced(getStatusNameFromId(item.status_id))
        .background,
    },
    user: {
      id: item.user_id,
      name: item.User.user_name,
      email: item.User.email,
      avatar: item.User.avatar_url,
    },
    dailylogId: item.dailylog_id,
    reason: item.Reason,
  }));
};

const getStatusNameFromId = (
  statusId: number
): "pending" | "approved" | "rejected" => {
  switch (statusId) {
    case 15:
      return "approved";
    case 16:
      return "rejected";
    case 14:
    default:
      return "pending";
  }
};

interface AdminDashboardProps {
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

interface ReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  title: string;
  action: "approve" | "reject";
  darkMode: boolean;
}

const ReasonModal: React.FC<ReasonModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  action,
  darkMode,
}) => {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!reason.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmit(reason);
      setReason("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          variants={modalBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          <div className={`${darkMode ? "dark" : ""}`}>
            <motion.div
              className="max-w-md w-full rounded-2xl p-6 bg-white dark:bg-gray-800"
              variants={modalContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* ... เนื้อหา Modal เหมือนเดิม ... */}
              <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
                {title}
              </h3>
              <p className="mb-4 text-gray-600 dark:text-gray-400">
                Please provide a reason for{" "}
                {action === "approve" ? "approving" : "rejecting"} this
                submission:
              </p>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter your reason..."
                rows={4}
                className="w-full p-3 border rounded-xl resize-none transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:placeholder-gray-400"
              />
              <div className="flex gap-3 mt-6">
                <button
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 rounded-xl transition-colors bg-gray-100 hover:bg-gray-200 text-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!reason.trim() || isSubmitting}
                  className={`flex-1 px-4 py-2 rounded-xl text-white transition-colors flex items-center justify-center gap-2 ${
                    action === "approve"
                      ? "bg-green-600 hover:bg-green-700 disabled:bg-green-400"
                      : "bg-red-600 hover:bg-red-700 disabled:bg-red-400"
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" /> Processing...
                    </>
                  ) : action === "approve" ? (
                    "Approve"
                  ) : (
                    "Reject"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  submission: Submission | null;
  darkMode: boolean;
  onViewImage: (imageUrl: string) => void; // <-- เพิ่ม prop สำหรับเปิดดูรูป
}

const DetailModal: React.FC<DetailModalProps> = ({
  isOpen,
  onClose,
  submission,
  darkMode,
  onViewImage,
}) => {
  if (!isOpen || !submission) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          variants={modalBackdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          <div className={`${darkMode ? "dark" : ""}`}>
            <motion.div
              className="w-full md:max-w-3xl lg:max-w-5xl xl:max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl"
              variants={modalContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="sticky top-0 p-6 border-b border-gray-200 dark:border-gray-700 bg-inherit rounded-t-2xl z-10">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    Submission Details
                  </h3>
                  <button
                    onClick={onClose}
                    className="p-2 rounded-lg transition-colors text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-6">
                  <img
                    src={submission.imageUrl}
                    alt="Submission"
                    className="w-full h-64 sm:h-72 md:h-80 lg:h-96 object-cover rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => onViewImage(submission.imageUrl)}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-6">
                  {/* Column 1: Description */}
                  <div className="lg:col-span-2">
                    <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                      Description
                    </h4>
                    <p className="text-base leading-relaxed text-gray-700 dark:text-gray-300">
                      {submission.description}
                    </p>

                    {submission.reason && (
                      <div className="mt-6">
                        <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                          Reason for Rejection
                        </h4>
                        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50">
                          <p className="text-sm text-red-800 dark:text-red-200">
                            {submission.reason}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Column 2: Info & Timestamps */}
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                        User Info
                      </h4>
                      <div className="flex items-center gap-3">
                        {submission.user.avatar ? (
                          <img
                            src={submission.user.avatar}
                            alt={submission.user.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-semibold bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200">
                            {submission.user.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-100">
                            {submission.user.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {submission.user.email}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                        Submission Info
                      </h4>
                      <div className="space-y-3">
                        <p className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                          <span>ID:</span>{" "}
                          <span className="font-mono text-gray-800 dark:text-gray-200">
                            {submission.id}
                          </span>
                        </p>
                        <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400">
                          <span>Type:</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                              submission.type === "exercise"
                                ? "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"
                                : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                            }`}
                          >
                            {submission.type === "exercise" ? (
                              <Dumbbell className="w-3 h-3" />
                            ) : (
                              <Apple className="w-3 h-3" />
                            )}
                            {submission.type.charAt(0).toUpperCase() +
                              submission.type.slice(1)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400">
                          <span>Status:</span>
                          <span
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white"
                            style={{ backgroundColor: submission.status.color }}
                          >
                            {submission.status.name === "approved" && (
                              <CheckCircle className="w-3 h-3" />
                            )}
                            {submission.status.name === "rejected" && (
                              <XCircle className="w-3 h-3" />
                            )}
                            {submission.status.name === "pending" && (
                              <AlertCircle className="w-3 h-3" />
                            )}
                            {submission.status.name.charAt(0).toUpperCase() +
                              submission.status.name.slice(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
                        Timestamps
                      </h4>
                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <p>
                          <span className="font-medium">Created:</span>{" "}
                          {formatDate(submission.createdAt)}
                        </p>
                        <p>
                          <span className="font-medium">Updated:</span>{" "}
                          {formatDate(submission.updatedAt)}
                        </p>
                        {submission.reviewedAt && (
                          <p>
                            <span className="font-medium">Reviewed:</span>{" "}
                            {formatDate(submission.reviewedAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const HealthSubmissionAdmin: React.FC<AdminDashboardProps> = ({
  darkMode = false,
}) => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "exercise" | "food">(
    "all"
  );
  const [selectedStatus, setSelectedStatus] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "status">(
    "newest"
  );
  const [showFilters, setShowFilters] = useState(false);
  const { t } = useTranslation("submission_admin")

  // --- State ใหม่สำหรับ ImageViewerModal ---
  const [imageViewer, setImageViewer] = useState<{
    isOpen: boolean;
    imageUrl: string;
  }>({ isOpen: false, imageUrl: "" });

  const AdminId = useUserID() ?? "0";
  if (!AdminId) {
    alert("User ID is missing.");
    // return; // ควรจะ return เพื่อหยุดการทำงาน
  }
  const numericId = parseInt(AdminId);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  const SenderName = useUserName();

  const [reasonModal, setReasonModal] = useState<{
    isOpen: boolean;
    submissionId: number | null;
    action: "approve" | "reject";
  }>({ isOpen: false, submissionId: null, action: "approve" });
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    submission: Submission | null;
  }>({ isOpen: false, submission: null });

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const response = await GetAllDailysubmissions();
      const transformedData = transformApiPayload(response.data);
      setSubmissions(transformedData);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ไม่ต้อง setIsLoading(true) ที่นี่แล้ว
    fetchSubmissions().finally(() => setLoading(false));
  }, []);

  const handleApproveReject = async (
    submissionId: number,
    action: "approve" | "reject",
    reason: string,
    user_id: number
  ) => {
    try {
      const res =
        action === "approve"
          ? await ApproveDailysubmission(submissionId, reason)
          : await RejectDailysubmission(submissionId, reason);

      // service ใช้ .catch(e => e.response) จึงไม่ throw ต้องเช็กสถานะเอง
      if (!res || res.status !== 200) {
        alert(res?.status === 409 ? "รายการนี้ถูกตัดสินไปแล้ว" : "ทำรายการไม่สำเร็จ");
        await fetchSubmissions();
        return;
      }

      // แต้ม +30 ให้ server เป็นคนเพิ่มตอน approve (res.data.points_awarded)
      if (action === "approve" && numericId != 1) {
        await CreateNotification({
          content: `${SenderName} ได้ตรวจสอบกิจกรรมของคุณเรียบร้อยแล้ว`,
          target_id: submissionId,
          user_id: numericId,
          receiver_id: user_id,
          target_type_id: 10,
          link: FNUrl + "/healthmain",
        });
      }
      await fetchSubmissions();
    } catch (error) {
      console.error(`Error ${action}ing submission:`, error);
    }
  };

  const openReasonModal = (
    submissionId: number,
    action: "approve" | "reject"
  ) => setReasonModal({ isOpen: true, submissionId, action });
  const closeReasonModal = () =>
    setReasonModal({ isOpen: false, submissionId: null, action: "approve" });

  const handleReasonSubmit = async (reason: string) => {
    if (reasonModal.submissionId) {
      const submission = submissions.find(
        (s) => s.id === reasonModal.submissionId
      );
      if (submission) {
        await handleApproveReject(
          reasonModal.submissionId,
          reasonModal.action,
          reason,
          submission.userId
        );
      }
    }
  };

  const openDetailModal = (submission: Submission) =>
    setDetailModal({ isOpen: true, submission });
  const closeDetailModal = () =>
    setDetailModal({ isOpen: false, submission: null });

  // --- Functions ใหม่สำหรับจัดการ ImageViewer ---
  const openImageViewer = (imageUrl: string) => {
    setImageViewer({ isOpen: true, imageUrl });
  };

  const closeImageViewer = () => {
    setImageViewer({ isOpen: false, imageUrl: "" });
  };

  const stats = useMemo(
    () => ({
      total: submissions.length,
      pending: submissions.filter((s) => s.status.name === "pending").length,
      approved: submissions.filter((s) => s.status.name === "approved").length,
      rejected: submissions.filter((s) => s.status.name === "rejected").length,
    }),
    [submissions]
  );

  const filteredAndSortedSubmissions = useMemo(() => {
    let filtered = submissions.filter((submission) => {
      const matchesSearch =
        submission.description
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        submission.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        submission.user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType =
        selectedType === "all" || submission.type === selectedType;
      const matchesStatus =
        selectedStatus === "all" || submission.status.name === selectedStatus;
      return matchesSearch && matchesType && matchesStatus;
    });
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "status":
          return a.status.name.localeCompare(b.status.name);
        default:
          return 0;
      }
    });
    return filtered;
  }, [submissions, searchTerm, selectedType, selectedStatus, sortBy]);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  const getStatusIcon = (status: string) =>
    status === "approved" ? (
      <CheckCircle className="w-4 h-4" />
    ) : status === "rejected" ? (
      <XCircle className="w-4 h-4" />
    ) : (
      <AlertCircle className="w-4 h-4" />
    );
  const getTypeIcon = (type: string) =>
    type === "exercise" ? (
      <Dumbbell className="w-4 h-4" />
    ) : (
      <Apple className="w-4 h-4" />
    );

  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center transition-colors duration-300 bg-gray-50 dark:bg-gray-900`}
      >
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-600 dark:text-gray-400" />
          <p className="text-gray-600 dark:text-gray-400">
            Loading submissions...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        darkMode ? "dark" : ""
      } min-h-screen bg-gray-50 dark:bg-gray-900`}
    >
      <div className="p-6 text-gray-800 dark:text-gray-200">
        <Headdashbord
          icon={<MessageSquare />}
          head={t("header_title")}
          des={t("header_description")}
        />
        <div className="flex items-center justify-between mb-0"></div>

        <div className="max-w-7xl mx-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="p-6 rounded-2xl border transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t("stat_total")}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.total}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t("stat_pending")}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.pending}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-yellow-100 text-yellow-600 dark:bg-yellow-900 dark:text-yellow-400">
                  <Clock className="w-6 h-6" />
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t("stat_approved")}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.approved}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400">
                  <CheckCircle className="w-6 h-6" />
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t("stat_rejected")}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.rejected}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400">
                  <XCircle className="w-6 h-6" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border p-6 mb-8 transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-600 dark:text-gray-400" />
                <input
                  type="text"
                  placeholder="Search submissions, users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border rounded-xl transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:placeholder-gray-400"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-3 rounded-xl transition-colors bg-gray-100 hover:bg-gray-200 text-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300"
              >
                <Filter className="w-5 h-5" />
                Filters
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showFilters ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {showFilters && (
              <div className="mt-6 pt-6 border-t transition-colors border-gray-200 dark:border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                      Type
                    </label>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-lg transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-gray-300 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                    >
                      <option value="all">All Types</option>
                      <option value="exercise">Exercise</option>
                      <option value="food">Food</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                      Status
                    </label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-lg transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-gray-300 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                      Sort By
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-lg transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-gray-300 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="status">By Status</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mb-6">
            <p className="text-gray-600 dark:text-gray-400">
              Showing {filteredAndSortedSubmissions.length} of{" "}
              {submissions.length} submissions
            </p>
          </div>

          <div className="rounded-2xl border overflow-hidden transition-colors bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b transition-colors bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      Submission
                    </th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      User
                    </th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      Type
                    </th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      Status
                    </th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      Date
                    </th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600 dark:text-gray-300">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedSubmissions.map((submission) => (
                    <tr
                      key={submission.id}
                      className="border-b transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <img
                            src={submission.imageUrl}
                            alt="Submission"
                            className="w-12 h-12 rounded-lg object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => openDetailModal(submission)}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate text-gray-900 dark:text-gray-100">
                              {submission.description.substring(0, 50)}
                              {submission.description.length > 50 ? "..." : ""}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              ID: {submission.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {submission.user.avatar ? (
                            <img
                              src={submission.user.avatar}
                              alt={submission.user.name}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200">
                              {submission.user.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              {submission.user.name}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {submission.user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                            submission.type === "exercise"
                              ? "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"
                              : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                          }`}
                        >
                          {getTypeIcon(submission.type)}
                          {submission.type.charAt(0).toUpperCase() +
                            submission.type.slice(1)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div
                          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium text-white"
                          style={{ backgroundColor: submission.status.color }}
                        >
                          {getStatusIcon(submission.status.name)}
                          {submission.status.name.charAt(0).toUpperCase() +
                            submission.status.name.slice(1)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="text-sm text-gray-900 dark:text-gray-100">
                            {formatDate(submission.createdAt)}
                          </p>
                          {submission.reviewedAt && (
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              Reviewed: {formatDate(submission.reviewedAt)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openDetailModal(submission)}
                            className="p-2 rounded-lg transition-colors text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-700"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {submission.status.name === "pending" && (
                            <>
                              <button
                                onClick={() =>
                                  openReasonModal(submission.id, "approve")
                                }
                                className="p-2 rounded-lg text-green-600 hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                                title="Approve"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  openReasonModal(submission.id, "reject")
                                }
                                className="p-2 rounded-lg text-red-600 hover:bg-red-100 dark:hover:bg-red-900 transition-colors"
                                title="Reject"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredAndSortedSubmissions.length === 0 && (
            <div className="text-center py-12">
              <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 bg-gray-100 dark:bg-gray-800">
                <Search className="w-12 h-12 text-gray-600 dark:text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-gray-100">
                No submissions found
              </h3>
              <p className="mb-6 text-gray-600 dark:text-gray-400">
                Try adjusting your search or filter criteria
              </p>
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedType("all");
                  setSelectedStatus("all");
                }}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        <ReasonModal
          isOpen={reasonModal.isOpen}
          onClose={closeReasonModal}
          onSubmit={handleReasonSubmit}
          title={
            reasonModal.action === "approve"
              ? "Approve Submission"
              : "Reject Submission"
          }
          action={reasonModal.action}
          darkMode={darkMode}
        />

        <DetailModal
          isOpen={detailModal.isOpen}
          onClose={closeDetailModal}
          submission={detailModal.submission}
          darkMode={darkMode}
          onViewImage={openImageViewer} // <-- ส่ง function ไปให้ DetailModal
        />

        <ImageViewerModal
          isOpen={imageViewer.isOpen}
          onClose={closeImageViewer}
          imageUrl={imageViewer.imageUrl}
        />
      </div>
    </div>
  );
};

export default HealthSubmissionAdmin;
