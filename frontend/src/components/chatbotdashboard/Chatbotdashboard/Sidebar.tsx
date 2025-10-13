import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  GetCountArticleApprove,
  GetCountArticleResolve,
  GetCountCommentResolve,
} from "../../../services/articles";
import {
  LayoutDashboard, MessageSquare, FileText, Users, BarChart3, Brain,
  ChevronLeft, ChevronRight, BookA, Home, MessageSquareText, NotebookPen,
  FolderOpen, TableOfContents, FolderKanban, Activity, GlassWater,
  SquareActivityIcon, ChartNoAxesColumnDecreasing,
} from "lucide-react";
import { useUserName } from "../../pub/decodetoken";
import { useProfileUrl } from "../../pub/getProfile";

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isCollapsed, setIsCollapsed }) => {
  const { t } = useTranslation("admin_sidebar");
  const username = useUserName();
  const url = useProfileUrl();
  const [total, setTotal] = useState({
    articleUnApprove: 0,
    articleUnResolve: 0,
    commentUnResolve: 0,
  });

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [res1, res2, res3] = await Promise.all([
          GetCountArticleApprove(),
          GetCountArticleResolve(),
          GetCountCommentResolve(),
        ]);

        setTotal({
          articleUnApprove: res1.data.count,
          articleUnResolve: res2.data.count,
          commentUnResolve: res3.data.count,
        });
      } catch (error) {
        console.error(t("error_fetching_counts"), error);
      }
    };

    fetchCounts();
  }, [t]);

  // --- จัดกลุ่มเมนูตามหมวดหมู่พร้อมหัวข้อ ---
  const menuCategories = [
    {
      title: "ทั่วไป",
      titleKey: "general",
      items: [
        { id: "dashboard", label: t("dashboard"), icon: LayoutDashboard, path: "/admin/dashboard" },
        { id: "user-manage", label: t("user_manage"), icon: Users, path: "/admin/dashboard/users" },
      ]
    },
    {
      title: "บทความ",
      titleKey: "articles",
      items: [
        { id: "article-manage", label: t("article_manage"), icon: BookA, path: "/admin/dashboard/articles" },
        { id: "comment-manage", label: t("comment_manage"), icon: MessageSquareText, path: "/admin/dashboard/comments" },
        { id: "category-tag", label: t("category_tag_manage"), icon: FolderOpen, path: "/admin/dashboard/category&tag" },
      ]
    },
    {
      title: "ส่งเสริมสุขภาพ",
      titleKey: "health",
      items: [
        { id: "quiz-manage", label: t("quiz_manage"), icon: TableOfContents, path: "/admin/dashboard/quiz" },
        { id: "quest-manage", label: t("quest_manage"), icon: NotebookPen, path: "/admin/dashboard/quest" },
        { id: "submission-manage", label: t("submission_manage"), icon: Activity, path: "/admin/dashboard/submission" },
        { id: "water-manage", label: t("water_manage"), icon: GlassWater, path: "/admin/dashboard/water-dashboard" },
        { id: "request-manage", label: t("request_manage"), icon: FolderKanban, path: "/admin/dashboard/request" },
        { id: "point-manage", label: t("point_manage"), icon:  ChartNoAxesColumnDecreasing,path: "/admin/dashboard/point" },
      ]
    },
    {
      title: "แชทบอท",
      titleKey: "chatbot",
      items: [
        { id: "chat-history", label: t("chat_history"), icon: MessageSquare, path: "/admin/dashboard/history" },
        { id: "docs-manage", label: t("docs_manage"), icon: FileText, path: "/admin/dashboard/docs" },
        { id: "keyword-analytics", label: t("keyword_analytics"), icon: BarChart3, path: "/admin/dashboard/keywords" },
        { id: "model-evaluation", label: t("model_evaluation"), icon: Brain, path: "/admin/dashboard/models" },
      ]
    },
  ];

  return (
    <div
      className={`bg-white dark:bg-gray-900 shadow-lg border-r border-gray-200 dark:border-gray-800 transition-all duration-300 flex flex-col ${
        isCollapsed ? "w-20" : "w-64"
      } min-h-screen`}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
        {!isCollapsed && (
          <h1 className="text-lg font-bold text-gray-800 dark:text-white tracking-wide">
            {t("dashboard_title")}
          </h1>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {/* Home Link */}
        <NavLink
          to="/"
          className={({ isActive }) =>
            `flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 group ${
              isActive
                ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 border-l-4 border-green-500 dark:border-green-600 shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-white"
            }`
          }
        >
          <Home size={20} className={`flex-shrink-0 ${isCollapsed ? "mx-auto" : ""}`} />
          {!isCollapsed && <span className="text-sm font-medium">{t("home")}</span>}
        </NavLink>
        
        {/* แสดงผลเมนูแบบแยกหมวดหมู่ */}
        {menuCategories.map((category, categoryIndex) => (
          <div key={category.titleKey} className={categoryIndex > 0 ? "pt-4" : "pt-2"}>
            {/* หัวข้อหมวดหมู่ */}
            {!isCollapsed && (
              <div className="px-3 mb-2">
                <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  {category.title}
                </h3>
              </div>
            )}
            
            {/* Divider เมื่อ collapsed */}
            {isCollapsed && categoryIndex > 0 && (
              <div className="my-2 border-t border-gray-200 dark:border-gray-700"></div>
            )}

            {/* รายการเมนูในหมวดหมู่ */}
            <div className="space-y-1">
              {category.items.map((item) => {
                const IconComponent = item.icon;
                const showArticleBadge =
                  item.id === "article-manage" &&
                  total.articleUnApprove + total.articleUnResolve > 0;
                const showCommentBadge =
                  item.id === "comment-manage" && total.commentUnResolve > 0;

                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === "/admin/dashboard"}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 group ${
                        isActive
                          ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-l-4 border-blue-500 dark:border-blue-600 shadow-sm"
                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-white"
                      }`
                    }
                  >
                    <IconComponent
                      size={20}
                      className={`flex-shrink-0 ${isCollapsed ? "mx-auto" : ""}`}
                    />
                    {!isCollapsed && (
                      <span className="font-medium text-sm flex-1">{item.label}</span>
                    )}

                    {showArticleBadge && !isCollapsed && (
                      <span className="bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        {total.articleUnApprove + total.articleUnResolve > 99
                          ? "99+"
                          : total.articleUnApprove + total.articleUnResolve}
                      </span>
                    )}

                    {showCommentBadge && !isCollapsed && (
                      <span className="bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        {total.commentUnResolve > 99 ? "99+" : total.commentUnResolve}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {/* Activity Logs - แยกไว้ต่างหาก */}
        <div className="pt-4">
          {!isCollapsed && (
            <div className="px-3 mb-2">
              <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                ระบบ
              </h3>
            </div>
          )}
          {isCollapsed && (
            <div className="my-2 border-t border-gray-200 dark:border-gray-700"></div>
          )}
          <NavLink
            to="/admin/dashboard/audit-log"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 group ${
                isActive
                  ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-l-4 border-blue-500 dark:border-blue-600 shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-white"
              }`
            }
          >
            <SquareActivityIcon size={20} className={`flex-shrink-0 ${isCollapsed ? "mx-auto" : ""}`} />
            {!isCollapsed && (
              <span className="text-sm font-medium">{t("activity_logs")}</span>
            )}
          </NavLink>
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center space-x-3">
          {url && url.trim() !== "" ? (
            <img
              src={url}
              alt="Admin Profile"
              className="w-8 h-8 rounded-full transition-transform hover:scale-105"
            />
          ) : (
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-semibold">
                {username?.charAt(0).toUpperCase() || "?"}
              </span>
            </div>
          )}

          {!isCollapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium text-gray-800 dark:text-white truncate">
                {username}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {t("administrator")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;