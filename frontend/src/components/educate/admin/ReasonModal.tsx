import React from "react";
import { useTranslation } from "react-i18next";

type Props = {
  visible: boolean;
  reason: string;
  setReason: React.Dispatch<React.SetStateAction<string>>;
  onCancel: () => void;
  onSubmit: () => void;
};

export default function RejectModal({
  visible,
  reason,
  setReason,
  onCancel,
  onSubmit,
}: Props) {
  const { t } = useTranslation("reject_modal");

  if (!visible) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  };

  return (
    <div 
      className="fixed inset-[-15px] bg-black/40 flex items-center justify-center z-[9999] p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-md p-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
          {t("title")}
        </h2>
        <textarea
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-3 w-full border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
          placeholder={t("placeholder")}
        />
        <div className="mt-4 flex justify-end space-x-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-md border border-gray-400 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            {t("cancel_button")}
          </button>
          <button
            onClick={onSubmit}
            className="px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-700 hover:shadow-md transition-colors"
          >
            {t("submit_button")}
          </button>
        </div>
      </div>
    </div>
  );
}
