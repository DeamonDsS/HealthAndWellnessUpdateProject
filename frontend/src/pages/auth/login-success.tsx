import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle, AlertCircle, Loader } from "lucide-react";
import PrivacyPolicyModal from "../../components/policy/policyModal";
import { updateUserPolicy, GetCurrentUser } from "../../services/auth";

function LoginSuccess() {
  const { t } = useTranslation("login_success_page");
  const [message, setMessage] = useState(t("processing"));
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tokenFromURL = new URLSearchParams(location.search).get("token");
    const tokenFromStorage = localStorage.getItem("token");
    const token = tokenFromURL || tokenFromStorage;

    setCurrentToken(token);

    const processToken = async () => {
      if (!token) {
        setStatus("error");
        setMessage(t("token_not_found_error"));
        setTimeout(() => navigate("/signin"), 3000);
        return;
      }

      // --- ⭐️ แก้ไข: Set token to localStorage only if it's from the URL
      // This prevents overwriting a potentially valid token from storage
      if (tokenFromURL) {
        localStorage.setItem("token", tokenFromURL);
      }

      try {
        const userProfile = await GetCurrentUser();
        // ตรวจสอบว่า API คืนข้อมูลมาถูกต้อง

        if (userProfile.data.accept_policy === false) {
          setShowPolicyModal(true);
        } else {
          setStatus("success");
          setMessage(t("success"));
          setTimeout(() => navigate("/"), 2500);
        }
      } catch (error) {
        console.error("Error processing token or fetching profile:", error);
        setStatus("error");
        setMessage(t("generic_error"));
        localStorage.removeItem("token");
        setTimeout(() => navigate("/signin"), 3000);
      }
    };

    processToken();
  }, [location, navigate, t]);

  const handleAcceptPolicy = async () => {
    if (!currentToken) return;
    setShowPolicyModal(false);
    setStatus("loading");
    setMessage("กำลังบันทึกการยอมรับ...");

    try {

      const res = await updateUserPolicy();
      if (res.data?.access_token) {
        localStorage.setItem("token", res.data.access_token);
      }

      setStatus("success");
      setMessage(t("success"));
      setTimeout(() => navigate("/"), 2000);
    } catch (error) {
      setStatus("error");
      setMessage("เกิดข้อผิดพลาดในการบันทึก");
      setTimeout(() => navigate("/signin"), 3000);
    }
  };

  const handleDeclinePolicy = () => {
    setShowPolicyModal(false);
    setStatus("error");
    setMessage("คุณต้องยอมรับนโยบายเพื่อใช้งาน");
    localStorage.removeItem("token");
    setTimeout(() => navigate("/signin"), 3000);
  };

  const getIcon = () => {
    switch (status) {
      case "loading":
        return (
          <div className="relative">
            <Loader className="w-16 h-16 text-blue-500 animate-spin" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-blue-200 dark:border-blue-800 rounded-full animate-pulse"></div>
          </div>
        );
      case "success":
        return (
          <div className="relative">
            <CheckCircle className="w-16 h-16 text-green-500 animate-bounce" />
            <div className="absolute -inset-2 w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full animate-ping opacity-20"></div>
          </div>
        );
      case "error":
        return (
          <div className="relative">
            <AlertCircle className="w-16 h-16 text-red-500 animate-pulse" />
            <div className="absolute -inset-2 w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full animate-pulse opacity-30"></div>
          </div>
        );
      default:
        return null;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "loading":
        return "text-blue-600 dark:text-blue-400";
      case "success":
        return "text-green-600 dark:text-green-400";
      case "error":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  const getProgressBar = () => {
    if (status === "loading") {
      return (
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-6 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse"></div>
        </div>
      );
    }
    if (status === "success") {
      return (
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-6 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-green-500 to-green-400 rounded-full w-full transition-all duration-1000 ease-out"></div>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <PrivacyPolicyModal
        isOpen={showPolicyModal}
        onAccept={handleAcceptPolicy}
        onDecline={handleDeclinePolicy}
      />

      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-4 -left-4 w-72 h-72 bg-purple-300 dark:bg-purple-600 rounded-full mix-blend-multiply dark:mix-blend-overlay filter blur-xl opacity-20 animate-blob"></div>
          <div className="absolute -top-4 -right-4 w-72 h-72 bg-yellow-300 dark:bg-yellow-600 rounded-full mix-blend-multiply dark:mix-blend-overlay filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 dark:bg-pink-600 rounded-full mix-blend-multiply dark:mix-blend-overlay filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        <div
          className={`relative max-w-md w-full transition-all duration-1000 ease-out transform ${
            isVisible
              ? "translate-y-0 opacity-100 scale-100"
              : "translate-y-8 opacity-0 scale-95"
          }`}
        >
          <div className="relative p-8 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/50">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-2">
                {t("title")}
              </h1>
              <div className="w-16 h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mx-auto"></div>
            </div>

            {getProgressBar()}

            <div className="flex justify-center mb-8">
              <div className="relative">{getIcon()}</div>
            </div>

            <div className="text-center">
              <p
                className={`text-lg font-medium transition-all duration-500 ${getStatusColor()}`}
              >
                {message}
              </p>

              {status === "loading" && (
                <div className="flex justify-center mt-4 space-x-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                  <div
                    className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                    style={{ animationDelay: "0.1s" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                    style={{ animationDelay: "0.2s" }}
                  ></div>
                </div>
              )}

              {status === "success" && (
                <div className="mt-4 text-sm text-gray-600 dark:text-gray-300">
                  <p className="animate-fade-in-up">{t("redirect_success")}</p>
                </div>
              )}

              {status === "error" && (
                <div className="mt-4 text-sm text-gray-600 dark:text-gray-300">
                  <p className="animate-fade-in-up">{t("redirect_error")}</p>
                </div>
              )}
            </div>

            <div className="absolute top-4 right-4 w-2 h-2 bg-blue-400 rounded-full animate-ping opacity-60"></div>
            <div className="absolute bottom-4 left-4 w-1 h-1 bg-purple-400 rounded-full animate-pulse"></div>
          </div>

          <div className="absolute -z-10 top-0 left-0 w-full h-full">
            <div className="absolute top-8 left-8 w-4 h-4 border border-blue-300 dark:border-blue-600 rounded-full animate-float"></div>
            <div className="absolute top-16 right-12 w-2 h-2 bg-purple-300 dark:bg-purple-600 rounded-full animate-float-delayed"></div>
            <div className="absolute bottom-12 right-8 w-3 h-3 border border-pink-300 dark:border-pink-600 rounded-square animate-float"></div>
          </div>
        </div>
      </div>
    </>
  );
}

export default LoginSuccess;
