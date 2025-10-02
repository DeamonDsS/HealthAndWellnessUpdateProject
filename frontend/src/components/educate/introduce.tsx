import { GetTopViewArticles } from "../../services/articles";
import { ArticleData } from "../../interface/articles";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ArticleCard from "./artileCard";
import { useTranslation } from "react-i18next";

const Introduce = () => {
  const { t } = useTranslation("introduce");
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const params = new URLSearchParams({
        page: "1",
        page_size: "8",
        self_only: "false",
      });
      try {
        const res = await GetTopViewArticles(params);
        if (res?.data?.data) {
          setArticles(res.data.data);
        }
      } catch (error) {
        console.error("Error fetching top articles:", error);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="flex flex-col items-center min-h-screen py-8">
      <div className="w-full max-w-6xl px-4 md:px-8">
        <div className="mb-6 text-center">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-600 dark:text-white my-3 transition-colors">
            {t("title")}
          </h1>
          <hr className="mt-2 border-gray-300" />
        </div>
        <div className="flex flex-col items-center">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {articles.map((item, idx) => (
              <ArticleCard key={idx} item={item} />
            ))}
          </div>
          <button
            onClick={() => navigate(`/articles/all`)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors duration-200 m-4"
          >
            {t("view_all")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Introduce;
