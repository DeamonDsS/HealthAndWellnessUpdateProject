import React, { useState, useEffect } from "react";
import { Search, Loader2 } from "lucide-react";
import {
  getStatusColor,
  getStatusIcon,
  getStatusText,
  formatDate,
} from "../base";
import { GetAllReport } from "../../../../services/report";
import PaginationBar from "../../../chatbotdashboard/Chatbotdashboard/PaginationBar";
import ReportSummaryCards from "../ReportSummary";
import {
  ReportCommentResponse,
  ApiResReportCM,
  ReportSummary,
} from "../../../../interface/comment";
import { useTranslation } from "react-i18next"; 

const CommentReport: React.FC = () => {
  const { t } = useTranslation("comment_report_page"); 
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [reports, setReports] = useState<ReportCommentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ReportSummary>({
    total_reports: 0,
    pending_reports: 0,
    resolved_reports: 0,
    rejected_reports: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
  });

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        type: "comment",
      });

      if (searchTerm) params.append("search", searchTerm);
      if (filterStatus !== "all") {
        const statusMap: { [key: string]: string } = {
          report_reject: "10",
          done: "9",
          pending: "8",
        };
        if (statusMap[filterStatus])
          params.append("status_id", statusMap[filterStatus]);
      }

      const response = await GetAllReport(params);
      const result: ApiResReportCM = await response.data;
      setReports(result.data || []);
      setSummary(result.summary);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
    } catch (error) {
      console.error(t("fetch_error"), error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [pagination.page, pagination.pageSize]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
      if (pagination.page === 1) fetchReports();
    }, 500);
    return () => clearTimeout(debounceTimer as NodeJS.Timeout);
  }, [searchTerm, filterStatus]);

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen transition-colors duration-300">
      <ReportSummaryCards summary={summary} loading={loading} />

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
              <input
                type="text"
                placeholder={t("search_placeholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                disabled={loading}
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              disabled={loading}
            >
              <option value="all">{t("status_all")}</option>
              <option value="done">{t("status_done")}</option>
              <option value="pending">{t("status_pending")}</option>
              <option value="report_reject">{t("status_rejected")}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            {t("report_list_title")}
          </h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="ml-2 text-gray-600 dark:text-gray-400">
              {t("loading_reports")}
            </span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("comment_id_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("content_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("owner_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("reporter_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("reason_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("status_header")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("date_header")}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {reports.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                      >
                        {t("no_reports_found")}
                      </td>
                    </tr>
                  ) : (
                    reports.map((report) => (
                      <tr
                        key={report.comment_id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-white">
                          <p className="text-sm font-medium">
                            {report.comment_id || t("untitled_comment")}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                          <div className="relative group max-w-[200px] overflow-hidden">
                            <span
                              className="block truncate"
                              title={report.content}
                            >
                              {report.content}
                            </span>
                            <div className="absolute hidden group-hover:block z-50 text-sm p-2 rounded w-[300px] top-full left-0 mt-1 shadow-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600">
                              {report.content}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                              {report.owner_avatar ? (
                                <img
                                  src={report.owner_avatar}
                                  alt={report.owner_name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-white text-xs font-semibold">
                                  {report.owner_name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "U"}
                                </span>
                              )}
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {report.owner_name || t("unknown_user")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                              {report.reporter_avatar ? (
                                <img
                                  src={report.reporter_avatar}
                                  alt={report.reporter_name}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <span className="text-white text-xs font-semibold">
                                  {report.reporter_name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "U"}
                                </span>
                              )}
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {report.reporter_name || t("unknown_user")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-900 dark:text-white">
                          <p className="text-sm max-w-xs truncate">
                            {report.reason || t("no_reason_provided")}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div
                            className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                              Number(report.status)
                            )}`}
                          >
                            <span className="mr-1">
                              {getStatusIcon(Number(report.status))}
                            </span>
                            {getStatusText(Number(report.status))}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(report.created_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              totalCount={pagination.totalCount}
              itemCount={reports.length}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default CommentReport;
