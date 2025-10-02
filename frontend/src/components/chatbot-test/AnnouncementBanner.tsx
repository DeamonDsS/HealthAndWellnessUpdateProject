// src/features/chatbot/components/AnnouncementBanner.tsx

import { useTranslation } from "react-i18next";

export const AnnouncementBanner = () => {
  // กำหนด namespace ที่จะใช้: 'chatbot'
  const { t } = useTranslation(["chatbot"]);

  return (
    <div
      className="flex items-start gap-4 p-4 rounded-2xl shadow-md
                 bg-gradient-to-br from-blue-50 to-blue-100 
                 dark:from-blue-500/20 dark:to-blue-300/10"
    >
      {/* Content */}
      <div className="flex-1">
        <ul className="space-y-1.5 text-xs sm:text-sm">
          <li className="flex items-start gap-2 text-gray-700 dark:text-gray-300">
            <span className="opacity-80">✅</span>
            <span>{t("announcement.providesInfo")}</span>
          </li>
          <li className="flex items-start gap-2 text-gray-700 dark:text-gray-300">
            <span className="opacity-80">✅</span>
            <span>{t("announcement.recommendsSources")}</span>
          </li>
          <li className="flex items-start gap-2 text-red-600 dark:text-red-400">
            <span className="opacity-80">❌</span>
            <span className="font-medium">{t("announcement.cannotDiagnose")}</span>
          </li>
          <li className="flex items-start gap-2 text-red-600 dark:text-red-400">
            <span className="opacity-80">❌</span>
            <span className="font-medium">{t("announcement.noPersonalInfo")}</span>
          </li>
        </ul>
      </div>
    </div>
  );
};
