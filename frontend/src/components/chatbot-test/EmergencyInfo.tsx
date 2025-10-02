// src/features/chatbot/components/EmergencyInfo.tsx

import { useTranslation } from "react-i18next";

/**
 * A compact component that displays critical emergency contact information.
 */

// Object สำหรับ map สี เพื่อป้องกัน Tailwind CSS Purging
const colorClasses = {
  red: {
    border: "border-red-300",
    hoverBg: "hover:bg-red-50",
    darkHoverBg: "dark:hover:bg-red-900/30",
    text: "text-red-700",
    darkText: "dark:text-red-300",
  },
  green: {
    border: "border-green-300",
    hoverBg: "hover:bg-green-50",
    darkHoverBg: "dark:hover:bg-green-900/30",
    text: "text-green-700",
    darkText: "dark:text-green-300",
  },
  blue: {
    border: "border-blue-300",
    hoverBg: "hover:bg-blue-50",
    darkHoverBg: "dark:hover:bg-blue-900/30",
    text: "text-blue-700",
    darkText: "dark:text-blue-300",
  },
  orange: {
    border: "border-orange-300",
    hoverBg: "hover:bg-orange-50",
    darkHoverBg: "dark:hover:bg-orange-900/30",
    text: "text-orange-700",
    darkText: "dark:text-orange-300",
  },
};

export const EmergencyInfo = () => {
  // กำหนด namespace ที่จะใช้: 'chatbot'
  const { t } = useTranslation(["chatbot"]);

  const contacts = [
    { tel: "1669", label: t("emergencyInfo.labels.medical"), color: "red", icon: "🚑" },
    { tel: "1323", label: t("emergencyInfo.labels.mentalHealth"), color: "green", icon: "❤️" },
    { tel: "191", label: t("emergencyInfo.labels.urgent"), color: "blue", icon: "🚨" },
    { tel: "199", label: t("emergencyInfo.labels.fire"), color: "orange", icon: "🔥" },
  ];

  return (
    <div
      className="p-5 sm:p-6 text-center rounded-2xl 
                 bg-gradient-to-br from-red-50 to-red-100 
                 dark:from-red-900/30 dark:to-red-800/40 
                 shadow-lg"
    >
      {/* Warning Icon */}
      <svg
        className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-red-500 dark:text-red-400 mb-3 sm:mb-4 drop-shadow-md"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>

      <h2 className="text-lg sm:text-xl font-bold text-red-800 dark:text-red-200 mb-1.5">
        {t("emergencyInfo.title")}
      </h2>

      <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-5 sm:mb-6">
        {t("emergencyInfo.subtitle")}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {contacts.map(({ tel, label, color, icon }) => {
          const colors = colorClasses[color as keyof typeof colorClasses];
          return (
            <a
              key={tel}
              href={`tel:${tel}`}
              className={`p-3 sm:p-4 rounded-xl border transition-all 
                         bg-white/80 hover:shadow-lg backdrop-blur-sm
                         dark:bg-gray-800/80 dark:border-gray-700 
                         ${colors.border} ${colors.hoverBg} ${colors.darkHoverBg}`}
            >
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-1">
                {label}
              </div>
              <div className={`font-bold text-base sm:text-lg ${colors.text} ${colors.darkText}`}>
                <span className="mr-1.5">{icon}</span>{tel}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
};
