// components/chatbotdashboard/keywords/UnifiedComparisonTable.tsx

import React from "react";
import { Globe, MessageSquare, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface ComparisonRow {
  rank: number;
  keyword: string;
  webCount: number | null;
  lineCount: number | null;
  isCommon: boolean;
}

interface UnifiedComparisonTableProps {
  data: ComparisonRow[];
  loading: boolean;
}

const UnifiedComparisonTable: React.FC<UnifiedComparisonTableProps> = ({
  data,
  loading,
}) => {
  const { t } = useTranslation("keywordDashboard");

  if (loading) {
    return (
      <div className="text-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          {t("compare_generating", "Generating Comparison...")}
        </p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center p-8 rounded-2xl">
        <p className="text-gray-500 dark:text-gray-400">
          {t(
            "compare_no_data",
            "No keyword data available for comparison in this period."
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left min-w-[600px]">
        <thead>
          <tr className="border-b-2 border-gray-200 dark:border-gray-700">
            <th className="p-2 sm:p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 w-12 sm:w-16">
              {t("table_header_rank")}
            </th>
            <th className="p-2 sm:p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
              {t("table_header_keyword")}
            </th>
            <th className="p-2 sm:p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 text-center w-28 sm:w-40">
              <div className="flex items-center justify-center gap-2">
                <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
                <span>{t("tab_web")}</span>
              </div>
            </th>
            <th className="p-2 sm:p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 text-center w-28 sm:w-40">
              <div className="flex items-center justify-center gap-2">
                <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
                <span>{t("tab_line")}</span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row.rank}
              className={`border-b border-gray-100 dark:border-gray-700/50 transition-colors duration-150 ${
                row.isCommon
                  ? "bg-green-50/50 dark:bg-green-900/20"
                  : "hover:bg-gray-50 dark:hover:bg-gray-700/50"
              }`}
            >
              <td className="p-2 sm:p-4 text-sm text-gray-500 dark:text-gray-400 font-medium">
                {row.rank}
              </td>
              <td className="p-2 sm:p-4 font-medium text-gray-800 dark:text-gray-200">
                <div className="flex items-center gap-2">
                  <span>{row.keyword}</span>
                  {row.isCommon && (
                    <CheckCircle2
                      className="w-4 h-4 text-green-500 flex-shrink-0"
                      title={t(
                        "compare_common_tooltip",
                        "Found in both Web and LINE"
                      )}
                    />
                  )}
                </div>
              </td>
              <td className="p-2 sm:p-4 text-gray-600 dark:text-gray-300 text-center font-mono">
                {row.webCount !== null ? row.webCount.toLocaleString() : "-"}
              </td>
              <td className="p-2 sm:p-4 text-gray-600 dark:text-gray-300 text-center font-mono">
                {row.lineCount !== null ? row.lineCount.toLocaleString() : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default UnifiedComparisonTable;
