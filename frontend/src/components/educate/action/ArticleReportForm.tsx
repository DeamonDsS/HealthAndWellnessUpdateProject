import { useState, useEffect } from "react";
import { useUserID, useUserName } from "../../pub/decodetoken";
import { CreateNotification } from "../../../services/notification";
import { useTranslation } from "react-i18next";

interface ArticleReportFormProps {
  articleId: string;
  articleName: string | undefined;
  isOpen: boolean;
  onCancel: () => void;
  onSubmit: (articleId: string, reason: string, detail: string) => void;
}

const ArticleReportForm = ({
  articleId,
  articleName,
  isOpen,
  onCancel,
  onSubmit,
}: ArticleReportFormProps) => {
  const { t } = useTranslation("article_report_form");
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const curruserID = useUserID();
  const currUsername = useUserName();
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;

  useEffect(() => {
    if (!isOpen) {
      setReason("");
      setDetail("");
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!reason) return;
    setIsSubmitting(true);
    try {
      await onSubmit(articleId, reason, detail);
      const notificationContent = {
        key: "reported_article",
        options: {
          articleName,
          username: currUsername,
        },
      };

      await CreateNotification({
        content: JSON.stringify(notificationContent),
        target_id: Number(articleId),
        user_id: Number(curruserID),
        receiver_id: 1,
        target_type_id: 1,
        link: FNUrl + "/admin/dashboard/articles",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  };

  const isSubmitDisabled = !reason || isSubmitting;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-[-15px] bg-black bg-opacity-50 flex items-center justify-center z-[50000] p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-80 md:w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t("title")}
          </h3>
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t("reason_label")}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 dark:text-white"
              disabled={isSubmitting}
            >
              <option value="">{t("select_reason_placeholder")}</option>
              <option value="spam">{t("reason_spam")}</option>
              <option value="harassment">{t("reason_harassment")}</option>
              <option value="hate_speech">{t("reason_hate_speech")}</option>
              <option value="inappropriate">{t("reason_inappropriate")}</option>
              <option value="misinformation">
                {t("reason_misinformation")}
              </option>
              <option value="copyright">{t("reason_copyright")}</option>
              <option value="other">{t("reason_other")}</option>
            </select>
          </div>

          {reason === "other" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("detail_label")}
              </label>
              <textarea
                placeholder={t("detail_placeholder")}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-3 rounded-lg dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                rows={4}
                disabled={isSubmitting}
              />
            </div>
          )}

          {reason && reason !== "other" && (
            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
              <p className="text-sm text-orange-800 dark:text-orange-200">
                {t("review_notice")}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 text-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            {t("cancel_button")}
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
            className="w-full sm:w-auto bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors duration-200 flex items-center justify-center"
          >
            {isSubmitting ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {t("submitting_button")}
              </>
            ) : (
              t("submit_button")
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ArticleReportForm;
