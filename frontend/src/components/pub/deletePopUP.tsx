import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

interface Props {
  onConfirm: () => void;
  onCancel: () => void;
  message?: string;
}

export default function DeletePopUp({ onConfirm, onCancel, message }: Props) {
  const { t } = useTranslation("modal_fev_confirm");

  return createPortal(
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 z-[9999] flex items-center justify-center">
      <div className="bg-white border border-gray-200 dark:bg-gray-800 dark:border-gray-700 rounded-xl shadow-xl dark:shadow-2xl w-full max-w-xs px-4 py-5">

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {t("title")}
        </h3>
        <p className="text-sm text-gray-700 dark:text-gray-400 mb-4">{message}</p>
        
        <div className="flex justify-end space-x-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded 
                       bg-gray-100 text-gray-700 hover:bg-gray-200 
                       dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600 transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded 
                       bg-red-600 text-white hover:bg-red-700 
                       transition-colors"
          >
            {t("confirm")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}