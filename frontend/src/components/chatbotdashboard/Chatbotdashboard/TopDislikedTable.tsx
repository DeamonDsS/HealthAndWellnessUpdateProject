// TopDislikedTable.tsx

import React from 'react';
import { ThumbsDown, Loader2, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ITopDislikedQuestion } from '../../../interface/chatbot/IModelManagement';

interface TopDislikedTableProps {
  data: ITopDislikedQuestion[] | null | undefined;
}

const TopDislikedTable: React.FC<TopDislikedTableProps> = ({ data }) => {
  const { t } = useTranslation("feedback");

  const renderContent = () => {
    if (data === null || data === undefined) {
      return (
        <tr>
          <td colSpan={3} className="text-center py-12">
            <div className="flex items-center justify-center gap-2 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>{t('table_loading')}</span>
            </div>
          </td>
        </tr>
      );
    }

    if (data.length === 0) {
      return (
        <tr>
          <td colSpan={3} className="text-center py-12">
            <div className="flex flex-col items-center gap-2 text-gray-500 dark:text-gray-400">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
              <span className="font-semibold">{t('table_no_dislikes_title')}</span>
              <span className="text-sm">{t('table_no_dislikes_subtitle')}</span>
            </div>
          </td>
        </tr>
      );
    }

    return data.map((item, index) => (
      <tr key={index} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
        {/* ⭐️ [แก้ไข] ปรับ Padding ของ Cell ⭐️ */}
        <td className="px-2 py-4 sm:px-4 text-center font-medium text-gray-900 dark:text-white">
          {index + 1}
        </td>
        <td className="px-2 py-4 sm:px-4">
          <p className="text-gray-800 dark:text-gray-200 whitespace-normal break-words">
            {item.question}
          </p>
        </td>
        <td className="px-2 py-4 sm:px-4 text-center font-bold text-red-500 dark:text-red-400">
          <div className="flex items-center justify-center gap-2">
            <ThumbsDown className="w-4 h-4" />
            {item.dislike_count}
          </div>
        </td>
      </tr>
    ));
  };

  return (
    // ⭐️ [แก้ไข] ทำให้ตารางสามารถ scroll ได้บนจอเล็ก ⭐️
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
          <tr>
            {/* ⭐️ [แก้ไข] ปรับ Padding ของ Header ⭐️ */}
            <th scope="col" className="px-2 py-3 sm:px-4 w-12 text-center">{t('table_header_rank')}</th>
            <th scope="col" className="px-2 py-3 sm:px-4">{t('table_header_answer')}</th>
            <th scope="col" className="px-2 py-3 sm:px-4 w-24 text-center">{t('table_header_dislikes')}</th>
          </tr>
        </thead>
        <tbody>
          {renderContent()}
        </tbody>
      </table>
    </div>
  );
};

export default TopDislikedTable;
