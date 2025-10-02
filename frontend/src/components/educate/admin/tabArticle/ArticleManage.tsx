import React, { useState, useEffect } from "react";
import { Search, Filter, Plus, Edit, Eye, Loader2 } from "lucide-react";
import {
  getStatusColor,
  getStatusIcon,
  getStatusText,
  formatDate,
} from "../base";
import MinimalDashboard from "../MinimalDashboard";
import ChangeStatusButton from "../ChangeStatusButton";
import PaginationBar from "../../../chatbotdashboard/Chatbotdashboard/PaginationBar";
import { useNavigate } from "react-router-dom";
import { GetTags } from "../../../../services/tag";
import { GetCategories } from "../../../../services/category";
import { SearchArticle } from "../../../../services/articles";
import {
  Tag,
  Category,
  ArticleData,
  ApiResArticle,
  DataSummary,
} from "../../../../interface/articles";
import { useTranslation } from "react-i18next";

const ArticleManage: React.FC = () => {
  const { t } = useTranslation(["article_manage", "db_content"],);
  const [selectedArticles, setSelectedArticles] = useState<number[]>([]);
  const [summary, setSummary] = useState<DataSummary>();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
  });

  const fetchInitialData = async () => {
    try {
      const [categoriesRes, tagsRes] = await Promise.all([
        GetCategories(),
        GetTags(),
      ]);
      setCategories(categoriesRes.data || []);
      setTags(tagsRes.data || []);
    } catch (error) {
      console.error("Error fetching initial data:", error);
    }
  };

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        self_only: "false",
      });
      if (searchTerm) params.append("search", searchTerm);
      if (filterCategory !== "all")
        params.append("category_id", filterCategory);
      if (selectedTags.length > 0)
        params.append("tag_ids", selectedTags.join(","));
      if (filterStatus !== "all") {
        const statusMap: { [key: string]: string } = {
          draft: "1",
          review: "2",
          published: "3",
          rejected: "4",
          archived: "5",
          pending: "7",
        };
        if (statusMap[filterStatus])
          params.append("status_id", statusMap[filterStatus]);
      }
      const response = await SearchArticle(params);
      const result: ApiResArticle = response.data;
      setArticles(result.data || []);
      setSummary(response.data.summary);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
    } catch (error) {
      console.error(t("error_fetching_articles"), error);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);
  useEffect(() => {
    fetchArticles();
  }, [pagination.page, pagination.pageSize]);
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (pagination.page === 1) fetchArticles();
      else setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(debounceTimer as NodeJS.Timeout);
  }, [searchTerm, filterStatus, filterCategory, selectedTags]);

  const handleSelectArticle = (targetId: number) =>
    setSelectedArticles((prev) =>
      prev.includes(targetId)
        ? prev.filter((id) => id !== targetId)
        : [...prev, targetId]
    );
  const handleTagToggle = (tagId: number) =>
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  const clearFilters = () => {
    setFilterStatus("all");
    setFilterCategory("all");
    setSelectedTags([]);
    setSearchTerm("");
  };
  const handleSelectAll = () => {
    const allIds = articles.map((a) => Number(a.ID));
    setSelectedArticles(
      selectedArticles.length === articles.length ? [] : allIds
    );
  };
  const handlePageChange = (newPage: number) =>
    setPagination((prev) => ({ ...prev, page: newPage }));

  const getTranslatedCategoryName = (category: Category) =>
    t(`db_content:${category.category_key}`, category.category_name);
  const getTranslatedTagName = (tag: Tag) =>
    t(`db_content:${tag.tag_key}`, tag.name);

  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen transition-colors">
      <MinimalDashboard data={summary} />
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6 transition-colors">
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
              <option value="all">{t("all_status")}</option>
              <option value="published">{t("published")}</option>
              <option value="draft">{t("draft")}</option>
              <option value="review">{t("under_review")}</option>
              <option value="archived">{t("archived")}</option>
              <option value="rejected">{t("rejected")}</option>
              <option value="pending">{t("pending_revision")}</option>
            </select>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() =>
                !loading && navigate("/admin/Dashboard/article/write")
              }
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              disabled={loading}
            >
              <Plus className="w-4 h-4" />
              <span>{t("new_article_button")}</span>
            </button>
            <button
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 text-gray-700 dark:text-gray-200"
              disabled={loading}
              onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
            >
              <Filter className="w-4 h-4" />
              <span>{t("advanced_filter_button")}</span>
              {(filterCategory !== "all" || selectedTags.length > 0) && (
                <span className="ml-1 bg-blue-500 text-white text-xs rounded-full w-2 h-2"></span>
              )}
            </button>
          </div>
        </div>
      </div>
      {showAdvancedFilter && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
              {t("advanced_filters_title")}
            </h3>
            <button
              onClick={clearFilters}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-500 transition-colors"
            >
              {t("clear_all_filters")}
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("category_label")}
              </label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={loading}
              >
                <option value="all">{t("all_categories")}</option>
                {categories.map((category) => (
                  <option key={category.ID} value={category.ID.toString()}>
                    {getTranslatedCategoryName(category)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("tags_label")}
              </label>
              <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-40 overflow-y-auto">
                {tags.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t("no_tags_available")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <button
                        key={tag.ID}
                        onClick={() => handleTagToggle(tag.ID)}
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                          selectedTags.includes(tag.ID)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                        disabled={loading}
                      >
                        {getTranslatedTagName(tag)}
                        {selectedTags.includes(tag.ID) && (
                          <span className="ml-1 text-xs">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selectedTags.length > 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {t(
                    selectedTags.length > 1
                      ? "tags_selected_plural"
                      : "tags_selected",
                    { count: selectedTags.length }
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      {selectedArticles.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6 transition-colors">
          <div className="flex items-center justify-between">
            <p className="text-blue-800 dark:text-blue-200 font-medium">
              {t(
                selectedArticles.length > 1
                  ? "selected_articles_plural"
                  : "selected_articles",
                { count: selectedArticles.length }
              )}
            </p>
            <div className="flex space-x-3">
              <ChangeStatusButton
                targetId={selectedArticles.map(String)}
                isButton={true}
                actionType={"archive"}
              />
              <ChangeStatusButton
                targetId={selectedArticles.map(String)}
                isButton={true}
                actionType={"delete"}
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
                          selectedArticles.length === articles.length &&
                          articles.length > 0
                        }
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                        disabled={articles.length === 0}
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_article")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_author")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_status")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_views")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_date")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("table_actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {articles.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                      >
                        {t("no_results")}
                      </td>
                    </tr>
                  ) : (
                    articles.map((article) => (
                      <tr
                        key={article.ID}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedArticles.includes(
                              Number(article.ID)
                            )}
                            onChange={() =>
                              handleSelectArticle(Number(article.ID))
                            }
                            className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden flex-shrink-0">
                              <img
                                src={article.cover_url}
                                alt={article.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src =
                                    "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=80&h=80&fit=crop&crop=center";
                                }}
                              />
                            </div>
                            <div className="ml-4">
                              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 max-w-xs">
                                {article.title}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                              {article.User?.avatar_url ? (
                                <img
                                  src={article.User?.avatar_url}
                                  alt={article.User?.user_name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-white text-xs font-semibold">
                                  {article.User?.user_name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "U"}
                                </span>
                              )}
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {`${article.User?.user_name || ""} `.trim() ||
                                  t("unknown_user")}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div
                            className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                              article.status_id
                            )}`}
                          >
                            <span className="mr-1">
                              {getStatusIcon(article.status_id)}
                            </span>
                            {getStatusText(article.status_id)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Eye className="w-4 h-4 mr-2 text-gray-400 dark:text-gray-500" />
                            <span className="text-sm text-gray-900 dark:text-white">
                              {(article.views_count || 0).toLocaleString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(article.UpdatedAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex space-x-2">
                            <button title={ t("view")} className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 transition-colors p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900">
                              <Eye
                            
                                onClick={() =>
                                  navigate(
                                    `/admin/dashboard/articles/preview/${article.ID}`
                                  )
                                }
                                
                                className="w-4 h-4"
                              />
                              
                            </button>
                            <button  title={ t("edit")} className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 transition-colors p-1 rounded hover:bg-green-50 dark:hover:bg-green-900">
                              <Edit
                                onClick={() =>
                                  navigate(
                                    `/admin/dashboard/articles/edit/${article.ID}`
                                  )
                                }
                                className="w-4 h-4"
                              />
                            </button>
                            <ChangeStatusButton
                              targetId={article.ID?.toString()}
                              isButton={false}
                              actionType={"archive"}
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
              itemCount={articles.length}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default ArticleManage;
