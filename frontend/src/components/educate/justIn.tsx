import { useEffect, useState } from "react";
import { SearchArticle } from "../../services/articles";
import { ArticleData, ApiResArticle } from "../../interface/articles";
import { useParams } from "react-router-dom";
import ArticleCard from "./artileCard";
import Pagination3 from "../pub/Pageination3";
import { useTranslation } from "react-i18next";

const JustIn = () => {
  const { t } = useTranslation("just_in");
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 8,
    totalCount: 0,
    totalPages: 0,
  });
  const { id } = useParams<{ id: string }>();
  const safeId: string = id!;

  useEffect(() => {
    const fetchData = async () => {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        self_only: "false",
        category_id: safeId,
        public: "true",
      });
      try {
        const response = await SearchArticle(params);
        const result: ApiResArticle = response.data;
        setArticles(result.data || []);
        setPagination((prev) => ({
          ...prev,
          totalCount: result.total_count,
          totalPages: result.total_pages,
        }));
      } catch (error) {
        console.error("Error fetching articles:", error);
      }
    };
    if (safeId) {
      fetchData();
    }
  }, [pagination.page, pagination.pageSize, safeId]);

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  return (
    <div className="flex flex-col items-center h-auto">
      <div className="flex flex-col w-[90%] gap-4 m- p-0 md:px-40">
        <div className="mt-4 mb-4">
          <hr className="border-t border-gray-300" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-3 sm:mb-6">
          {articles.map((item, idx) => (
            <ArticleCard key={idx} item={item} />
          ))}
        </div>
        {pagination.totalCount > pagination.pageSize && (
          <div className="mb-3 sm:mb-6">
            <Pagination3
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              totalCount={pagination.totalCount}
              itemCount={articles.length}
            />
          </div>
        )}
        {articles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <svg
              className="w-12 h-12 mb-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.75 9.75h.008v.008H9.75V9.75zm4.5 0h.008v.008h-.008V9.75zm-4.5 4.5h.008v.008H9.75v-.008zm4.5 0h.008v.008h-.008v-.008zM3 12a9 9 0 1118 0 9 9 0 01-18 0z"
              />
            </svg>
            <h2 className="text-lg font-medium">{t("no_articles_title")}</h2>
            <p className="text-sm mt-1">{t("no_articles_subtitle")}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default JustIn;
