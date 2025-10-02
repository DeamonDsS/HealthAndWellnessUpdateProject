import { Trash2, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Pagination2 from "../../pub/Pagination2";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation
import DeletePopUp from "../../pub/deletePopUP";

interface myFavorite {
  article_id: number;
  title: string;
  cover_url: string;
  like_count: string;
  description: string;
  favorited_at?: string;
}

type Props = {
  favorites: myFavorite[];
  onRemove: (id: number) => void;
};

const ITEMS_PER_PAGE = 6;

export default function FavoriteArticles({ favorites, onRemove }: Props) {
  const { t } = useTranslation("favorite_articles"); 
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  useEffect(() => {
    setPage(1);
  }, [favorites]);

  const totalPages = Math.ceil(favorites.length / ITEMS_PER_PAGE);
  const paginated = favorites.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleConfirmRemove = () => {
    if (confirmId !== null) {
      onRemove(confirmId);
      setConfirmId(null);
    }
  };

  const handleCancel = () => setConfirmId(null);

  if (favorites.length === 0) {
    return (
      <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
          <Star className="w-10 h-10 text-gray-400 dark:text-gray-500" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
          {t("no_favorites_title")}
        </h3>
        <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
          {t("no_favorites_subtitle")}
        </p>
        <button
          onClick={() => navigate("/articles")}
          className="inline-flex items-center px-6 py-3 bg-blue-900 dark:bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors shadow-sm"
        >
          {t("explore_button")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
              <Star
                className="w-5 h-5 text-blue-600 dark:text-yellow-400"
                fill="currentColor"
              />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("article_count", { count: favorites.length })}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("in_your_collection")}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t("page_info", { page, totalPages })}
            </p>
          </div>
        </div>
      </div>

      {/* Articles */}
      <div className="space-y-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:space-y-0">
        {paginated.map((article) => (
          <div
            key={article.article_id}
            className="flex sm:block bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer border border-gray-200 dark:border-gray-700"
            onClick={() => navigate(`/favorites/${article.article_id}`)}
          >
            <img
              src={article.cover_url}
              alt={article.title}
              className="w-32 h-40 sm:w-full sm:h-48 object-cover flex-shrink-0"
            />
            <div className="p-4 flex flex-col justify-between w-full">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white line-clamp-2 sm:mb-2">
                  {article.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                  {article.description}
                </p>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmId(article.article_id);
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-500 transition-colors"
                  title={t("remove_tooltip")}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination2
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Confirm Modal */}
      {confirmId !== null && (
        <DeletePopUp
          message={t("message")}
          onConfirm={handleConfirmRemove}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
