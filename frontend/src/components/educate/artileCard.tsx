import { AiOutlineHeart, AiOutlineEye,AiOutlineShareAlt } from "react-icons/ai";
import { formatNumber } from "./admin/base";
import { useNavigate } from "react-router-dom";
import { ArticleData } from "../../interface/articles";
import { useTranslation } from "react-i18next";

const ArticleCard = ({ item }: { item: ArticleData }) => {
  const { t } = useTranslation("article_card");
  const navigate = useNavigate();

  return (
    <div
      className="flex bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-lg shadow hover:shadow-md transition duration-300 overflow-hidden cursor-pointer h-auto min-h-[150px] border-white/50 dark:border-gray-700"
      onClick={() =>
        navigate(`/articles/category/${item.category_id}/article/${item.ID}`)
      }
    >
      <div className="w-1/3 aspect-video overflow-hidden">
        <img
          src={item.cover_url}
          alt={item.title}
          draggable={false}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </div>
      <div className="w-2/3 p-4 pt-6 flex flex-col justify-between relative dark:text-pink-400">
        <div className="absolute top-1 right-2 md:top-2 flex items-center gap-3 text-gray-600 dark:text-gray-300 text-xs z-10">
          <div className="flex items-center gap-1">
            <AiOutlineHeart className="text-pink-500" />
            <span>{formatNumber(Number(item.like_count))}</span>
          </div>
          <div className="flex items-center gap-1">
            <AiOutlineEye className="text-blue-500" />
            <span>{formatNumber(Number(item.views_count))}</span>
          </div>
          <div className="flex items-center gap-1">
            <AiOutlineShareAlt className="text-green-500" />
            <span>{formatNumber(Number(item.share_count))}</span>
          </div>
        </div>
        <div>
          <h4 className="font-semibold text-base text-gray-800 dark:text-white mb-1">
            {item.title}
          </h4>
          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3">
            {item.description}
          </p>
        </div>
        {item.Tags && item.Tags.length > 0 ? (
          <div className="flex flex-wrap gap-1 mt-2">
            {item.Tags.slice(0, 3).map((tag) => (
              <span
                key={tag.ID}
                className="inline-flex items-center px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium"
              >
                {tag.name}
              </span>
            ))}
            {item.Tags.length > 3 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full text-xs">
                {t("more_tags", { count: item.Tags.length - 3 })}
              </span>
            )}
          </div>
        ) : (
          <div className="h-6 mt-2" />
        )}
      </div>
    </div>
  );
};

export default ArticleCard;
