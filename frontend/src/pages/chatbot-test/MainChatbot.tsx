import { useState, useEffect, useCallback, useRef } from "react";
import * as chatService from "../../services/service-chatbot/SChatbot";
import { Message } from "../../interface/chatbot-test/IChatbot";
import { AuthPrompt } from "../../components/chatbot-test/AuthPrompt";
import { updateUserPolicy } from "../../services/auth";
import PrivacyPolicyModal from "../../components/policy/policyModal";
import * as jwtDecode from "jwt-decode";
import { EmergencyInfo } from "../../components/chatbot-test/EmergencyInfo";
import {
  FiArrowUp,
  FiLink,
  FiX,
  FiThumbsUp,
  FiThumbsDown,
  FiPlusSquare,
  FiShield,
  FiAlertCircle,
  FiMaximize2,
  FiMinimize2,
  FiUser,
} from "react-icons/fi";
import { getOllamaStatus } from "../../services/service-chatbot/SChatbot";
import { AnnouncementBanner } from "../../components/chatbot-test/AnnouncementBanner";
import chatboticon from "./../../assets/chatbot/logo-chatbot.png";
import { useTranslation } from "react-i18next";
interface DecodedToken {
  user_id?: string;
  username?: string;
  email?: string;
  role_id?: string;
  accept_policy: boolean;
  exp: number;
  iss: string;
}

// --- Helper Functions ---
const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  if (!token) return false;

  try {
    const decoded: DecodedToken = jwtDecode.jwtDecode(token);
    const now = Date.now() / 1000;
    return decoded.exp > now;
  } catch (error) {
    return false;
  }
};

const hasAcceptedPolicy = (): boolean => {
  const token = localStorage.getItem("token");
  if (!token) return false;

  try {
    const decoded: DecodedToken = jwtDecode.jwtDecode(token);
    return decoded.accept_policy === true;
  } catch (error) {
    return false;
  }
};

const getChatModePreference = (
  sessionId: number | null
): "chatbot" | "admin" | null => {
  if (!sessionId) return null;
  const preference = localStorage.getItem(`chatMode_${sessionId}`);
  return preference as "chatbot" | "admin" | null;
};

const setChatModePreference = (
  sessionId: number | null,
  mode: "chatbot" | "admin"
) => {
  if (!sessionId) return;
  localStorage.setItem(`chatMode_${sessionId}`, mode);
};

const removeChatModePreference = (sessionId: number | null) => {
  if (!sessionId) return;
  localStorage.removeItem(`chatMode_${sessionId}`);
};

const extractAllVideoUrls = (content: string): string[] => {
  const videoUrlRegex = /(https?:\/\/[^\s]+(\.mp4|\.webm|\.ogg ))/g;

  const matches = content.match(videoUrlRegex);
  return matches || [];
};

const EmbeddedVideoPlayer = ({ src }: { src: string }) => {
   const { t } = useTranslation("chatbotPage");
  return (
    <div className="mt-3 mb-2 w-full max-w-sm mx-auto rounded-lg overflow-hidden shadow-lg border border-gray-200 dark:border-gray-600">
      <video
        key={src} // ใช้ key เพื่อบังคับให้ React re-render video tag ใหม่ทุกครั้งที่ URL เปลี่ยน
        className="w-full h-auto bg-black"
        controls // แสดงปุ่มควบคุม (play, pause, volume)
        preload="metadata" // โหลดแค่ข้อมูลเบื้องต้นของวิดีโอ (ความยาว, ขนาด) เพื่อความเร็ว
      >
        <source src={src} type="video/mp4" />
        {t("chatbotPage:videoNotSupported")}
      </video>
    </div>
  );
};

const formatSource = (source: string) => {
  // 1. ตรวจสอบว่า AI ใส่คำนำหน้ามาให้แล้วหรือยัง (เช่น "เอกสาร:", "บทความ:")
  const hasPrefix = /^(เอกสาร|บทความ|วิดีโอ|เอกสารอ้างอิง):/i.test(source);
  if (hasPrefix) {
    return source; // ถ้ามีแล้ว ก็แสดงผลตามที่ AI ส่งมาเลย
  }

  // 2. ถ้ายังไม่มีคำนำหน้า, เราจะพยายามเดาประเภทจากนามสกุลไฟล์
  let prefix = "เอกสาร"; // ค่าเริ่มต้น
  const lowerCaseSource = source.toLowerCase();

  if (
    lowerCaseSource.endsWith(".pdf") ||
    lowerCaseSource.endsWith(".docx") ||
    lowerCaseSource.endsWith(".txt")
  ) {
    prefix = "เอกสาร";
  } else if (lowerCaseSource.startsWith("http")) {
    // สมมติว่าลิงก์คือบทความ (ปรับแก้ได้ตามความเหมาะสม)
    prefix = "บทความ";
  }
  // คุณสามารถเพิ่มเงื่อนไขอื่น ๆ ได้ตามต้องการ

  // 3. จัดการกับชื่อไฟล์ให้สั้นลง (เหมือนเดิม)
  const parts = source.replace(/\\/g, "/").split("/");
  const fileName = parts[parts.length - 1];
  const displayName =
    fileName.length > 35 ? fileName.substring(0, 32) + "..." : fileName;

  // 4. ประกอบร่างและส่งคืนในรูปแบบ "ประเภท: ชื่อไฟล์"
  return `${prefix}: ${displayName}`;
};

// --- Sub-components for Cleaner Code ---
const MessageBubble = ({
  msg,
  onFeedback,
}: {
  msg: Message;
  onFeedback: (messageId: number, status: 1 | -1) => void;
}) => {
   const { t } = useTranslation("chatbotPage");
  const isUser = msg.role === "user";
  const isAssistant = msg.role === "assistant";
  const isAdmin = msg.role === "admin";
  const hasSources = isAssistant && msg.sources && msg.sources.length > 0;

  // --- ส่วนที่แก้ไข ---
  // 1. ดึง URL วิดีโอ "ทั้งหมด" ออกมาเป็น Array (เหมือนเดิม)
  const videoUrls = isAssistant ? extractAllVideoUrls(msg.content) : [];
  const videoUrlRegex = /(https?:\/\/[^\s]+(\.mp4|\.webm|\.ogg ))/g;
  const contentWithoutVideoUrls = msg.content.replace(videoUrlRegex, "").trim();

  const formatMessage = (content: string) => {
    const formatted = content.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    // จัดการกับการขึ้นบรรทัดใหม่ที่อาจจะเกินมาจากการลบ URL
    // ทำให้บรรทัดว่างหลายๆ บรรทัดติดกัน ยุบเหลือบรรทัดเดียว
    return formatted
      .replace(/(\n\s*){2,}/g, "\n")
      .replace(/(<br\s*\/?>\s*)+/g, "  ");
  };

  const baseFeedbackStyle =
    "transition-all duration-300 p-2 rounded-full text-gray-500 dark:text-gray-400 hover:scale-110 active:scale-95";
  const likedStyle =
    msg.feedbackStatus === 1
      ? "bg-blue-100 text-blue-600 shadow-md dark:bg-blue-900/50 dark:text-blue-400"
      : "hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:text-blue-600 dark:hover:text-blue-400";
  const dislikedStyle =
    msg.feedbackStatus === -1
      ? "bg-red-100 text-red-600 shadow-md dark:bg-red-900/50 dark:text-red-400"
      : "hover:bg-red-100 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400";

  return (
    <div
      className={`flex flex-col ${
        isUser ? "items-end" : "items-start"
      } group animate-fadeIn`}
    >
      {!isUser && (
        <div className="flex items-center gap-2 mb-2 ml-2 opacity-80 group-hover:opacity-100 transition-opacity duration-300">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden ${
              // <-- เพิ่ม overflow-hidden
              isAdmin ? "bg-gradient-to-r from-orange-500 to-orange-600" : ""
            }`}
          >
            {isAdmin ? (
              <FiShield className="w-4 h-4 text-white" />
            ) : (
              <img
                src={chatboticon}
                className="w-7 h-7 object-cover" // <-- ปรับขนาดให้เป็น w-7 h-7
              />
            )}
          </div>
          <span className="text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-400">
            {isAdmin ? t("chatbotPage:adminName") : t("chatbotPage:botName")}
          </span>
        </div>
      )}

      <div
        className={`max-w-[90%] sm:max-w-[85%] md:max-w-[75%] px-4 pt-3 pb-3 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 ${
          isUser
            ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md ml-4 sm:ml-8"
            : isAdmin
            ? "bg-gradient-to-r from-orange-50 to-orange-100 text-gray-800 rounded-bl-md border border-orange-200 dark:from-orange-900/20 dark:to-orange-900/40 dark:border-orange-700/60 dark:text-gray-200"
            : "bg-white text-gray-800 rounded-bl-md border border-gray-200 shadow-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"
        }`}
      >
        {/* 3. แสดงข้อความที่ไม่มี URL */}
        <div
          className="text-sm leading-relaxed whitespace-pre-wrap" // 👈 เอา sm:text-base ออก
          dangerouslySetInnerHTML={{
            __html: formatMessage(contentWithoutVideoUrls),
          }}
        />
        {videoUrls.length > 0 && (
          <div className="space-y-4 mt-3">
            {videoUrls.map((url, index) => (
              <EmbeddedVideoPlayer key={`${url}-${index}`} src={url} />
            ))}
          </div>
        )}

        {hasSources && (
          <div className="mt-4 pt-3 border-t border-gray-200/80 dark:border-gray-600/80">
            <div className="flex items-center gap-2 mb-2">
              <FiLink className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <p className="font-semibold text-sm text-gray-700 dark:text-gray-300">
                {t("chatbotPage:sourceReference")}
              </p>
            </div>
            <div className="space-y-1.5">
              {msg.sources!.map((src, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-gray-400 dark:text-gray-500 mt-1">
                    •
                  </span>
                  {/^https?:\/\//.test(src) ? (
                    <a
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300 break-all transition-colors duration-200"
                      title={src}
                    >
                      {formatSource(src)}
                    </a>
                  ) : (
                    <span
                      className="text-gray-600 dark:text-gray-400 break-all"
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
      </div>
      {isAssistant && msg.ID !== 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2 opacity-60 group-hover:opacity-100 transition-opacity duration-300">
          <button
            className={`${baseFeedbackStyle} ${likedStyle}`}
            onClick={() => onFeedback(msg.ID!, 1)}
            title={t("chatbotPage:likeTooltip")}
          >
            <FiThumbsUp className="w-4 h-4" />
          </button>
          <button
            className={`${baseFeedbackStyle} ${dislikedStyle}`}
            onClick={() => onFeedback(msg.ID!, -1)}
            title={t("chatbotPage:dislikeTooltip")}
          >
            <FiThumbsDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

// --- Main Component ---
export const ChatbotPage = ({
  onClose,
  theme,
}: {
  onClose: () => void;
  theme: string;
}) => {
   const { t } = useTranslation("chatbotPage");
  const [isLoggedIn] = useState(isAuthenticated());
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(() => {
    const storedId = localStorage.getItem("chatSessionId");
    return storedId ? parseInt(storedId, 10) : null;
  });
  const [input, setInput] = useState("");
  const chatBodyRef = useRef<HTMLDivElement>(null);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isAdminReplying, setIsAdminReplying] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  // Enhanced states for admin communication
  const [isChatbotDisabled, setIsChatbotDisabled] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [lastAdminMessageTime, setLastAdminMessageTime] = useState<Date | null>(
    null
  );

  const initializingRef = useRef(false);
  const lastInitializedSessionRef = useRef<number | null>(null);

  const [showAdminDetails, setShowAdminDetails] = useState(true);
  const policyInitializedRef = useRef(false);


  // ✅ แก้ไข 2: แยก admin functions ออกมาเป็น useCallback ที่เสถียร
  const enableChatbot = useCallback(async () => {
    if (!sessionId || loading) return;

    setLoading(true);
    setError(null);

    try {

      await chatService.disableAdminMode(sessionId);

      setChatModePreference(sessionId, "chatbot");

      setIsChatbotDisabled(false);
      setIsAdminMode(false);
      setLastAdminMessageTime(null);

      const history = await chatService.getChatHistory(sessionId);
      setMessages(history);
    } catch (err: any) {
        setError(t("enableChatbotError", { message: err.message }));
      setIsChatbotDisabled(true);
      setIsAdminMode(true);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const startAdminConversation = useCallback(
    (targetSessionId?: number | null) => {
      const currentSessionId = targetSessionId || sessionId;

      setIsChatbotDisabled(true);
      setIsAdminMode(true);
      setLastAdminMessageTime(new Date());

      // ✅ เก็บ preference ว่าตอนนี้เป็น admin mode
      if (currentSessionId) {
        setChatModePreference(currentSessionId, "admin");
      }
    },
    [sessionId]
  );

  // แก้ไข initializeChat function - เฉพาะส่วนที่ตรวจสอบ mode
  const initializeChat = useCallback(async () => {
    if (!isLoggedIn || initializingRef.current) return;

    if (sessionId && lastInitializedSessionRef.current === sessionId) return;

    initializingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      if (sessionId) {
        const history = await chatService.getChatHistory(sessionId);
        setMessages(history);

        // ✅ ตรวจสอบ preference ก่อน แล้วค่อยดู history
        const modePreference = getChatModePreference(sessionId);

        if (modePreference === "chatbot") {
          // ถ้า user เคยเลือก chatbot mode ให้ใช้ chatbot mode
          setIsAdminMode(false);
          setIsChatbotDisabled(false);
          setLastAdminMessageTime(null);
        } else if (modePreference === "admin") {
          // ถ้า user เคยเลือก admin mode ให้ใช้ admin mode

          startAdminConversation(sessionId);
        } else {
          // ถ้าไม่มี preference ให้ดูจาก history (เหมือนเดิม)
          if (history.length > 0) {
            const lastMessage = history[history.length - 1];
            if (lastMessage.role === "admin") {
              startAdminConversation(sessionId);
            } else {
              setIsAdminMode(false);
              setIsChatbotDisabled(false);
              setLastAdminMessageTime(null);
            }
          }
        }

        lastInitializedSessionRef.current = sessionId;
      } else {
        setMessages([]);

        setIsAdminMode(false);
        setIsChatbotDisabled(false);
        setLastAdminMessageTime(null);

        lastInitializedSessionRef.current = null;
      }
    } catch (err: any) {
      console.error("Initialization Error:", err);
      setError(t("chatbotPage:initializationError"));
      localStorage.removeItem("chatSessionId");
      setSessionId(null);
      setMessages([]);
      setIsAdminMode(false);
      setIsChatbotDisabled(false);
      setLastAdminMessageTime(null);
      lastInitializedSessionRef.current = null;
    } finally {
      setLoading(false);
      initializingRef.current = false;
    }
  }, [isLoggedIn, sessionId, startAdminConversation]);

  const handleAcceptPolicy = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await updateUserPolicy();

      if (response && response.status === 200) {
        // ✅ สำคัญ: ถ้า backend ส่ง token ใหม่มา ให้เก็บทับเดิม
        if (response.data && response.data.token) {
          localStorage.setItem("token", response.data.token);
        }

        setShowPolicyModal(false);
        policyInitializedRef.current = false;
        await initializeChat();
      } else {
        throw new Error("Failed to accept policy.");
      }
    } catch (err) {
      console.error("Error accepting policy:", err);
      setError(t("acceptPolicyError"));
    } finally {
      setLoading(false);
    }
  };

  // --- 5. ฟังก์ชันสำหรับจัดการเมื่อผู้ใช้ "ไม่ยอมรับ" ใน Modal ---
  const handleDeclinePolicy = () => {
    onClose();
  };

  useEffect(() => {
    if (!isLoggedIn || policyInitializedRef.current) return;

    policyInitializedRef.current = true;
    const policyAccepted = hasAcceptedPolicy();

    if (!policyAccepted) {
      setShowPolicyModal(true);
    } else {
      initializeChat();
    }
  }, [isLoggedIn]);

  const messagesRef = useRef<Message[]>([]);
  messagesRef.current = messages; // อัปเดต Ref ทุกครั้งที่ messages เปลี่ยน

  // ✅ แก้ไข 5: แยก WebSocket effect
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!sessionId || !isLoggedIn || !token) return;

    const wsUrl =
      import.meta.env.VITE_WS_URL +
      `/ws/chat?sessionId=${sessionId}&token=${token}`;

    const ws = new WebSocket(wsUrl);


    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "admin_reply" && data.payload) {
          const adminMessage: Message = {
            ID: data.payload.ID,
            role: "admin",
            content: data.payload.Content,
            feedbackStatus: 0,
          };
          setMessages((prev) => [...prev, adminMessage]);

          setIsChatbotDisabled(true);
          setIsAdminMode(true);
          setLastAdminMessageTime(new Date());
          if (sessionId) {
            setChatModePreference(sessionId, "admin"); // update preference ใหม่ทุกครั้ง
          }

          setIsAdminReplying(true); // เพิ่มเพื่อแสดงสถานะกำลังตอบ
          setLoading(false);
          return;
        }

        // --- Logic รับข้อความ Assistant ที่สมบูรณ์ ---
        if (data.type === "assistant_message" && data.payload) {
          const fullAssistantMessage: Message = {
            ID: data.payload.ID,
            role: "assistant",
            content: data.payload.Content,
            sources: data.payload.Sources
              ? JSON.parse(data.payload.Sources)
              : [],
            feedbackStatus: data.payload.FeedbackStatus,
          };

          const updatedMessages = [
            ...messagesRef.current,
            fullAssistantMessage,
          ];
          setMessages(updatedMessages);

          // ⭐️ เมื่อได้รับคำตอบสมบูรณ์แล้ว ให้หยุด Loading ⭐️
          setLoading(false);
        }
      } catch (error) {
        console.error("Error processing WebSocket message:", error);
        // ⭐️ กรณี WebSocket error ก็ควรหยุด Loading ⭐️
        setLoading(false);
      }
    };
    ws.onerror = (error) => console.error("WebSocket error:", error);

    return () => ws.close();
  }, [sessionId, isLoggedIn, startAdminConversation]); // ✅ ไม่รวม state ที่เปลี่ยนบ่อย

  // ✅ แก้ไข 6: Online/Offline status effect
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Ollama status check
    const fetchStatus = async () => {
      try {
        const status = await getOllamaStatus();
        setIsOnline(status === "Online");
      } catch {
        setIsOnline(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []); // ✅ empty dependencies

  // ✅ แก้ไข 7: Cooldown timer effect
  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setTimeout(() => setCooldown(cooldown - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [cooldown]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === "chatSessionId") {
        // ถ้า sessionId ใน localStorage เปลี่ยน ให้รีเฟรชหน้า
        // หรือเรียก initializeChat() ใหม่อย่างระมัดระวัง
        window.location.reload();
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // ✅ แก้ไข 8: Auto-scroll effect
  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTo({
        top: chatBodyRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages.length]); // ✅ ใช้ messages.length แทน messages ทั้งหมด

  // ✅ ลบ debug useEffect ออกในโปรดักชัน
  // useEffect สำหรับ debug ถูกลบออก

  const sendMessage = async (currentInput: string) => {
    // 1. ตรวจสอบเงื่อนไขเบื้องต้น (เหมือนเดิม)
    if (!currentInput.trim()) return;
    try {
      let activeSessionId = sessionId;

      // ✅ ถ้ายังไม่มี sessionId -> สร้างใหม่ตรงนี้
      if (!activeSessionId) {
        const data = await chatService.startNewChatSession();
        activeSessionId = data.sessionId;
        setSessionId(activeSessionId);
        localStorage.setItem("chatSessionId", String(activeSessionId));
      }

      // 2. สร้างและแสดงข้อความของผู้ใช้ทันที
      const userMessage: Message = {
        role: "user",
        content: currentInput,
        ID: Date.now(),
        feedbackStatus: 0,
      };

      setMessages((prev) => [...prev, userMessage]);
      setInput("");
      setError(null);
      setLoading(true);

      if (isAdminMode) {
        await chatService.sendMessageToAdmin(activeSessionId, currentInput);
        setLoading(false);
        return;
      }

      await chatService.askQuestion(activeSessionId, currentInput, messages);
    } catch (err: any) {
      console.error("Error sending message:", err);
      const errorMessage: Message = {
        ID: Date.now(),
        role: "assistant",
        content: t("chatbotPage:sendMessageError", { message: err.message }),
        feedbackStatus: 0,
      };
      setMessages((prev) => [...prev, errorMessage]);
      setLoading(false);
    }
  };

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      sendMessage(input);
    },
    [input, sendMessage]
  );

  const handleNewSession = useCallback(() => {
    if (isCreatingSession || cooldown > 0) return;

    setIsCreatingSession(true);

    // ✅ ลบ preference ของ session เก่า
    if (sessionId) {
      removeChatModePreference(sessionId);
    }

    // ✅ reset state
    localStorage.removeItem("chatSessionId");
    setSessionId(null);
    setMessages([]);
    setInput("");
    setError(null);
    setCooldown(30);

    setIsChatbotDisabled(false);
    setIsAdminMode(false);
    setLastAdminMessageTime(null);
    setIsAdminReplying(false);

    lastInitializedSessionRef.current = null;


    setIsCreatingSession(false);
  }, [isCreatingSession, cooldown, sessionId]);

  const handleFeedback = useCallback(
    async (messageId: number, status: 1 | -1) => {
      if (!sessionId) return;

      const originalMessage = messages.find((m) => m.ID === messageId);
      if (!originalMessage) return;

      const originalStatus = originalMessage.feedbackStatus;
      const newStatus = originalStatus === status ? 0 : status;

      setMessages((prev) =>
        prev.map((m) =>
          m.ID === messageId ? { ...m, feedbackStatus: newStatus } : m
        )
      );

      try {
        await chatService.sendFeedback(messageId, newStatus as 1 | -1 | 0);
      } catch (err) {
        console.error("Feedback error:", err);
        setMessages((prev) =>
          prev.map((m) =>
            m.ID === messageId ? { ...m, feedbackStatus: originalStatus } : m
          )
        );
      }
    },
    [sessionId, messages]
  );

  const toggleMinimize = useCallback(() => {
    setIsMinimized(!isMinimized);
  }, [isMinimized]);

  const getContainerClasses = () => {
    if (isMinimized) {
      // ✅ ปรับตำแหน่งตอนย่อ ให้อยู่ที่มุมขวาล่าง
      return "fixed bottom-4 right-4 w-90 h-16 z-[60] rounded-2xl shadow-xl";
    }
    // ✅ ปรับตำแหน่งตอนขยาย ให้มีระยะห่างจากขอบขวาและล่างที่เหมาะสม
    return `fixed bottom-4 right-4 z-[9999] rounded-2xl shadow-2xl
    w-[calc(100vw-2rem)] max-w-[400px] 
    h-[calc(100vh-4rem)] max-h-[580px]
    sm:w-[440px] sm:h-[70vh] sm:max-h-[500px]`;
  };

  const renderChatContent = () => {
    if (!isLoggedIn) {
      return (
        <div className="flex-1 flex items-center justify-center p-2 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900">
          {showEmergency ? (
            // ถ้า showEmergency เป็น true, แสดงข้อมูลฉุกเฉิน
            <EmergencyInfo />
          ) : (
            // ถ้าเป็น false, แสดงหน้าให้ login พร้อมปุ่มกดไปดูข้อมูลฉุกเฉิน
            <AuthPrompt onEmergencyClick={() => setShowEmergency(true)} />
          )}
        </div>
      );
    }

    // ขั้นที่ 2: login แล้ว แต่ยังไม่ยอมรับ policy
    if (showPolicyModal) {
      return (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center space-y-3">
            <FiAlertCircle className="w-12 h-12 mx-auto text-blue-500" />
            <p className="text-gray-700 dark:text-gray-300 font-medium">
              {t("chatbotPage:policyPromptTitle")}
            </p>
            <p className="text-sm text-gray-500">{t("chatbotPage:policyPromptSubtitle")}</p>
          </div>
        </div>
      );
    }
    if (isMinimized) return null;

    return (
      <>
        {/* Enhanced admin notification */}
        {isAdminReplying && (
          <div className="bg-gradient-to-r from-orange-100 to-orange-200 dark:from-orange-900/40 dark:to-orange-900/60 border-b border-orange-200 dark:border-orange-800 p-3 animate-pulse">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-orange-700 dark:text-orange-300">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce"></div>
              <FiAlertCircle className="w-5 h-5" />
              {t("chatbotPage:adminReplying")}
            </div>
          </div>
        )}
        {/* Admin mode indicator */}
        {isAdminMode && !isAdminReplying && (
          <div className="bg-gradient-to-r from-green-100 to-green-200 dark:from-green-900/40 dark:to-green-900/60 border-b border-green-200 dark:border-green-800 p-3">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-green-700 dark:text-green-300">
              <FiShield className="w-5 h-5" />
              {t("chatbotPage:adminModeTitle")}
              {lastAdminMessageTime && (
                <span className="text-xs opacity-75">
                  • {t("chatbotPage:adminModeStartTime", { time: lastAdminMessageTime.toLocaleTimeString("th-TH") })}
                </span>
              )}
            </div>
          </div>
        )}
        <div
          ref={chatBodyRef}
          className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-400 dark:hover:scrollbar-thumb-gray-500"
        >
          <AnnouncementBanner />
          {messages.map((msg, idx) => {
            const isEmergencyMessage =
              msg.role === "assistant" &&
              msg.content &&
              (msg.content.includes("1669") ||
                msg.content.includes("1323") ||
                msg.content.includes("199") ||
                msg.content.includes("191"));

            return (
              <div key={msg.ID || idx}>
                <MessageBubble msg={msg} onFeedback={handleFeedback} />
                {isEmergencyMessage && (
                  <div className="mt-4 w-full">
                    <EmergencyInfo />
                  </div>
                )}
              </div>
            );
          })}
          {loading && (
            <div className="flex justify-start animate-fadeIn">
              <div className="bg-white dark:bg-gray-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-gray-200 dark:border-gray-600">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {isAdminMode ? t("chatbotPage:typingAdmin") : t("chatbotPage:typingBot")}
                  </span>
                </div>
              </div>
            </div>
          )}
          {error && (
            <div className="bg-gradient-to-r from-red-100 to-red-200 border border-red-300 text-red-800 dark:from-red-900/30 dark:to-red-900/50 dark:border-red-700/50 dark:text-red-300 text-center p-3 rounded-lg text-sm animate-fadeIn shadow-sm">
              {error}
            </div>
          )}
        </div>
        <div className="p-3 md:p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 rounded-b-2xl">
          {/* Enhanced admin mode control panel */}
          {isAdminMode && (
            <div className="mb-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/30 border border-green-200 dark:border-green-700 rounded-xl overflow-hidden">
              {/* Header ที่กดได้ */}
              <div className="flex items-center justify-between p-4 pb-2">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <FiShield className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-green-700 dark:text-green-300">
                      {t("chatbotPage:adminModeTitle")}
                    </span>
                    {lastAdminMessageTime && (
                      <p className="text-xs text-green-600 dark:text-green-400">
                        {t("chatbotPage:adminModeStartTime", { time: lastAdminMessageTime.toLocaleString("th-TH") })}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <div className="flex-wrap justify-end">
                    <button
                      onClick={enableChatbot}
                      className="px-2 hover:from-green-600 hover:to-green-700 text-green-400 text-sm font-medium rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-center  bg-black rounded-lg px-2 py-1 border-green-400 outline">
                        <span className="content-center">{t("chatbotPage:switchToChatbotButton")}</span>
                      </div>
                    </button>
                  </div>
                  {/* ปุ่มย่อ/ขยายทั้งแผง */}
                  <button
                    onClick={() => setShowAdminDetails(!showAdminDetails)}
                    className="text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 p-2 rounded transition-colors"
                    title={showAdminDetails ? t("chatbotPage:adminPanelTooltipHide") : t("chatbotPage:adminPanelTooltipShow")}
                  >
                    {showAdminDetails ? (
                      <FiMinimize2 className="w-4 h-4" />
                    ) : (
                      <FiMaximize2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* เนื้อหาที่พับได้ */}
              {showAdminDetails && (
                <div className="px-4 pb-4 space-y-3">
                  {/* ปุ่มเปลี่ยนเป็นแชทบอท */}

                  {/* คำอธิบาย */}
                  <div className="flex items-start gap-2 text-xs text-green-600 dark:text-green-400">
                    <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium mb-1">
                       {t("chatbotPage:adminPanelDescriptionTitle")}
                      </p>
                      <ul className="space-y-1 list-disc list-inside pl-2">
                        <li>{t("chatbotPage:adminPanelDesc1")}</li>
<li>{t("chatbotPage:adminPanelDesc2")}</li>
<li>{t("chatbotPage:adminPanelDesc3")}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Legacy admin disabled state */}
          {isChatbotDisabled && !isAdminMode && (
            <div className="mb-4 p-3 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/30 border border-amber-200 dark:border-amber-700 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FiAlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                    {t("chatbotPage:legacyAdminTitle")}
                  </span>
                </div>
                <button
                  onClick={enableChatbot}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white text-sm font-medium rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-sm hover:shadow-md"
                >
                 {t("chatbotPage:legacySwitchToBotButton")}
                </button>
              </div>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                {t("chatbotPage:legacyAdminDescription")}
              </p>
            </div>
          )}

          {/* Input form */}
          <form onSubmit={handleSend} className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              className={`flex-1 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-200 
      placeholder-gray-500 dark:placeholder-gray-400 
      border border-gray-200 dark:border-gray-700 
      rounded-xl px-4 py-3 focus:outline-none 
      focus:ring-2 focus:ring-blue-500 focus:border-transparent 
      resize-none transition-all duration-200 text-base max-h-32 
      hover:bg-gray-100 dark:hover:bg-gray-700 ${
        isAdminMode ? "border-green-300 focus:ring-green-500" : ""
      }`}
              placeholder={
  isAdminMode
    ? t("chatbotPage:placeholderAdmin")
    : isChatbotDisabled
    ? t("chatbotPage:placeholderDisabled")
    : t("chatbotPage:placeholderDefault")
}
              disabled={loading || (isChatbotDisabled && !isAdminMode)}
              rows={1}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = `${Math.min(target.scrollHeight, 128)}px`;
              }}
            />

            {/* Send button */}
            <button
              type="submit"
              className={`flex items-center justify-center px-4 py-3 
      text-white rounded-xl shadow-sm hover:shadow-md 
      transition-all duration-200 transform hover:scale-105 active:scale-95
      disabled:opacity-50 disabled:cursor-not-allowed
      ${
        isAdminMode
          ? "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
          : "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
      }`}
              disabled={
                loading || !input.trim() || (isChatbotDisabled && !isAdminMode)
              }
              title={
  isAdminMode
    ? t("chatbotPage:sendToAdminTooltip")
    : isChatbotDisabled
    ? t("chatbotPage:placeholderDisabled") // ใช้ key เดียวกันได้
    : t("chatbotPage:sendToBotTooltip")
}

            >
              <FiArrowUp className="w-5 h-5" />
            </button>
          </form>

          {/* Conversation mode indicator */}
          {(isAdminMode || isChatbotDisabled) && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              {isAdminMode ? (
                <>
                  <FiShield className="w-3 h-3 text-green-500" />
                  <span>{t("chatbotPage:modeIndicatorAdmin")}</span>


                </>
              ) : (
                <>
                  <FiUser className="w-3 h-3 text-amber-500" />
                  <span>{t("chatbotPage:modeIndicatorWaiting")}</span>
                </>
              )}
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <div className={`${theme} m-7`}>
      <PrivacyPolicyModal
        isOpen={showPolicyModal}
        onAccept={handleAcceptPolicy}
        onDecline={handleDeclinePolicy}
      />
      <div
        className={`${getContainerClasses()} 
          flex flex-col overflow-hidden font-sans bg-white dark:bg-gray-900 
          transition-all duration-300 ease-in-out z-50
          backdrop-blur-sm border border-white/50 dark:border-gray-700/20`}
        style={{ filter: showPolicyModal ? "blur(4px)" : "none" }}
      >
        {/* Enhanced Header */}
        <div
          className={`flex items-center justify-between px-4 py-3 flex-shrink-0 rounded-t-2xl border-b shadow-sm ${
            isAdminMode
              ? "bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/30 border-green-200 dark:border-green-700 text-green-700 dark:text-green-200"
              : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border ${
                isAdminMode
                  ? "bg-green-100 dark:bg-green-700 border-green-200 dark:border-green-600"
                  : "bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
              }`}
            >
              {isAdminMode ? (
                <FiShield className="w-5 h-5 text-green-600 dark:text-green-400" />
              ) : (
                <img
                  src={chatboticon}
                  className="w-6 h-6 rounded-full object-cover"
                  alt="chatbot"
                />
              )}
            </div>
            {!isMinimized && (
              <div className="min-w-0">
                <h2
                  className={`text-sm sm:text-base font-bold truncate ${
                    isAdminMode // 👈 text-sm sm:text-base
                      ? "text-green-800 dark:text-green-200"
                      : "text-gray-800 dark:text-gray-200"
                  }`}
                >
                  {isAdminMode ? t("adminName") : t("botName")}
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                  <div
                    className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                      isAdminMode
                        ? "bg-green-500 shadow-sm shadow-green-400"
                        : isOnline
                        ? "bg-green-500 shadow-sm shadow-green-400"
                        : "bg-red-500 shadow-sm shadow-red-400"
                    }`}
                  />
                  <span>
                    {isAdminMode
                      ? t("chatbotPage:statusPrivateChat")
    : isOnline
    ? t("chatbotPage:statusOnline")
    : t("chatbotPage:statusOffline")}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Header buttons */}
          <div className="flex items-center gap-1">
            {!isMinimized && (
              <>
                <button
                  onClick={handleNewSession}
                  className={`hover:bg-opacity-20 rounded-lg p-2 transition-all duration-200 transform hover:scale-110 active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center ${
                    isAdminMode
                      ? "text-green-600 dark:text-green-400 hover:bg-green-600"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                  title={
                   cooldown > 0
    ? t("chatbotPage:newChatCooldownTooltip", { cooldown: cooldown })
    : t("chatbotPage:newChatTooltip")
                  }
                  disabled={isCreatingSession || cooldown > 0}
                >
                  {isCreatingSession ? (
                    <div className="w-5 h-5 border-2 border-gray-400 border-t-gray-600 rounded-full animate-spin"></div>
                  ) : (
                    <FiPlusSquare
                      className={`w-5 h-5 ${
                        cooldown > 0 ? "text-gray-300 dark:text-gray-600" : ""
                      }`}
                    />
                  )}
                </button>
              </>
            )}

            <button
              onClick={toggleMinimize}
              className={`hover:bg-opacity-20 rounded-lg p-2 transition-all duration-200 transform hover:scale-110 active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center ${
                isAdminMode
                  ? "text-green-600 dark:text-green-400 hover:bg-green-600"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
              title={isMinimized ? t("chatbotPage:maximizeTooltip") : t("chatbotPage:minimizeTooltip")}

            >
              {isMinimized ? (
                <FiMaximize2 className="w-5 h-5" />
              ) : (
                <FiMinimize2 className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={onClose}
              className="text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg p-2 transition-all duration-200 transform hover:scale-110 active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center"
              title={t("chatbotPage:closeTooltip")}
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {renderChatContent()}
      </div>

      {/* Enhanced CSS Animations */}
      <style>{`
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-in-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }

        .scrollbar-track-transparent::-webkit-scrollbar-track {
          background: transparent;
        }

        .scrollbar-thumb-gray-300::-webkit-scrollbar-thumb {
          background-color: #d1d5db;
          border-radius: 9999px;
        }

        .scrollbar-thumb-gray-300::-webkit-scrollbar-thumb:hover {
          background-color: #9ca3af;
        }

        .dark .scrollbar-thumb-gray-600::-webkit-scrollbar-thumb {
          background-color: #4b5563;
        }

        .dark .scrollbar-thumb-gray-600::-webkit-scrollbar-thumb:hover {
          background-color: #6b7280;
        }

        @media (hover: hover) {
          .group:hover .opacity-60 {
            opacity: 100;
          }
          .group:hover .opacity-80 {
            opacity: 100;
          }
        }

        @media (max-width: 640px) {
          .max-w-\[90\%\] {
            max-width: 95%;
          }
        }

        * {
          transition-property: color, background-color, border-color,
            text-decoration-color, fill, stroke, opacity, box-shadow, transform,
            filter, backdrop-filter;
          transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
          transition-duration: 200ms;
        }

        .bg-gradient-chat-user {
          background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
        }

        .bg-gradient-chat-admin {
          background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%);
        }

        .shadow-chat {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
            0 2px 4px -1px rgba(0, 0, 0, 0.06);
        }

        .shadow-chat:hover {
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
            0 4px 6px -2px rgba(0, 0, 0, 0.05);
        }

        @keyframes bounce {
          0%,
          80%,
          100% {
            transform: scale(0);
          }
          40% {
            transform: scale(1);
          }
        }

        .animate-bounce {
          animation: bounce 1.4s infinite ease-in-out both;
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        /* Enhanced admin mode styling */
        .admin-mode-gradient {
          background: linear-gradient(
            135deg,
            #d1fae5 0%,
            #a7f3d0 50%,
            #6ee7b7 100%
          );
        }

        .dark .admin-mode-gradient {
          background: linear-gradient(
            135deg,
            #064e3b 0%,
            #065f46 50%,
            #047857 100%
          );
        }

        /* Smooth transitions for mode changes */
        .mode-transition {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Enhanced focus states for accessibility */
        .focus-enhanced:focus {
          outlstyle2px solid #3b82f6;
          outline-offset: 2px;
        }

        .admin-focus:focus {
          outline: 2px solid #10b981;
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
};
