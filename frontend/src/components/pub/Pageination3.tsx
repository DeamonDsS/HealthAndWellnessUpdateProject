import React from "react";
import { useTranslation } from "react-i18next";
interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  totalCount?: number;
  itemCount?: number;
}

const Pagination3: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const {t} = useTranslation("common");
  return (
    <div className="flex justify-center items-center space-x-2 pt-4  ">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
      >
        {t("previous")}
      </button>
      <p className="text-sm text-gray-500 dark:text-gray-400">
      </p>
      <span className="text-sm text-gray-700 dark:text-gray-200">
         {(currentPage)} / {totalPages}
      </span>

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
      >
        {t("next")}
      </button>
    </div>
  );
};

export default Pagination3;