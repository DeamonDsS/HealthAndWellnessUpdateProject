import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { GetHasUserFavorited, Favorited, unFavorited } from '../../../services/articles';
import { useTranslation } from 'react-i18next'; // 1. Import useTranslation
import { toast } from 'sonner';

interface FavProps {
    articleId?: string;
}

const FavoriteButton = ({ articleId }: FavProps) => {
  const { t } = useTranslation("favorite_button"); // 2. Initialize t function
  const [favorited, setFavorited] = useState(false);

  useEffect(() => {
    const fetchFavoriteStatus = async () => {
      try {
        const res = await GetHasUserFavorited(articleId);
        setFavorited(res.data.favorited === true);
      } catch (error) {
        console.error("Failed to fetch favorited status:", error);
      }
    };

    if (articleId) {
      fetchFavoriteStatus();
    }
  }, [articleId, t]);

  const handleFavoriteToggle = async () => {
    try {
      if (favorited) {
        await unFavorited(articleId);
      } else {
        await Favorited(articleId);
      }
      setFavorited(!favorited);
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
      toast.error(t("toggle_error"));
    }
  };

  return (
 
        <button
      onClick={handleFavoriteToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 ${
        favorited
          ? "bg-yellow-100 text-yellow-600 shadow-md"
          : "bg-slate-100 text-slate-600 hover:bg-yellow-50 hover:text-yellow-500"
      }`}
    >
      <Star className={`w-5 h-5 ${favorited ? "fill-current" : ""}`} />
      <span className="hidden sm:inline"> {t('favorited') }</span>
    </button>
  );
};

export default FavoriteButton;
