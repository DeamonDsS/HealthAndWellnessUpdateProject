import { useState } from "react";
import { Bell, MoreVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GetNotifications, MarkAllAsRead, MarkAsRead } from "../../services/notification";
import { useNotifications } from "../../NotificationProvider";
import { translateNotificationContent } from "../../hooks/notificationUtils";
import Navbar from "../../components/pub/navbar";
import Pagination2 from "../../components/pub/Pagination2";
import { formatDate2 } from "../../components/educate/admin/base";
import { AppNotification } from "../../interface/notification";

export default function NotificationPage() {
  const { notifications, unreadCount, loading, setNotifications } = useNotifications();

  const { t } = useTranslation(["sys_noti"]);
  const [showActions, setShowActions] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(notifications.length / ITEMS_PER_PAGE);
  const paginatedNotifications = notifications.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleMarkAllAsRead = async () => {
    if (loading || unreadCount === 0) return;
    try {
      await MarkAllAsRead();
      const freshData = await GetNotifications();
      setNotifications(freshData);
    } catch (error) {
      console.error(t("notifications_page:error_marking_all"), error);
    }
  };

  const handleMarkSingleAsRead = async (id: number) => {
    try {
      await MarkAsRead(id);
      const freshData = await GetNotifications();
      setNotifications(freshData);
    } catch (error) {
      console.error(t("notifications_page:error_marking_single"), error);
    }
  };

  const handleNotificationClick = (notification: AppNotification) => {
    if (!notification.is_read) {
      handleMarkSingleAsRead(notification.ID);
    }
    if (notification.link) {
      window.location.href = notification.link;
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        {/* Mobile Header */}
        <div className="sm:hidden bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("notifications_page:title_mobile")}
              </h1>
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white dark:bg-red-600 dark:text-gray-100 text-xs px-2 py-1 rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                disabled={loading}
                className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {loading
                  ? t("notifications_page:marking_all_as_read")
                  : t("notifications_page:mark_all_as_read")}
              </button>
            )}
          </div>
        </div>

        {/* Desktop/Tablet Layout */}
        <div className="max-w-4xl mx-auto py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            {/* Desktop Header */}
            <div className="hidden sm:flex px-6 py-4 border-b border-gray-200 dark:border-gray-700 justify-between items-center">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {t("notifications_page:title_desktop")}
                </h2>
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white dark:bg-red-600 dark:text-gray-100 text-sm px-2 py-1 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading
                    ? t("notifications_page:marking_all_as_read")
                    : t("notifications_page:mark_all_as_read")}
                </button>
              )}
            </div>

            {/* Content */}
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading && notifications.length === 0 ? (
                <div className="p-8 sm:p-12 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 sm:h-10 sm:w-10 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
                  <p className="mt-4 text-sm sm:text-base text-gray-500 dark:text-gray-400">
                    {t("notifications_page:loading")}
                  </p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 sm:p-12 text-center">
                  <Bell className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    {t("notifications_page:no_notifications_title")}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {t("notifications_page:no_notifications_subtitle")}
                  </p>
                </div>
              ) : (
                paginatedNotifications.map((notification) => (
                  <div
                    key={notification.ID}
                    className={`relative transition-colors ${
                      !notification.is_read ? "bg-blue-50 dark:bg-blue-950" : ""
                    }`}
                  >
                    <div
                      className="p-4 sm:p-6 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p
                              className={`text-sm sm:text-base leading-5 ${
                                !notification.is_read
                                  ? "text-gray-900 dark:text-white font-medium"
                                  : "text-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {translateNotificationContent(notification.content, t)}
                            </p>
                            {!notification.is_read && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 sm:hidden"></div>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                            {formatDate2(notification.CreatedAt)}
                          </p>
                        </div>
                        <div className="flex items-center flex-shrink-0">
                          {!notification.is_read && (
                            <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 mr-4">
                              {t("notifications_page:new_badge")}
                            </span>
                          )}
                          <button
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowActions(showActions === notification.ID ? null : notification.ID);
                            }}
                          >
                            <MoreVertical className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {totalPages > 1 && (
            <Pagination2
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>

        {showActions !== null && (
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowActions(null)}
          />
        )}
      </div>
    </>
  );
}
