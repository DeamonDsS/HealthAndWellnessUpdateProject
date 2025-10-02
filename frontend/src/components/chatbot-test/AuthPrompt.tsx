// src/features/chatbot/components/AuthPrompt.tsx

import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
// ตรวจสอบให้แน่ใจว่า path ไปยังโลโก้ถูกต้อง
import Logo from "../../assets/chatbot/logo-chatbot.png"; 

type AuthPromptProps = {
  onEmergencyClick: () => void;
};

export const AuthPrompt = ({ onEmergencyClick }: AuthPromptProps) => {
  const navigate = useNavigate();
  // กำหนด namespace ที่จะใช้: 'chatbot' และ 'user_menu'
  const { t } = useTranslation(["chatbot", "user_menu"]);

  return (
    <div
      className="flex flex-col items-center justify-center h-full  
                  text-center bg-gray-50 dark:bg-transparent"
    >
      {/* Logo */}
      <div className="w-16 h-16 mb-3">
        <img
          src={Logo}
          alt="App Logo"
          className="w-full h-full object-contain rounded-full"
        />
      </div>

      {/* Title */}
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
        {t("authPrompt.welcome")}
      </h2>

      {/* Description */}
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 max-w-xs">
        {t("authPrompt.description")}
      </p>

      {/* Action buttons */}
      <div className="space-y-3 w-full max-w-[280px]">
        <button
          onClick={() => navigate("/signin")}
          className="w-full py-2.5 px-4 rounded-2xl font-semibold text-white 
                     bg-gradient-to-tr from-blue-700 to-blue-400 hover:bg-blue-600 
                     transform transition-all duration-200 hover:scale-[1.03] 
                     focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                     dark:focus:ring-offset-gray-900"
        >
          {t("user_menu:signin")} / {t("user_menu:signup")}
        </button>

        <button
          onClick={onEmergencyClick}
          className="w-full py-2.5 px-4 rounded-2xl font-semibold text-white 
                     bg-gradient-to-tr from-red-700 to-red-400 hover:bg-red-600 
                     transform transition-all duration-200 hover:scale-[1.03] 
                     focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500
                     dark:focus:ring-offset-gray-900"
        >
          {t("authPrompt.emergencyButton")}
        </button>
      </div>
    </div>
  );
};
