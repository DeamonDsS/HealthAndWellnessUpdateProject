// SlowestQuestionsTable.tsx

import React from 'react';
import { useTranslation } from 'react-i18next';
import { ISlowestQuestion } from '../../../interface/chatbot/IModelManagement';
import { MessageCircleWarning } from 'lucide-react';

interface SlowestQuestionsTableProps {
  data: ISlowestQuestion[];
}

const SlowestQuestionsTable: React.FC<SlowestQuestionsTableProps> = ({ data }) => {
  const { t } = useTranslation("performance");

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg mt-4">
        <MessageCircleWarning className="w-10 h-10 text-gray-400 dark:text-gray-500 mb-3" />
        <p className="text-md font-semibold text-gray-600 dark:text-gray-300">{t('table_no_data_title')}</p>
        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">{t('table_no_data_subtitle')}</p>
      </div>
    );
  }

  return (
    // ⭐️ [แก้ไข] ทำให้ตารางสามารถ scroll ได้บนจอเล็ก ⭐️
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
          <tr>
            {/* ⭐️ [แก้ไข] ปรับ Padding ของ Header ⭐️ */}
            <th scope="col" className="px-4 py-3 sm:px-6">{t('table_header_rank')}</th>
            <th scope="col" className="px-4 py-3 sm:px-6">{t('table_header_question')}</th>
            <th scope="col" className="px-4 py-3 sm:px-6 text-right">{t('table_header_response_time')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, index) => (
            <tr key={index} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
              {/* ⭐️ [แก้ไข] ปรับ Padding ของ Cell ⭐️ */}
              <td className="px-4 py-4 sm:px-6 font-medium text-gray-900 dark:text-white">{index + 1}</td>
              <td className="px-4 py-4 sm:px-6 max-w-xs sm:max-w-md truncate" title={item.question}>
                {item.question}
              </td>
              <td className="px-4 py-4 sm:px-6 text-right font-mono text-red-500 dark:text-red-400 font-bold">
                {item.response_time.toFixed(2)} {t('seconds_unit')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SlowestQuestionsTable;
