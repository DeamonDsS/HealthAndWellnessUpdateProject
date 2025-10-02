import React, { useState, useEffect } from "react";
import { Search, Loader2 } from "lucide-react";
import { formatDate } from "../base";
import { GetAllComments } from "../../../../services/comment";
import {
  ApiCommentResponse,
  ApiResComment,
} from "../../../../interface/comment";
import ChangeStatusButton from "../ChangeStatusButton";
import PaginationBar from "../../../chatbotdashboard/Chatbotdashboard/PaginationBar";
import { useTranslation } from "react-i18next";

const RestoreComment: React.FC = () => {
  const { t } = useTranslation("comment_restore");
  const [selectedComments, setSelectedComments] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [comments, setComments] = useState<ApiCommentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
  });

  const fetchComments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        status: "archive",
      });
      if (searchTerm) params.append("search", searchTerm);
      const response = await GetAllComments(params);
      const result: ApiResComment = await response.data;
      setComments(result.data || []);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
    } catch (error) {
      console.error(t("error_fetching"), error);
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [pagination.page, pagination.pageSize]);
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (pagination.page === 1) fetchComments();
      else setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(debounceTimer as NodeJS.Timeout);
  }, [searchTerm]);

  const handleSelectComment = (commentId: number) =>
    setSelectedComments((prev) =>
      prev.includes(commentId)
        ? prev.filter((id) => id !== commentId)
        : [...prev, commentId]
    );
  const handleSelectAll = () => {
    const allIds = comments.map((a) => Number(a.comment_id));
    setSelectedComments(
      selectedComments.length === comments.length ? [] : allIds
    );
  };
  const handlePageChange = (newPage: number) =>
    setPagination((prev) => ({ ...prev, page: newPage }));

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
      {selectedComments.length > 0 && (
        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <p className="text-green-800 dark:text-green-200 font-medium">
              {t(
                selectedComments.length > 1
                  ? "selected_text_plural"
                  : "selected_text",
                { count: selectedComments.length }
              )}
            </p>
            <div className="flex space-x-3">
              <ChangeStatusButton
                targetId={selectedComments.map(String)}
                isButton={true}
                actionType={"restore2"}
              />
              <ChangeStatusButton
                targetId={selectedComments.map(String)}
                isButton={true}
                actionType={"delete2"}
              />
            </div>
          </div>
        </div>
      )}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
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
                          selectedComments.length === comments.length &&
                          comments.length > 0
                        }
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-600 dark:bg-gray-700 focus:ring-blue-500"
                        disabled={comments.length === 0}
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_id")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_parent_id")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_article_id")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_content")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_owner")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_status")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_date")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_action")}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {comments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                      >
                        {t("no_results")}
                      </td>
                    </tr>
                  ) : (
                    comments.map((comment) => (
                      <tr
                        key={comment.comment_id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedComments.includes(
                              Number(comment.comment_id)
                            )}
                            onChange={() =>
                              handleSelectComment(Number(comment.comment_id))
                            }
                            className="rounded border-gray-300 dark:border-gray-600 text-blue-600 dark:bg-gray-700 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-white">
                          {comment.comment_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-white">
                          {comment.parent_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-white">
                          {comment.article_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                          <div className="relative group max-w-[200px] overflow-hidden">
                            <span
                              className="block truncate"
                              title={comment.content}
                            >
                              {comment.content}
                            </span>
                            <div className="absolute hidden group-hover:block z-50 text-sm p-2 rounded w-[300px] top-full left-0 mt-1 shadow-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600">
                              {comment.content}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                              {comment.owner_avatar ? (
                                <img
                                  src={comment.owner_avatar}
                                  alt={comment.owner_name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-white text-xs font-semibold">
                                  {comment.owner_name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "U"}
                                </span>
                              )}
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {comment.owner_name || "Unknown User"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {comment.deleted_at != null
                            ? t("status_archive")
                            : t("status_public")}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(comment.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex space-x-2">
                            <ChangeStatusButton
                              targetId={comment.comment_id?.toString()}
                              isButton={false}
                              actionType={"restore2"}
                            />
                            <ChangeStatusButton
                              targetId={comment.comment_id?.toString()}
                              isButton={false}
                              actionType={"delete2"}
                            />
                          </div>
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
              itemCount={comments.length}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default RestoreComment;
