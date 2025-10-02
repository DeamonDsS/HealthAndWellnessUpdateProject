import { useState } from "react";
import { Bell, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  MarkAllAsRead,
  MarkAsRead,
  GetNotifications,
} from "../../services/notification";
import { useNotifications } from "../../NotificationProvider";
import { translateNotificationContent } from "../../hooks/notificationUtils";
import { formatDate2 } from "../educate/admin/base";

interface NotificationBellProps {
  color: string;
  mode?: "dropdown" | "link";
}

export default function NotificationBell({
  color,
  mode = "dropdown",
}: NotificationBellProps) {
  const { notifications, unreadCount, loading, setNotifications } =
    useNotifications();

  const { t } = useTranslation(["sys_noti"]);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  // 2. ลบ useEffect ที่เคยใช้ fetch และเชื่อมต่อ WebSocket ทิ้งทั้งหมด
  // เพราะ NotificationProvider จัดการให้แล้ว

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleMarkAllAsRead = async () => {
    if (loading || unreadCount === 0) return;

    try {
      await MarkAllAsRead();
      // หลังจากสำเร็จ, ดึงข้อมูลล่าสุดและอัปเดต State ส่วนกลางผ่าน Context
      const freshData = await GetNotifications();
      setNotifications(freshData);
    } catch (error) {
      console.error(t("notifications_bell:error_marking_all"), error);
    }
  };

  const handleMarkSingleAsRead = async (id: number) => {
    try {
      await MarkAsRead(id);
      // ดึงข้อมูลล่าสุดและอัปเดต State ส่วนกลาง
      const freshData = await GetNotifications();
      setNotifications(freshData);
    } catch (error) {
      console.error(t("notifications_bell:error_marking_single"), error);
    }
  };

  // ปุ่มไอคอนแจ้งเตือน (ใช้ unreadCount จาก Context)
  const renderBellButton = () => (
    <button
      onClick={
        mode === "dropdown" ? toggleDropdown : () => navigate("/notifications")
      }
      className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
      aria-label={t("notifications_bell:aria_label")}
    >
      <Bell className={`w-6 h-6 text-${color} dark:text-gray-200 p-1`} />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white dark:bg-red-600 text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );

  return (
    <div className="relative">
      {/* Custom CSS สำหรับการจัดรูปแบบ Scrollbar */}
      <style>{`
        .notification-scrollbar::-webkit-scrollbar { width: 8px; }
        .notification-scrollbar::-webkit-scrollbar-thumb { background-color: #d1d5db; border-radius: 10px; border: 2px solid #fff; }
        .notification-scrollbar::-webkit-scrollbar-track { background-color: transparent; }
        .dark .notification-scrollbar::-webkit-scrollbar-thumb { background-color: #4b5563; border: 2px solid #1f2937; }
      `}</style>

      {renderBellButton()}

      {mode === "dropdown" && isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 w-80 sm:w-96 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg rounded-lg z-50 max-h-96 flex flex-col overflow-hidden">
            {/* ส่วนหัว */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg">
                  {t("notifications_bell:title")}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleMarkAllAsRead}
                    disabled={loading || unreadCount === 0}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading
                      ? t("notifications_bell:marking_all_as_read")
                      : t("notifications_bell:mark_all_as_read")}
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                    aria-label={t("notifications_bell:aria_label_close")}
                  >
                    <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>
              </div>
            </div>

            {/* เนื้อหา (ใช้ notifications และ loading จาก Context) */}
            <div className="overflow-y-auto grow notification-scrollbar">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {t("notifications_bell:loading")}
                  </p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {t("notifications_bell:no_notifications")}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {notifications
                    .slice(0, 10) // แสดงแค่ 10 อันล่าสุดใน dropdown
                    .map((notification) => (
                      <li
                        key={notification.ID}
                        className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                          !notification.is_read
                            ? "bg-blue-50 dark:bg-blue-950 border-l-4 border-l-blue-500 dark:border-l-blue-400"
                            : ""
                        }`}
                      >
                        <a
                          rel="noopener noreferrer"
                          className="block p-4 cursor-pointer"
                          onClick={(e) => {
                            e.preventDefault(); // ป้องกันการ redirect ทันที
                            if (!notification.is_read) {
                              handleMarkSingleAsRead(notification.ID);
                            }
                            if (notification.link) {
                              window.location.href = notification.link;
                            }
                            setIsOpen(false); // ปิด dropdown เมื่อคลิก
                          }}
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1">
                              <p
                                className={`text-sm ${
                                  !notification.is_read
                                    ? "text-gray-900 dark:text-white font-medium"
                                    : "text-gray-600 dark:text-gray-300"
                                }`}
                              >
                                {translateNotificationContent(
                                  notification.content,
                                  t
                                )}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {formatDate2(notification.CreatedAt)}
                              </p>
                            </div>
                            {!notification.is_read && (
                              <div className="w-3 h-3 bg-blue-500 rounded-full flex-shrink-0 mt-1"></div>
                            )}
                          </div>
                        </a>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            {/* ส่วนท้าย */}
            {notifications.length > 0 && (
              <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
                <a
                  href="/notifications"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/notifications");
                    setIsOpen(false);
                  }}
                  className="block w-full text-center text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                >
                  {t("notifications_bell:view_all")}
                </a>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
