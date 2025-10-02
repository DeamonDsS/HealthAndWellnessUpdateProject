import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

interface Props {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ModalFevConfirm({ onConfirm, onCancel }: Props) {
  const { t } = useTranslation("modal_fev_confirm");

  return createPortal(
    <div className="fixed inset-0 bg-black/40 z-[9999] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-xs px-4 py-5  dark:bg-gray-800 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          {t("title")}
        </h3>
        <p className="text-sm text-gray-600 mb-4">{t("message")}</p>
        <div className="flex justify-end space-x-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded bg-gray-200 hover:bg-gray-300"
          >
            {t("cancel")}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700"
          >
            {t("confirm")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
