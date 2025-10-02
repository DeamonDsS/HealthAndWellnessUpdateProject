import React, { useState, useEffect, useRef } from "react";
import {
  X,
  User,
  Bot,
  Clock,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Send,
  Shield,
  Activity,
  Calendar,
  Hash,
  TrendingUp,
  Eye,
  FileText,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { AiOutlineDislike, AiOutlineLike } from "react-icons/ai";
import { useTranslation } from "react-i18next";
import {
  getConversationDetails,
  updateConversationStatus,
  sendAdminReply,
} from "../../services/chatbot/Dashboard";
import type { User as UserProfile } from "../../interface/auth";
import chatboticon from "./../../assets/chatbot/logo-chatbot.png";
import { CreateNotification } from "../../services/notification"; // ตรวจสอบ path ให้ถูกต้อง
import { useUserID } from "../pub/decodetoken"; // ตรวจสอบ path ให้ถูกต้อง
import { toast } from "sonner"; // Optional: สำหรับแสดง feedback


// Interfaces
interface Message {
  ID: number;
  role: "user" | "assistant" | "admin";
  content: string;
  sources?: string[];
  feedbackStatus?: number;
  CreatedAt?: string;
}

interface ConversationHistoryItem {
  session_id: number;
  patient_name: string;
  message_count: number;
  started_at: string;
  last_updated: string;
  status: "Critical" | "Pending" | "Resolved" | "Active" | "AdminMode";
  health_score: number;
}

interface ConversationModalProps {
  session: ConversationHistoryItem;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: () => void;
  patientProfile?: UserProfile;
  patientUserId: string; // เพิ่ม prop นี้เข้ามา
}

const ConversationModal: React.FC<ConversationModalProps> = ({
  session,
  isOpen,
  onClose,
  onStatusChange,
  patientProfile,
  patientUserId
}) => {
  const { t } = useTranslation(["conversationModal"]);
  const adminId = useUserID();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [adminInput, setAdminInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);
  const optimisticIdRef = useRef<number | null>(null);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    getConversationDetails(session.session_id)
      .then((initialMessages) => {
        const formatted: Message[] = initialMessages.map((msg: any) => ({
          ID: msg.ID,
          role: msg.Role?.toLowerCase(),
          content: msg.Content,
          sources: msg.Sources ? JSON.parse(msg.Sources) : [],
          feedbackStatus: msg.FeedbackStatus || 0,
          CreatedAt: msg.CreatedAt,
        }));
        setMessages(formatted);
      })
      .catch((err) => console.error("Failed to fetch initial messages:", err))
      .finally(() => setLoading(false));

    const token = localStorage.getItem("token");
    if (!token) {
      console.error("Auth token not found for WebSocket.");
      return;
    }

    const wsUrl =
      import.meta.env.VITE_WS_URL +
      `/ws/chat?sessionId=${session.session_id}&token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () =>
      console.log(`[Admin WS] Connected to Session ID: ${session.session_id}`);
    ws.onerror = (error) => console.error("[Admin WS] Error:", error);
    ws.onclose = (event) =>
      console.log(
        `[Admin WS] Disconnected from Session ID: ${session.session_id}`,
        event
      );

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (!data.payload) return;

        const payload = data.payload;
        const messageRole = payload.Role?.toLowerCase() || "user";

        const newMessage: Message = {
          ID: payload.ID,
          role: messageRole,
          content: payload.Content,
          sources:
            payload.Sources && typeof payload.Sources === "string"
              ? JSON.parse(payload.Sources)
              : [],
          feedbackStatus: payload.FeedbackStatus || 0,
          CreatedAt: payload.CreatedAt,
        };

        setMessages((prev) => {
          if (data.type === "admin_reply" && optimisticIdRef.current) {
            const optimisticId = optimisticIdRef.current;
            const existingMsgIndex = prev.findIndex(
              (msg) => msg.ID === optimisticId
            );

            if (existingMsgIndex !== -1) {
              optimisticIdRef.current = null;
              const updatedMessages = [...prev];
              updatedMessages[existingMsgIndex] = newMessage;
              return updatedMessages;
            }
          }

          const isDuplicate = prev.some((msg) => msg.ID === newMessage.ID);
          if (!isDuplicate) {
            return [...prev, newMessage];
          }

          return prev;
        });
      } catch (error) {
        console.error("[Admin WS] Error processing message:", error);
      }
    };

    return () => {
      ws.close();
    };
  }, [isOpen, session.session_id]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages]);

   const handleAdminSend = async () => {
    if (!adminInput.trim() || isSending || !adminId) return;
    setIsSending(true);

    const tempId = Date.now();
    optimisticIdRef.current = tempId;

    const optimisticMessage: Message = {
      ID: tempId,
      role: "admin",
      content: adminInput,
      CreatedAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    const originalInput = adminInput;
    setAdminInput("");

    try {
      await sendAdminReply(session.session_id, originalInput);
      try {
        // ฟังก์ชันสำหรับตัด prefix 'user_' ออก
        const extractNumericId = (id: string): number | null => {
          if (!id) return null;
          const match = id.match(/\d+$/);
          return match ? parseInt(match[0], 10) : null;
        };

        const receiverId = extractNumericId(patientUserId);

        if (receiverId) {
          // เตรียมข้อมูลสำหรับ Notification
          const notificationContent = {
            key: "admin_reply_notification", // key สำหรับ i18n
            options: {

            },
          };

          await CreateNotification({
            content: JSON.stringify(notificationContent),
            target_id: session.session_id, // ID ของ session การสนทนา
            user_id: Number(adminId),      // ID ของผู้ส่ง (แอดมิน)
            receiver_id: receiverId,       // ID ของผู้รับ (ผู้ป่วย)
            target_type_id: 21,             // สมมติว่า 2 คือ "Chat" (ต้องตรงกับใน DB)
            link: FNUrl + "/chathistory",
          });
          
          toast.success("Notification sent to user.");

        } else {
           console.warn("Could not send notification: Invalid patient user ID format.");
        }
        } catch (notificationError) {
        console.error("Failed to send notification:", notificationError);
        toast.error("Failed to send notification.");
      }
    } catch (error) {
      console.error("Error sending admin reply:", error);
      setMessages((prev) => prev.filter((msg) => msg.ID !== tempId));
      setAdminInput(originalInput);
      optimisticIdRef.current = null;
       toast.error(t("failedToSend")); 
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyMessage = async (messageId: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const handleStatusUpdate = async (newStatus: "Resolved" | "Pending") => {
    setIsUpdating(true);
    try {
      const success = await updateConversationStatus(
        session.session_id,
        newStatus
      );
      if (success) {
        onStatusChange();
        onClose();
      } else {
        alert(t("failedToUpdateStatus", { status: newStatus }));
      }
    } catch (error) {
      console.error(`Error updating status to ${newStatus}:`, error);
      alert(t("failedToUpdateStatus", { status: newStatus }));
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isOpen) return null;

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

  const getStatusBadge = () => {
    const baseClasses =
      "inline-flex items-center px-2 sm:px-3 py-1 text-xs font-semibold rounded-full";
    const statusKey = session.status as "Critical" | "Pending" | "Resolved";
    const statusMap = {
      Critical: {
        style:
          "bg-gradient-to-r from-red-100 to-red-200 dark:from-red-900 dark:to-red-800 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-600",
        icon: <AlertTriangle className="w-3 h-3 mr-1" />,
        text: t("statusCritical"),
      },
      Pending: {
        style:
          "bg-gradient-to-r from-amber-100 to-amber-200 dark:from-amber-900 dark:to-amber-800 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-600",
        icon: <Clock className="w-3 h-3 mr-1" />,
        text: t("statusPending"),
      },
      Resolved: {
        style:
          "bg-gradient-to-r from-emerald-100 to-emerald-200 dark:from-emerald-900 dark:to-emerald-800 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-600",
        icon: <CheckCircle className="w-3 h-3 mr-1" />,
        text: t("statusResolved"),
      },
    };
    const currentStatus = statusMap[statusKey] || statusMap["Pending"];
    return (
      <span className={`${baseClasses} ${currentStatus.style}`}>
        {currentStatus.icon}
        <span className="hidden sm:inline">{currentStatus.text}</span>
      </span>
    );
  };

  const getMessageIndicator = (message: Message) => {
    const currentTime = new Date();
    const messageTime = new Date(message.CreatedAt || 0);
    const isRecent = currentTime.getTime() - messageTime.getTime() < 30000;

    if (isRecent && message.role === "user") {
      return (
        <span className="text-xs text-blue-500 ml-2">
          • {t("messageIndicatorNew")}
        </span>
      );
    } else if (isRecent && message.role === "assistant") {
      return (
        <span className="text-xs text-green-500 ml-2">
          • {t("messageIndicatorNewReply")}
        </span>
      );
    } else if (isRecent && message.role === "admin") {
      return (
        <span className="text-xs text-orange-500 ml-2">
          • {t("messageIndicatorSent")}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-5xl h-[95vh] sm:h-[90vh] flex flex-col text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-800 dark:via-gray-700 dark:to-gray-800">
          <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg ring-2 sm:ring-4 ring-white dark:ring-gray-800">
                {patientProfile && patientProfile.avatar_url ? (
                  <img
                    src={patientProfile.avatar_url}
                    alt={session.patient_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white font-bold text-lg sm:text-xl">
                    {session.patient_name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-emerald-500 to-green-600 rounded-full flex items-center justify-center shadow-lg">
                <Activity className="w-2 h-2 sm:w-3 sm:h-3 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent truncate">
                {session.patient_name}
              </h3>
              <div className="flex items-center flex-wrap gap-2 sm:gap-4 mt-1">
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 flex items-center">
                  <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  {messages.length} {t("messages")}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 flex items-center hidden sm:flex">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  {new Date(session.started_at).toLocaleDateString()}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 flex items-center hidden md:flex">
                  <Hash className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  ID: {session.session_id}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
            {getStatusBadge()}
            <div className="text-center hidden sm:block">
              <div
                className={`text-xl sm:text-2xl font-bold ${getHealthScoreColor(
                  session.health_score
                )} flex items-center`}
              >
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 mr-1" />
                {session.health_score}/100
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {t("healthScore")}
              </div>
              <div className="w-16 sm:w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2 mt-1">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${getHealthScoreBg(
                    session.health_score
                  )}`}
                  style={{ width: `${session.health_score}%` }}
                ></div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50 rounded-lg sm:rounded-xl transition-all duration-200 hover:scale-110"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-hidden flex flex-col bg-gradient-to-b from-gray-50/30 to-white/30 dark:from-gray-800/30 dark:to-gray-900/30">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-blue-500 border-t-transparent mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400 font-medium text-sm sm:text-base">
                  {t("loadingConversation")}
                </p>
              </div>
            </div>
          ) : (
            <div
              ref={chatBodyRef}
              className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent"
            >
              {messages.map((message) => (
                <div
                  key={message.ID}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div className="max-w-[90%] sm:max-w-xs lg:max-w-md xl:max-w-2xl group">
                    <div
                      className={`flex items-start space-x-2 sm:space-x-3 ${
                        message.role === "user"
                          ? "flex-row-reverse space-x-reverse"
                          : "flex-row"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ring-2 ring-white dark:ring-gray-800 ${
                          message.role === "user"
                            ? "bg-gradient-to-br from-blue-500 to-purple-600"
                            : message.role === "admin"
                            ? "bg-gradient-to-br from-red-500 to-pink-600"
                            : ""
                        }`}
                      >
                        {message.role === "user" ? (
                          <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        ) : message.role === "admin" ? (
                          <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        ) : (
                          <img
                            src={chatboticon}
                            className="w-full h-full object-cover rounded-full"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className={`flex items-center space-x-2 mb-1 sm:mb-2 ${
                            message.role === "user"
                              ? "justify-end"
                              : "justify-start"
                          }`}
                        >
                          <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                            {message.role === "user"
                              ? t("patient")
                              : message.role === "admin"
                              ? t("admin")
                              : t("aiAssistant")}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-500">
                            {message.CreatedAt
                              ? new Date(message.CreatedAt).toLocaleTimeString(
                                  [],
                                  { hour: "2-digit", minute: "2-digit" }
                                )
                              : ""}
                          </span>
                          {getMessageIndicator(message)}
                        </div>
                        <div
                          className={`relative rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-md backdrop-blur-sm border ${
                            message.role === "user"
                              ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white border-blue-400/50"
                              : message.role === "admin"
                              ? "bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/40 dark:to-red-900/40 text-orange-900 dark:text-orange-200 border-orange-200 dark:border-orange-700"
                              : "bg-gradient-to-br from-white to-gray-50 dark:from-gray-700 dark:to-gray-800 text-gray-900 dark:text-gray-200 border-gray-200 dark:border-gray-600"
                          }`}
                        >
                          <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed font-medium break-words">
                            {message.content}
                          </div>
                          <button
                            onClick={() =>
                              handleCopyMessage(message.ID, message.content)
                            }
                            className={`absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-all duration-200 p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 ${
                              message.role === "user"
                                ? "text-white/70 hover:text-white"
                                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                          >
                            {copiedMessageId === message.ID ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          {message.sources &&
                            Array.isArray(message.sources) &&
                            message.sources.length > 0 && (
                              <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-current/20">
                                <div className="flex items-center mb-1 sm:mb-2">
                                  <FileText className="w-3 h-3 mr-1" />
                                  <span className="text-xs font-semibold">
                                    {t("sources")}:
                                  </span>
                                </div>
                                <ul className="space-y-1">
                                  {message.sources.map(
                                    (src: string, srcIndex: number) => (
                                      <li
                                        key={srcIndex}
                                        className="flex items-center text-xs"
                                      >
                                        <ExternalLink className="w-3 h-3 mr-1 flex-shrink-0" />
                                        <a
                                          href={src}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="hover:underline truncate text-blue-600 dark:text-blue-400"
                                        >
                                          {src}
                                        </a>
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}
                          {message.role === "assistant" &&
                            message.feedbackStatus !== 0 && (
                              <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-current/20">
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs font-semibold">
                                    {t("patientFeedback")}:
                                  </span>
                                  {message.feedbackStatus === 1 && (
                                    <div className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-1 rounded-full">
                                      <AiOutlineLike className="w-3 h-3" />
                                      <span className="text-xs font-medium">
                                        {t("feedbackLiked")}
                                      </span>
                                    </div>
                                  )}
                                  {message.feedbackStatus === -1 && (
                                    <div className="flex items-center space-x-1 text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 px-2 py-1 rounded-full">
                                      <AiOutlineDislike className="w-3 h-3" />
                                      <span className="text-xs font-medium">
                                        {t("feedbackDisliked")}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-3 sm:p-4 border-t border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
              <Shield className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
            </div>
            <div className="flex-1 relative">
              <input
                type="text"
                value={adminInput}
                onChange={(e) => setAdminInput(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !e.shiftKey && handleAdminSend()
                }
                placeholder={t("adminPlaceholder")}
                className="w-full px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 dark:border-gray-600 rounded-lg sm:rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm sm:text-base"
                disabled={isSending}
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-gray-400 hidden sm:block">
                {t("enterToSend")}
              </div>
            </div>
            <button
              onClick={handleAdminSend}
              disabled={isSending || !adminInput.trim()}
              className="px-4 py-2 sm:px-6 sm:py-3 font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg sm:rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl disabled:hover:shadow-lg flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base flex-shrink-0"
            >
              {isSending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span className="hidden sm:inline">{t("sending")}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t("send")}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-6 border-t border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
            <div className="flex items-center flex-wrap gap-2 sm:gap-6 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center space-x-1 sm:space-x-2">
                <Hash className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="font-mono">
                  {t("sessionInfo")}: {session.session_id}
                </span>
              </div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">
                  {t("lastUpdated")}:{" "}
                  {new Date(session.last_updated).toLocaleString()}
                </span>
                <span className="sm:hidden">
                  {new Date(session.last_updated).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-green-600">{t("realtime")}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <button
                onClick={() => handleStatusUpdate("Pending")}
                disabled={isUpdating || session.status === "Pending"}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1 sm:space-x-2 px-3 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-amber-500 to-yellow-600 rounded-lg sm:rounded-xl hover:from-amber-600 hover:to-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>{isUpdating ? t("updating") : t("markAsPending")}</span>
              </button>
              <button
                onClick={() => handleStatusUpdate("Resolved")}
                disabled={isUpdating || session.status === "Resolved"}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-1 sm:space-x-2 px-3 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-green-600 rounded-lg sm:rounded-xl hover:from-emerald-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>{isUpdating ? t("updating") : t("markAsResolved")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConversationModal;
