import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GetCategories } from "../../services/category";
import { Category } from "../../interface/articles";
import { useTranslation } from "react-i18next";

const CategoryArtic = () => {
  const { t } = useTranslation("category_artic");
  const [cataData, setCataData] = useState<Category[]>([]);
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const visibleItems = showAll ? cataData : cataData.slice(0, 6);

  const toggleShow = () => setShowAll((prev) => !prev);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await GetCategories();
        setCataData(res.data);
      } catch (err) {
        console.error(t("fetch_error"), err);
      }
    };
    fetchCategories();
  }, [t]);

  return (
    <div className="bg-white/10 dark:bg-white/5 backdrop-blur-md rounded-xl p-10 mx-4 shadow-lg border border-white/20 dark:border-white/10 transition-all duration-300">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {visibleItems.map((item) => (
          <div
            key={item.ID}
            className="flex flex-col items-center p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition text-center cursor-pointer"
            onClick={() => navigate(`/articles/category/${item.ID}`)}
          >
            <img
              src={item.icon_path}
              alt={item.category_name}
              draggable={false}
              className="w-10 h-10 mb-1"
            />
            <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
              {item.category_name}
            </p>
          </div>
        ))}
      </div>
      {cataData.length > 6 && (
        <div className="flex justify-end mt-6">
          <button
            onClick={toggleShow}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors duration-200"
          >
            {showAll ? t("show_less") : t("show_more")}
          </button>
        </div>
      )}
    </div>
  );
};

export default CategoryArtic;
