import { useEffect, useState } from "react";
import FavoriteArticles from "../../../components/educate/writer/fevoriteArticles";
import { MyFevArticles, unFavorited } from "../../../services/articles";
import Navbar from "../../../components/pub/navbar";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

interface myFavorite {
  article_id: number;
  title: string;
  cover_url: string;
  like_count: string;
  description: string;
  favorited_at?: string;
}

const FavoritePage = () => {
  const { t } = useTranslation("favorites_page"); // 2. Initialize t function
  const [favorites, setFavorites] = useState<myFavorite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const res = await MyFevArticles();
        setFavorites(res.data.favorites || []);
      } catch (error) {
        // 3. Use t function for error messages
        console.error(t("error_loading"), error);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [t]); // Add t to dependency array

  const handleRemove = async (id: number) => {
    try {
      const res = await unFavorited(id.toString());
      if (res.status === 200) {
        setFavorites((prev) => prev.filter((a) => a.article_id !== id));
      } else {
        // 3. Use t function for error messages
        console.warn(t("error_removing"), res.data);
      }
    } catch (error) {
      // 3. Use t function for error messages
      console.error(t("error_removing_generic"), error);
    }
  };

  return (
    <>
      <Navbar />
      <section className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 dark:border-gray-600 border-t-blue-600 dark:border-t-blue-400"></div>
            </div>
          ) : (
            <FavoriteArticles favorites={favorites} onRemove={handleRemove} />
          )}
        </div>
      </section>
    </>
  );
};

export default FavoritePage;
