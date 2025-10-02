import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../../../components/pub/navbar";
import JustIn from "../../../components/educate/justIn";
import { getCategoryById } from "../../../services/category";
import { Category } from "../../../interface/articles";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

const CategorySearch = () => {
  const { t } = useTranslation(["category_search", "db_content"]); 
  const [cataData, setCataData] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { id } = useParams();

  useEffect(() => {
    const fetchCategories = async () => {
      if (!id) return;

      try {
        const res = await getCategoryById(id);
        setCataData(res.data);
        setError(null);
      } catch (err) {
        console.error(t("error_loading_console"), err);
        setError(t("error_loading"));
      }
    };

    fetchCategories();
  }, [id, t]); 

  // Function to get translated category name
  const getTranslatedCategoryName = (category: Category | null) => {
    if (!category) return t("loading");
    return t(`db_content:${category.category_key}`, category.category_name);
  };

  return (
    <>
      <Navbar />
      <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <nav aria-label="Breadcrumb" className="mb-4 pt-10 px-4 sm:px-16 py-6">
          <ol className="flex flex-wrap items-center text-sm text-gray-600 dark:text-gray-300 gap-1">
            <li>
              <a href="/articles" className="hover:underline dark:text-blue-400">
                {t("breadcrumb_articles")}
              </a>
            </li>
            <li>/</li>
            <li>
              {cataData?.category_name ? (
                <a
                  href={`/articles/category/${cataData.ID}`}
                  className="hover:underline dark:text-blue-400"
                >
                  {getTranslatedCategoryName(cataData)}
                </a>
              ) : (
                <span className="text-gray-400 dark:text-gray-500 animate-pulse">
                  {t("loading")}
                </span>
              )}
            </li>
          </ol>
        </nav>

        <div>
          <div className="relative flex justify-center mt-4">
            {cataData ? (
              <div className="relative w-[90%] max-w-[1180px] h-[240px] mx-auto overflow-hidden rounded-2xl shadow-xl">
                <img
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  src={cataData.cover || "/default-cover.jpg"}
                  alt={getTranslatedCategoryName(cataData) || t("banner_alt_text")}
                />

                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent"></div>

                <div className="absolute inset-0 flex items-center justify-start pl-12">
                  <div className="text-white space-y-2">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                      {getTranslatedCategoryName(cataData)}
                    </h1>
                    <p className="text-lg md:text-xl text-gray-200 font-light max-w-md">
                      {t("banner_subtitle")}
                    </p>
                    <div className="w-16 h-1 bg-white rounded-full mt-4"></div>
                  </div>
                </div>

                <div className="absolute top-6 right-6 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                <div className="absolute bottom-6 right-12 w-12 h-12 bg-white/5 rounded-full blur-lg"></div>
              </div>
            ) : (
              <div className="w-full max-w-[1180px] h-[240px] mx-auto bg-gray-200 dark:bg-gray-700 animate-pulse rounded-2xl shadow-xl" />
            )}
          </div>

          {error && (
            <div className="text-center text-red-500 mt-6 text-sm">
              {error}
            </div>
          )}
        </div>

        {cataData && <JustIn />}
      </div>
    </>
  );
};

export default CategorySearch;
