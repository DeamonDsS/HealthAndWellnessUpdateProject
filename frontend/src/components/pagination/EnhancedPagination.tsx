// components/pagination/EnhancedPagination.tsx

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface EnhancedPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalResults: number;
  startIndex: number;
  endIndex: number;
}

const EnhancedPagination: React.FC<EnhancedPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalResults,
  startIndex,
  endIndex,
}) => {
  const { t } = useTranslation("keywordDashboard"); // หรือ namespace อื่นๆ ที่มีคำแปล pagination

  if (totalPages <= 1) {
    return null;
  }

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);
    } else {
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, currentPage + 2);
      if (currentPage <= 3) {
        startPage = 1;
        endPage = 5;
      } else if (currentPage >= totalPages - 2) {
        startPage = totalPages - 4;
        endPage = totalPages;
      }
      for (let i = startPage; i <= endPage; i++) pageNumbers.push(i);
    }
    return pageNumbers;
  };

  return (
    <div className="px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-700">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Showing X to Y of Z results (แสดงเฉพาะจอ Desktop) */}
        <div className="hidden sm:block text-sm text-gray-700 dark:text-gray-300 font-medium">
          {t('pagination_showing', 'Showing')} <span className="font-bold">{startIndex + 1}</span> {t('pagination_to', 'to')}{' '}
          <span className="font-bold">{Math.min(endIndex, totalResults)}</span> {t('pagination_of', 'of')}{' '}
          <span className="font-bold">{totalResults.toLocaleString()}</span> {t('pagination_results', 'results')}
        </div>

        <div className="flex items-center justify-center w-full sm:w-auto">
          {/* Previous Button */}
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="flex items-center px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">{t('pagination_previous', 'Previous')}</span>
          </button>

          {/* Page Numbers (แสดงเฉพาะจอ Desktop) */}
          <div className="hidden sm:flex items-center space-x-1 mx-2">
            {getPageNumbers().map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  currentPage === pageNum
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                }`}
              >
                {pageNum}
              </button>
            ))}
          </div>

          {/* Page X of Y (แสดงเฉพาะจอมือถือ) */}
          <div className="sm:hidden text-sm font-medium text-gray-700 dark:text-gray-300 mx-4">
            {t('pagination_page_mobile', 'Page {{currentPage}} of {{totalPages}}', { currentPage, totalPages })}
          </div>

          {/* Next Button */}
          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="flex items-center px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
          >
            <span className="hidden sm:inline mr-1">{t('pagination_next', 'Next')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default EnhancedPagination;
