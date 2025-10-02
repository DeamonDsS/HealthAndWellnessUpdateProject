import React, { useState, useEffect } from "react";
import { Headdashbord } from "../../components/pub/headdashbord";
import { GetCountCommentResolve } from "../../services/articles";
import CommentManage from "../../components/educate/admin/tabComment/CommentManage";
import CommentReport from "../../components/educate/admin/tabComment/CommentReport";
import ResolveReportC from "../../components/educate/admin/tabComment/ResolveReportC";
import RestoreComment from "../../components/educate/admin/tabComment/RestoreComment";
import { FaCommentAlt, FaUndo, FaFlag, FaTools, FaComments } from "react-icons/fa";
import { useTranslation } from "react-i18next";

const CommentAdminPage: React.FC = () => {
  const { t } = useTranslation("comment_admin");
  const [activeTab, setActiveTab] = useState<"A" | "B" | "C" | "D">( (localStorage.getItem("activeAdminCommentTab") as "A" | "B" | "C" | "D" ) || "A");
  const [commentUnResolve, setCommentUnResolve] = useState(0);

  const tabs = [
    { key: "A", label: t("tab_comments"), icon: <FaCommentAlt /> },
    { key: "B", label: t("tab_reports"), icon: <FaFlag /> },
    { key: "C", label: t("tab_manage_reports"), icon: <FaTools /> },
    { key: "D", label: t("tab_restore"), icon: <FaUndo /> },
  ];
  
  useEffect(() => {
    localStorage.setItem("activeAdminCommentTab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await GetCountCommentResolve();
        setCommentUnResolve(res.data.count);
      } catch (error) {
        console.error(t("error_fetching_counts"), error);
      }
    };
    fetchCounts();
  }, [t]);

  const renderTab = () => {
    switch (activeTab) {
      case "A": return <CommentManage />;
      case "B": return <CommentReport />;
      case "C": return <ResolveReportC />;
      case "D": return <RestoreComment />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-slate-50 to-slate-100 dark:bg-gray-900 dark:from-gray-900 dark:to-slate-800">
      <Headdashbord icon={<FaComments />} head={t("header_title")} des={t("header_description")} />
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex border-b border-slate-200 dark:border-gray-700 overflow-x-auto">
          {tabs.map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as "A" | "B" | "C" | "D")}
              className={`relative flex items-center gap-2 px-6 py-4 font-semibold transition-colors whitespace-nowrap ${
                activeTab === key
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:text-blue-400 dark:border-blue-400 dark:bg-gray-700"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700"
              }`}
            >
              {icon}
              <span>{label}</span>
              {key === "C" && commentUnResolve > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                  {commentUnResolve > 99 ? "99+" : commentUnResolve}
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

export default CommentAdminPage;
