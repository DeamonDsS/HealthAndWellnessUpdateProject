import React, { useState, useEffect } from "react";
import { Headdashbord } from "../../components/pub/headdashbord";
import { GetCountArticleApprove, GetCountArticleResolve } from "../../services/articles";
import ArticleManage from "../../components/educate/admin/tabArticle/ArticleManage";
import ApporoveArticle from "../../components/educate/admin/tabArticle/ApporoveArticle";
import RestoreArticle from "../../components/educate/admin/tabArticle/RestoreArticle";
import ArticleReport from "../../components/educate/admin/tabArticle/ArticleReport";
import ResolveReportA from "../../components/educate/admin/tabArticle/ResolveReportA";
import { FaFileAlt, FaCheckCircle, FaUndo, FaFlag, FaTools, FaBook } from "react-icons/fa";
import { useTranslation } from "react-i18next";

const TABS = [
  { key: "A", labelKey: "tab_articles", icon: <FaFileAlt /> },
  { key: "B", labelKey: "tab_approve", icon: <FaCheckCircle /> },
  { key: "D", labelKey: "tab_reports", icon: <FaFlag /> },
  { key: "E", labelKey: "tab_manage_reports", icon: <FaTools /> },
  { key: "C", labelKey: "tab_restore", icon: <FaUndo /> },
];

const ArticleAdminPage: React.FC = () => {
  const { t } = useTranslation("article_admin");
  const [activeTab, setActiveTab] = useState<"A" | "B" | "C" | "D" | "E">(
    (localStorage.getItem("activeAdminArticleTab") as "A" | "B" | "C" | "D" | "E") || "A"
  );
  const [total, setTotal] = useState({ articleUnApprove: 0, articleUnResolve: 0 });


  useEffect(() => {
    localStorage.setItem("activeAdminArticleTab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [res1, res2] = await Promise.all([
          GetCountArticleApprove(),
          GetCountArticleResolve(),
        ]);
        setTotal({
          articleUnApprove: res1.data.count,
          articleUnResolve: res2.data.count,
        });
      } catch (error) {
        console.error(t("error_fetching_counts"), error);
      }
    };
    fetchCounts();
  }, [t]);

  const renderTab = () => {
    switch (activeTab) {
      case "A": return <ArticleManage />;
      case "B": return <ApporoveArticle />;
      case "C": return <RestoreArticle />;
      case "D": return <ArticleReport />;
      case "E": return <ResolveReportA />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-slate-50 to-slate-100 dark:bg-gray-900 dark:from-gray-900 dark:to-slate-800">
      <Headdashbord icon={<FaBook />} head={t("header_title")} des={t("header_description")} />
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex border-b border-slate-200 dark:border-gray-700 overflow-x-auto">
          {TABS.map(({ key, labelKey, icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as "A" | "B" | "C" | "D" | "E")}
              className={`relative flex items-center gap-2 px-6 py-4 font-semibold transition-colors whitespace-nowrap ${
                activeTab === key
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:text-blue-400 dark:border-blue-400 dark:bg-gray-700"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700"
              }`}
            >
              {icon}
              <span>{t(labelKey)}</span>
              {key === "B" && total.articleUnApprove > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                  {total.articleUnApprove > 99 ? "99+" : total.articleUnApprove}
                </span>
              )}
              {key === "E" && total.articleUnResolve > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                  {total.articleUnResolve > 99 ? "99+" : total.articleUnResolve}
                </span>
              )}
            </button>
          ))}
        </div>
        <div>{renderTab()}</div>
      </div>
    </div>
  );
};

export default ArticleAdminPage;