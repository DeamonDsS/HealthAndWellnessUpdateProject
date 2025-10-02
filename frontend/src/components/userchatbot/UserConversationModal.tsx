// src/components/chatbot/UserConversationModal.tsx

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  User,
  Shield,
  MessageSquare,
  Calendar,
  Clock,
  AlertCircle,
  Link,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  fetchConversationMessagesAPI,
  ConversationMessage as Message,
  UserConversation,
} from "../../services/service-chatbot/userChatHistoryService";
import { AiOutlineDislike, AiOutlineLike } from "react-icons/ai";
import chatboticon from "./../../assets/chatbot/logo-chatbot.png";

interface UserConversationModalProps {
  conversation: UserConversation | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete: (sessionId: number) => void;
}

// Helper Functions
const extractAllVideoUrls = (content: string): string[] => {
  const videoUrlRegex = /(https?:\/\/[^\s]+(\.mp4|\.webm|\.ogg ))/g;
  const matches = content.match(videoUrlRegex);
  return matches || [];
};

const formatSource = (source: string) => {
  if (/^https?:\/\//.test(source)) {
    try {
      const url = new URL(source);
      let displayUrl =
        url.hostname + (url.pathname.length > 1 ? url.pathname : "");
      if (displayUrl.length > 25) return displayUrl.substring(0, 22) + "...";
      return displayUrl;
    } catch {
      return source;
    }
  }
  const parts = source.replace(/\\/g, "/").split("/");
  const fileName = parts[parts.length - 1];
  if (fileName.length > 25) return fileName.substring(0, 22) + "...";
  return fileName;
};

const EmbeddedVideoPlayer: React.FC<{ src: string }> = ({ src }) => {
  const { t } = useTranslation("userHistory");
  return (
    <div className="mt-2 mb-2 w-full rounded-lg overflow-hidden shadow-lg border border-gray-200 dark:border-gray-600">
      <video
        key={src}
        className="w-full h-auto bg-black"
        controls
        preload="metadata"
        style={{ maxHeight: "250px" }}
      >
        <source src={src} type="video/mp4" />
        {t("modal.videoNotSupported")}
      </video>
    </div>
  );
};

const UserConversationModal: React.FC<UserConversationModalProps> = ({
  conversation,
  isOpen,
  onClose,
  onDelete,
}) => {
  const { t, i18n } = useTranslation("userHistory");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  const handleDeleteClick = () => {
    if (!conversation) return;
    onDelete(conversation.session_id);
    onClose();
  };

  useEffect(() => {
    if (!isOpen || !conversation) return;

    const fetchMessages = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchConversationMessagesAPI(
          conversation.session_id
        );
        setMessages(data);
      } catch (err: any) {
        setError(err.message || t("modal.errors.loadMessages"));
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();

    const token = localStorage.getItem("token");
    if (!token) return;

    const wsUrl =
      import.meta.env.VITE_API_URL.replace(/^http/, "ws") +
      `/ws/chat?sessionId=${conversation.session_id}&token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "assistant_message" || data.type === "admin_reply") {
          const newMessage: Message = { ...data.payload };
          setMessages((prev) => [...prev, newMessage]);
        }
        if (data.type === "admin_joined") {
          const systemMessage: Message = {
            ID: Date.now(),
            Role: "system",
            Content: t("modal.adminJoined"),
            CreatedAt: new Date().toISOString(),
            FeedbackStatus: 0,
            Sources: [],
          };
          setMessages((prev) => [...prev, systemMessage]);
        }
      } catch (error) {
        // console.error is removed
      }
    };

    return () => ws.close();
  }, [isOpen, conversation, t]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages]);

  if (!isOpen || !conversation) return null;

  const formatMessage = (content: string) => {
    const formatted = content.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    return formatted
      .replace(/(\n\s*){2,}/g, "\n")
      .replace(/(<br\s*\/?>\s*)+/g, "  ");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center text-gray-900 dark:text-gray-100">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-2xl w-[calc(100vw-1rem)] h-[calc(100vh-1rem)] sm:w-[calc(100vw-2rem)] sm:h-[calc(100vh-2rem)] md:w-full md:max-w-4xl md:max-h-[90vh] flex flex-col border border-gray-200 dark:border-gray-700 mx-2 my-2 sm:mx-4 sm:my-4">
        {/* Header */}
        <div className="p-3 sm:p-4 md:p-6 border-b border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800/50 rounded-t-2xl sm:rounded-t-3xl flex-shrink-0">
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            <div className="flex items-start gap-3 sm:gap-4 md:gap-5 flex-1 min-w-0">
              <div className="flex-1 pt-0.5 sm:pt-1 min-w-0">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2 truncate">
                  {t("modal.header.title")}
                </h2>
                <div className="space-y-1 sm:space-y-1.5 text-gray-600 dark:text-gray-400">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span className="text-sm sm:text-base truncate">
                      {t("modal.header.messageCount", {
                        count: messages.length,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Calendar className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span className="text-sm sm:text-base truncate">
                      {new Date(conversation.started_at).toLocaleDateString(
                        i18n.language,
                        { year: "numeric", month: "short", day: "numeric" }
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 sm:p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors duration-200 flex-shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Messages Container */}
        <div
          ref={chatBodyRef}
          className="flex-1 overflow-y-auto bg-white dark:bg-gray-800 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-400 dark:hover:scrollbar-thumb-gray-500"
        >
          {loading ? (
            <div className="flex items-center justify-center h-full p-4">
              <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-b-2 border-blue-500"></div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <AlertCircle className="w-12 h-12 sm:w-16 sm:h-16 text-red-400 mb-4" />
              <h3 className="text-lg sm:text-2xl font-semibold text-red-600 dark:text-red-400 mb-2">
                {t("modal.errors.title")}
              </h3>
              <p className="text-sm sm:text-lg text-gray-500 dark:text-gray-400">
                {error}
              </p>
            </div>
          ) : (
            <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
              {messages.map((message) => {
                const role = message.Role.toLowerCase();
                if (role === "system") {
                  return (
                    <div key={message.ID} className="text-center my-2 sm:my-4">
                      <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 sm:px-3 py-1 rounded-full">
                        {message.Content}
                      </span>
                    </div>
                  );
                }
                const isAssistant = role === "assistant";
                const videoUrls = isAssistant
                  ? extractAllVideoUrls(message.Content)
                  : [];
                const videoUrlRegex =
                  /(https?:\/\/[^\s]+(\.mp4|\.webm|\.ogg ))/g;
                const contentWithoutVideoUrls = message.Content.replace(
                  videoUrlRegex,
                  ""
                ).trim();
                const sources =
                  message.Sources && typeof message.Sources === "string"
                    ? JSON.parse(message.Sources)
                    : [];
                const hasSources = isAssistant && sources.length > 0;
                return (
                  <div
                    key={message.ID}
                    className={`flex items-end gap-2 sm:gap-3 group animate-fadeIn ${
                      role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {role !== "user" && (
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${
                          role === "admin" ? "bg-orange-500" : "bg-green-500"
                        }`}
                      >
                        {role === "admin" ? (
                          <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        ) : (
                          <img
                            src={chatboticon}
                            className="w-full h-full object-cover rounded-full"
                          />
                        )}
                      </div>
                    )}
                    <div
                      className={`rounded-xl sm:rounded-2xl px-3 sm:px-4 md:px-5 py-2 sm:py-3 md:py-4 shadow-sm max-w-[85%] sm:max-w-[75%] md:max-w-2xl relative ${
                        role === "user"
                          ? "bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-br-md sm:rounded-br-lg"
                          : role === "admin"
                          ? "bg-orange-100 dark:bg-orange-900/40 text-orange-900 dark:text-orange-200 rounded-bl-md sm:rounded-bl-lg border border-orange-200 dark:border-orange-700"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-md sm:rounded-bl-lg border border-gray-200 dark:border-gray-600"
                      }`}
                    >
                      {role !== "user" && (
                        <div
                          className={`text-xs font-bold mb-1 sm:mb-2 ${
                            role === "admin"
                              ? "text-red-600 dark:text-red-400"
                              : "text-green-600 dark:text-green-400"
                          }`}
                        >
                          {role === "admin"
                            ? t("modal.roles.admin")
                            : t("modal.roles.ai")}
                        </div>
                      )}
                      <div
                        className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap break-words"
                        dangerouslySetInnerHTML={{
                          __html: formatMessage(contentWithoutVideoUrls),
                        }}
                      />
                      {videoUrls.length > 0 && (
                        <div className="space-y-2 sm:space-y-4 mt-2 sm:mt-4">
                          {videoUrls.map((url, index) => (
                            <EmbeddedVideoPlayer
                              key={`${url}-${index}`}
                              src={url}
                            />
                          ))}
                        </div>
                      )}
                      {hasSources && (
                        <div className="mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-gray-200/80 dark:border-gray-600/80">
                          <div className="flex items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                            <Link className="w-3 h-3 sm:w-4 sm:h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                            <p className="font-semibold text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                              {t("modal.sources")}:
                            </p>
                          </div>
                          <div className="space-y-1 sm:space-y-2">
                            {sources.map((src: string, i: number) => (
                              <div
                                key={i}
                                className="flex items-start gap-1 sm:gap-2 text-xs sm:text-sm"
                              >
                                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400 flex-shrink-0 mt-0.5">
                                  <Link className="w-3 h-3" />
                                  <span>•</span>
                                </div>
                                {/^https?:\/\//.test(src) ? (
                                  <a
                                    href={src}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300 transition-colors duration-200 flex-1 break-all"
                                    title={src}
                                  >
                                    {formatSource(src)}
                                  </a>
                                ) : (
                                  <span
                                    className="text-gray-600 dark:text-gray-400 flex-1 break-all"
                                    title={src}
                                  >
                                    {formatSource(src)}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {role === "assistant" && message.FeedbackStatus !== 0 && (
                        <div className="mt-2 sm:mt-3 pt-1 sm:pt-2 border-t border-gray-200 dark:border-gray-600">
                          <div className="flex items-center space-x-1 sm:space-x-2">
                            <span className="text-xs font-semibold opacity-80">
                              {t("modal.feedback.title")}:
                            </span>
                            {message.FeedbackStatus === 1 && (
                              <div className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400">
                                <AiOutlineLike className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span className="text-xs font-medium">
                                  {t("modal.feedback.liked")}
                                </span>
                              </div>
                            )}
                            {message.FeedbackStatus === -1 && (
                              <div className="flex items-center space-x-1 text-red-600 dark:text-red-400">
                                <AiOutlineDislike className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span className="text-xs font-medium">
                                  {t("modal.feedback.disliked")}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      <div
                        className={`text-xs mt-2 sm:mt-3 flex items-center gap-1 opacity-70 ${
                          role === "user"
                            ? "text-blue-200"
                            : "text-gray-500 dark:text-gray-400"
                        }`}
                      >
                        <Clock className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">
                          {new Date(message.CreatedAt).toLocaleTimeString(
                            i18n.language,
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </span>
                      </div>
                    </div>
                    {role === "user" && (
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-md bg-gradient-to-br from-blue-500 to-indigo-600">
                        <User className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-white" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 md:p-6 border-t border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800/50 rounded-b-2xl sm:rounded-b-3xl flex items-center justify-between flex-shrink-0">
          <button
            onClick={handleDeleteClick}
            className="flex items-center gap-2 px-4 py-2.5 bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 rounded-lg sm:rounded-xl hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors duration-200 font-medium text-base shadow-sm hover:shadow-md"
          >
            <Trash2 className="w-5 h-5" />
            <span>{t("modal.footer.deleteButton")}</span>
          </button>
          <button
            onClick={onClose}
            className="px-6 sm:px-8 py-2.5 sm:py-3 bg-blue-600 text-white rounded-lg sm:rounded-xl hover:bg-blue-700 transition-colors duration-200 font-medium text-base sm:text-lg shadow-lg hover:shadow-xl min-h-[44px] touch-manipulation"
          >
            {t("modal.footer.closeButton")}
          </button>
        </div>
      </div>

      <style>{`
  .animate-fadeIn { animation: fadeIn 0.5s ease-in-out; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  .scrollbar-thin::-webkit-scrollbar { width: 4px; }
  .scrollbar-track-transparent::-webkit-scrollbar-track { background: transparent; }
  .scrollbar-thumb-gray-300::-webkit-scrollbar-thumb { background-color: #d1d5db; border-radius: 9999px; }
  .scrollbar-thumb-gray-300::-webkit-scrollbar-thumb:hover { background-color: #9ca3af; }
  .dark .scrollbar-thumb-gray-600::-webkit-scrollbar-thumb { background-color: #4b5563; }
  .dark .scrollbar-thumb-gray-600::-webkit-scrollbar-thumb:hover { background-color: #6b7280; }
  .touch-manipulation { touch-action: manipulation; }
  @media screen and (max-width: 414px) { button { touch-action: manipulation; } }
  @media screen and (max-width: 640px) { .scrollbar-thin { -webkit-overflow-scrolling: touch; } }
`}</style>
    </div>
  );
};

export default UserConversationModal;
