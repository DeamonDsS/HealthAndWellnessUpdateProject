import { SearchArticle } from "../../../services/articles";
import { ArticleData } from "../../../interface/articles";
import { useState, useEffect } from "react";
import { ApiResArticle } from "../../../interface/articles";
import ArticleCard from "../../../components/educate/artileCard";
import Pagination3 from "../../../components/pub/Pageination3";
import Navbar from "../../../components/pub/navbar";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

const AllArticles = () => {
  const { t } = useTranslation("all_articles"); // 2. Initialize t function
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 8,
    totalCount: 0,
    totalPages: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        status_id:"3",
        self_only: "false",
      });

      try {
        const response = await SearchArticle(params);
        const result: ApiResArticle = await response.data;
        setArticles(result.data || []);
        setPagination((prev) => ({
          ...prev,
          totalCount: result.total_count,
          totalPages: result.total_pages,
        }));
      } catch (error) {
        console.error("Failed to fetch articles:", error);
        setArticles([]); // Clear articles on error
      }
    };

    fetchData();
  }, [pagination.page, pagination.pageSize]);

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  return (
    <>
      <Navbar />
      <div className="flex flex-col items-center bg-gray-50 dark:bg-gray-900 min-h-screen py-8">
        <div className="w-full max-w-6xl px-4 md:px-8">
          {/* Header */}
          <div className="mb-6 text-center">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-600 dark:text-white my-3 transition-colors">
              {t("title")}
            </h1>
            <hr className="mt-2 border-gray-300 dark:border-gray-700" />
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {articles.slice(0, 8).map((item, idx) => (
              <ArticleCard key={idx} item={item} />
            ))}
          </div>
          
          {pagination.totalCount > 8 && (
            <div className="mt-8">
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
                  d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.773 4.773zM21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h2 className="text-lg font-medium mt-2">
                {t("no_articles_title")}
              </h2>
              <p className="text-sm mt-1">
                {t("no_articles_subtitle")}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default AllArticles;
