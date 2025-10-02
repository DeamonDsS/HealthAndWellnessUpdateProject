import { useState, useEffect } from "react";
import { RelationsArticle } from "../../services/articles";
import { ApiResArticle, ArticleData } from "../../interface/articles";
import { useParams } from "react-router-dom";
import ArticleCard from "./artileCard";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

const RigthSide = () => {
  const { t } = useTranslation("right_side"); // 2. Initialize t function
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 4,
    totalCount: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(false);
  const { id } = useParams<{ id: string }>(); // Specify type for useParams
  const safeId: string = id!;

  const fetchData = async (page: number) => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      page_size: pagination.pageSize.toString(),
    });
    try {
      const response = await RelationsArticle(safeId, params);
      const result: ApiResArticle = response.data; // No need to await response.data

      setArticles((prev) => [...prev, ...(result.data || [])]);
      setPagination((prev) => ({
        ...prev,
        page: page,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
    } catch (error) {
      console.error(t("fetch_error"), error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (safeId) {
      setArticles([]);
      fetchData(1);
    }
  }, [safeId]);

  const loadMore = () => {
    if (pagination.page < pagination.totalPages && !loading) { // Prevent multiple clicks while loading
      fetchData(pagination.page + 1);
    }
  };

  return (
    <div className="flex flex-col items-center h-auto">
      <div className="flex flex-col gap-4 p-4 sm:p-2 w-full max-w-3xl">
        {/* Header */}
        <div className="mb-4">
          <h4 className="text-xl sm:text-2xl font-bold text-gray-600 dark:text-white my-3 transition-colors">
            {t("related_articles")}
          </h4>
          <hr className="border-t border-gray-300 dark:border-gray-600 transition-colors" />
        </div>

        {/* Articles */}
        <div className="grid grid-cols-1 gap-4">
          {articles.map((item, idx) => (
            <ArticleCard key={idx} item={item} />
          ))}

          {/* Load More Button or Loading indicator */}
          <div className="flex justify-center">
            {loading ? (
              <button
                className="mt-6 px-4 py-2 bg-gray-400 text-white rounded cursor-not-allowed"
                disabled
              >
                {t("loading")}
              </button>
            ) : (
              pagination.page < pagination.totalPages && (
                <button
                  onClick={loadMore}
                  className="mt-6 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:opacity-50"
                  disabled={loading}
                >
                  {t("load_more")}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RigthSide;
