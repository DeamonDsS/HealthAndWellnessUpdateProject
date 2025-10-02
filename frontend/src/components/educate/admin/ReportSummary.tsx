import React from "react";
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  XCircle 
} from "lucide-react";
import { ReportSummary } from "../../../interface/articles";
import { useTranslation } from "react-i18next";

interface ReportSummaryCardsProps {
  summary: ReportSummary;
  loading: boolean;
}

const ReportSummaryCards: React.FC<ReportSummaryCardsProps> = ({ 
  summary, 
  loading 
}) => {
  const { t } = useTranslation("report_summary");

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2 w-full">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-3/4"></div>
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-1/2"></div>
              </div>
              <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse flex-shrink-0 ml-4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      {/* Total Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("total_reports")}</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{summary.total_reports}</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-900 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </div>

      {/* Pending Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("pending_reports")}</p>
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{summary.pending_reports}</p>
          </div>
          <div className="p-3 bg-orange-50 dark:bg-orange-900 rounded-lg">
            <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
          </div>
        </div>
      </div>

      {/* Resolved Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("resolved_reports")}</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{summary.resolved_reports}</p>
          </div>
          <div className="p-3 bg-green-50 dark:bg-green-900 rounded-lg">
            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
          </div>
        </div>
      </div>

      {/* Rejected Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{t("rejected_reports")}</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{summary.rejected_reports}</p>
          </div>
          <div className="p-3 bg-red-50 dark:bg-red-900 rounded-lg">
            <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportSummaryCards;
