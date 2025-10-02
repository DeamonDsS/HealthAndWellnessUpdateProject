import React from "react";
import { useTranslation } from "react-i18next";
interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  totalCount?: number;
  itemCount?: number;
}

const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalCount = 0,
  itemCount = 0,
}) => {
  console.log( currentPage,totalPages,itemCount,totalCount);
  
  
  const { t } = useTranslation("common");
  const pageNumbers = [];
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, currentPage + 2);

  if (endPage - startPage + 1 < 5 && totalPages > 5) {
    if (currentPage - startPage < 2) {
      endPage = startPage + 4;
    } else if (endPage - currentPage < 2) {
      startPage = endPage - 4;
    }
  }

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-2">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Showing {itemCount} of {totalCount} articles
      </p>
      <div className="flex space-x-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm text-gray-700 dark:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t("previous")}
        </button>

        {pageNumbers.map((pageNum) => (
          <button
            key={pageNum}
            onClick={() => onPageChange(pageNum)}
            className={`px-3 py-1 rounded-lg transition-colors text-sm ${
              currentPage === pageNum
                ? "bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600"
                : "border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            {pageNum}
          </button>
        ))}
        {totalPages > 5 && currentPage < totalPages - 2 && (
          <span className="text-gray-500 dark:text-gray-400">...</span>
        )}
        {totalPages > 5 && !pageNumbers.includes(totalPages) && (
          <button
            onClick={() => onPageChange(totalPages)}
            className={`px-3 py-1 rounded-lg transition-colors text-sm border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700`}
          >
            {totalPages}
          </button>
        )}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm text-gray-700 dark:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t("next")}
        </button>
      </div>
    </div>
  );
};

export default PaginationBar;