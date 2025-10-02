import React, { useState, useEffect } from "react";
import { Search, Loader2 } from "lucide-react";
import {
  getStatusColor,
  getStatusIcon,
  getStatusText,
  formatDate,
} from "../base";
import { GetAllReport } from "../../../../services/report";
import ChangeStatusButton from "../ChangeStatusButton";
import PaginationBar from "../../../chatbotdashboard/Chatbotdashboard/PaginationBar";
import {
  ReportArticleResponse,
  ApiResReportArt,
} from "../../../../interface/articles";
import { useTranslation } from "react-i18next";

const ResolveReportA: React.FC = () => {
  const { t } = useTranslation(["article_resolve", "sys_noti"]);
  const [selectedReport, setSelectedReport] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [reports, setReports] = useState<ReportArticleResponse[]>([]);
  const [loading, setLoading] = useState(true);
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
        status_id: "8",
      });
      if (searchTerm) params.append("search", searchTerm);
      const response = await GetAllReport(params);
      const result: ApiResReportArt = await response.data;
      setReports(result.data || []);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
    } catch (error) {
      console.error(t("error_fetching"), error);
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
      if (pagination.page === 1) fetchReports();
      else setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(debounceTimer as NodeJS.Timeout);
  }, [searchTerm]);

  const handleSelectReport = (reportId: number) =>
    setSelectedReport((prev) =>
      prev.includes(reportId)
        ? prev.filter((id) => id !== reportId)
        : [...prev, reportId]
    );
  const handleSelectAll = () => {
    const allIds = reports.map((report) => Number(report.report_id));
    setSelectedReport(selectedReport.length === reports.length ? [] : allIds);
  };
  const handlePageChange = (newPage: number) =>
    setPagination((prev) => ({ ...prev, page: newPage }));

  const getSelectedReportsData = () => {
    const selectedReportsData = reports.filter((report) =>
      selectedReport.includes(Number(report.report_id))
    );
    return {
      ownerIDs: selectedReportsData.map((report) => report.owner_id),
      reporterIDs: selectedReportsData.map((report) => report.reporter_id),
      articleNames: selectedReportsData.map((report) => report.title),
      reason: selectedReportsData.map((report) => report.reason),
      articleId: selectedReportsData.map((report) => report.article_id),
    };
  };

  const selectedData = getSelectedReportsData();

  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen transition-colors">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6">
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
      </div>
      {selectedReport.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6 transition-colors">
          <div className="flex items-center justify-between">
            <p className="text-blue-800 dark:text-blue-200 font-medium">
              {t(
                selectedReport.length > 1
                  ? "selected_reports_plural"
                  : "selected_reports",
                { count: selectedReport.length }
              )}
            </p>
            <div className="flex space-x-3">
              <ChangeStatusButton
                reportType={"article"}
                reasonReport={selectedData.reason}
                targetId={selectedReport.map(String)}
                nexttargetId={selectedData.articleId}
                ownerID={selectedData.ownerIDs}
                reporterID={selectedData.reporterIDs}
                articleName={selectedData.articleNames}
                isButton={true}
                actionType={"resolve"}
              />
              <ChangeStatusButton
                reportType={"article"}
                reasonReport={selectedData.reason}
                targetId={selectedReport.map(String)}
                nexttargetId={selectedData.articleId}
                ownerID={selectedData.ownerIDs}
                reporterID={selectedData.reporterIDs}
                articleName={selectedData.articleNames}
                isButton={true}
                actionType={"report reject"}
              />
            </div>
          </div>
        </div>
      )}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            {t("list_title")}
          </h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="ml-2 text-gray-600 dark:text-gray-400">
              {t("loading")}
            </span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={
                          reports.length > 0 &&
                          selectedReport.length === reports.length
                        }
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-600 dark:bg-gray-700 focus:ring-blue-500"
                        disabled={reports.length === 0}
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_article")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_author")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_reporter")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_reason")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_status")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_date")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_change_status")}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {reports.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                      >
                        {t("no_results")}
                      </td>
                    </tr>
                  ) : (
                    reports.map((report) => (
                      <tr
                        key={report.report_id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedReport.includes(
                              Number(report.report_id)
                            )}
                            onChange={() =>
                              handleSelectReport(Number(report.report_id))
                            }
                            className="rounded border-gray-300 dark:border-gray-600 text-blue-600 dark:bg-gray-700 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-12 h-12 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0 dark:bg-gray-700">
                              <img
                                src={report.cover_url}
                                alt={report.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src =
                                    "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=80&h=80&fit=crop&crop=center";
                                }}
                              />
                            </div>
                            <div className="ml-4">
                              <p className="text-sm font-medium text-gray-900 line-clamp-2 max-w-xs dark:text-white">
                                {report.title}
                              </p>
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
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900 dark:text-white max-w-xs truncate">
                            {t(`sys_noti:${report.reason}`)}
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
                        <td className="px-6 py-4 whitespace-nowrap">
                          <ChangeStatusButton
                            reportType={"article"}
                            reasonReport={report.reason}
                            targetId={report.report_id.toString()}
                            nexttargetId={report.article_id}
                            ownerID={report.owner_id}
                            reporterID={report.reporter_id}
                            articleName={report.title}
                            isButton={false}
                            actionType={"resolve"}
                          />
                          <ChangeStatusButton
                            reportType={"article"}
                            reasonReport={report.reason}
                            targetId={report.report_id.toString()}
                            nexttargetId={report.article_id}
                            ownerID={report.owner_id}
                            reporterID={report.reporter_id}
                            articleName={report.title}
                            isButton={false}
                            actionType={"report reject"}
                          />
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

export default ResolveReportA;
