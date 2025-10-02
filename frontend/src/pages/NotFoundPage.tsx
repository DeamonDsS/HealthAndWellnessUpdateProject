import Navbar from "../components/pub/navbar";
import { useTranslation } from "react-i18next";

export default function NotFoundPage() {
  const { t } = useTranslation("not_found_page");

  return (
    <>
      <Navbar />

      <div className="text-center py-20 bg-white dark:bg-gray-800 min-h-screen">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">
          {t("title")}
        </h1>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          {t("subtitle")}
        </p>
        <a
          href="/"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {t("back_to_home")}
        </a>
      </div>
    </>
  );
}