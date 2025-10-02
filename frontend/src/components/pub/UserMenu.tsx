import React, { useState } from 'react';
import { User, Settings , Shield, LogOut, Star, MessageSquare } from 'lucide-react';
import { LogOutClsStatus } from '../../services/auth';
import { useUserName, useUserID } from "./decodetoken";
import { useTranslation } from 'react-i18next';

interface UserMenuProps {
  isOpen: boolean;
  onClose: () => void;
  roleID: number;
  profileUrl?: string;
}

const UserMenu: React.FC<UserMenuProps> = ({ 
  isOpen, 
  onClose, 
  roleID, 
  profileUrl, 
}) => {
  // 1. Call all hooks at the top level
  const { t } = useTranslation("user_menu");
  const username = useUserName();
  // const menuItems = [
  //   { href: "/setting-page", icon: Settings, label: "จัดการบัญชี" },
  //   ...(roleID === 1 || roleID === 2
  //     ? [{ href: "/myarticles", icon: User, label: "บทความของฉัน" }]
  //     : []),
  //   { href: "/favorites", icon: Star, label: "รายการโปรด" },
  //   ...(roleID === 1
  //     ? [{ href: "/admin/dashboard", icon: Shield, label: "แดชบอร์ดแอดมิน" }]
  //     : []),
  // ];
  const [isLoggingOut, setIsLoggingOut] = useState(false); 
  const rawuserID = useUserID();
  const userId = Number(rawuserID);

  // 2. Conditional return comes AFTER all hooks have been called
  if (!isOpen) {
    return null;
  }

  const menuItems = [
    { href: "/setting-page", icon: Settings, label: t("manage_account") },
    ...(roleID === 1 || roleID === 2
      ? [{ href: "/myarticles", icon: User, label: t("my_articles") }]
      : []),
    { href: "/favorites", icon: Star, label: t("favorites") },
    { href: "/chathistory", icon: MessageSquare, label: "ประวัติการสนทนา" },
    ...(roleID === 1
      ? [{ href: "/admin/dashboard", icon: Shield, label: t("admin_dashboard") }]
      : []),
  ];
  
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await LogOutClsStatus(userId, { is_online: false });
      localStorage.removeItem("token");
      localStorage.removeItem("chatSessionId");
      window.location.href = "/signin";
    } catch (error) {
      console.error(t("logout_error"), error);
      setIsLoggingOut(false); // Reset state on error
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 top-full mt-2 w-56 bg-white/95 backdrop-blur-lg border border-gray-200/50 rounded-2xl shadow-xl z-50 overflow-hidden dark:bg-zinc-900/95 dark:border-zinc-700/50">
        <div className="p-4 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center space-x-3">
            {profileUrl && profileUrl.trim() !== "" ? (
              <img
                src={profileUrl}
                alt="profile"
                className="w-12 h-12 rounded-full border-2 border-emerald-200 object-cover"
              />
            ) : (
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-zinc-100">
                {t("greeting")}
              </p>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                {t("user_prefix")} {username}
              </p>
            </div>
          </div>
        </div>
        <div className="py-2">
          {menuItems.map((item, index) => (
            <a
              key={index}
              href={item.href}
              className="flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors duration-200 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-emerald-400"
            >
              <item.icon className="w-4 h-4" /> <span>{item.label}</span>
            </a>
          ))}
          <div className="border-t border-gray-100 mt-2 pt-2 dark:border-zinc-800">
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`flex items-center space-x-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors duration-200 w-full text-left dark:hover:bg-red-900/20 dark:text-red-400 ${
                isLoggingOut ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <LogOut className="w-4 h-4" />
              <span>{isLoggingOut ? t("logging_out") : t("logout")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default UserMenu;
