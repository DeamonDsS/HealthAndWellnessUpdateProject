import { useTranslation } from "react-i18next";
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination2({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {

  const {t} = useTranslation("common");
  return (
    <div className="flex justify-center items-center space-x-2 pt-4 ">
      <button
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
      >
        {t("previous")}
      </button>
      <span className="text-sm text-gray-700 dark:text-gray-200">
           {currentPage} / {totalPages}
      </span>
      <button
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage === totalPages}
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
      >
        {t("next")}
      </button>
    </div>
  );
}
