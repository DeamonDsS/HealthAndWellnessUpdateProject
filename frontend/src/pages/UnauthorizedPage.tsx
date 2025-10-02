import { useTranslation } from "react-i18next";
import { ShieldAlert } from "lucide-react";
import Navbar from "../components/pub/navbar";
export default function UnauthorizedPage() {
  const { t } = useTranslation("unauthorized_page");

  return (
    <>
      <Navbar />

      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-md mx-auto">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-red-600 dark:text-red-500 mb-4">
            {t("title")}
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            {t("subtitle")}
          </p>
          <a
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t("back_to_home")}
          </a>
        </div>
      </div>
    </>
  );
}
