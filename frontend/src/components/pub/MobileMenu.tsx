import React from "react";
import {
  X,
  User,
  Settings,
  Star,
  Shield,
  LogOut,
  Home,
  FileText,
  Edit3,
  Trophy,
  MessageSquare,
  GlassWater,
  Dumbbell,
  HeartHandshake,
} from "lucide-react";
import { useUserName } from "./decodetoken";
import { useTranslation } from "react-i18next";
import  { LanguageBTMB } from "./LanguageBT";
interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isLoggedIn: boolean;
  roleID: number;
  profileUrl?: string;
  onLogout: () => void;
}

const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  isLoggedIn,
  roleID,
  profileUrl,
  onLogout,
}) => {
  const { t } = useTranslation("user_menu");
  const username = useUserName();

  const navigationItems = [
    { href: "/", icon: Home, label: t("home") },
    { href: "/articles", icon: FileText, label: t("articles") },
    ...(roleID === 1 || roleID === 2
      ? [{ href: "/articles/write", icon: Edit3, label: t("write_article") }]
      : []),
    { href: "/health", icon: HeartHandshake, label: "การสร้างเสริมสุขภาพ" },
    { href: "/waterintake-chart", icon: GlassWater, label: "ติดตามการดื่มน้ำ" },
    { href: "/exercise-tracker", icon: Dumbbell, label: "ติดตามการออกกำลังกาย" },
    { href: "/leaderboardNew", icon: Trophy, label: "ตารางคะแนน" },
  ];

  const userItems = [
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

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black bg-opacity-60 z-0 transition-opacity duration-300 dark:bg-zinc-900/80"
        onClick={onClose}
        style={{ backdropFilter: "blur(2px)" }}
      />
      <div
        className={`fixed top-0 left-0 h-screen w-80 bg-white z-60 transform transition-transform duration-300 ease-out shadow-2xl dark:bg-zinc-950 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="bg-gradient-to-r from-emerald-500 to-blue-500 p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{t("menu_title")}</h2>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white hover:bg-opacity-20 transition-colors duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoggedIn && (
              <div className="flex items-center space-x-3">
                {profileUrl && profileUrl.trim() !== "" ? (
                  <img
                    src={profileUrl}
                    alt="profile"
                    className="w-12 h-12 rounded-full border-2 border-white border-opacity-30 object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 overflow-y-auto bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                )}
                <div>
                  <p className="font-medium">{t("greeting")}</p>
                  <p className="text-sm text-white text-opacity-80">
                    {t("user_prefix")} {username}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 p-4 bg-gradient-to-r from-white to-slate-50 dark:from-zinc-950 dark:to-zinc-900 overflow-y-auto">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2 dark:text-zinc-400">
                {t("main_menu_header")}
              </h3>
              {navigationItems.map((item, index) => (
                <a
                  key={index}
                  href={item.href}
                  className="flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition-all duration-200 group dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-emerald-400"
                  onClick={onClose}
                >
                  <div className="w-8 h-8 bg-gray-100 group-hover:bg-emerald-100 rounded-lg flex items-center justify-center transition-colors duration-200 dark:bg-zinc-800 dark:group-hover:bg-emerald-950">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <span className="font-medium">{item.label}</span>
                </a>
              ))}
            </div>
            <div className=" right-0 mt-4">
             
             <LanguageBTMB />
             </div>

            {isLoggedIn ? (
              <div className="mt-6 space-y-1">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2 dark:text-zinc-400">
                  {t("account_header")}
                </h3>
                {userItems.map((item, index) => (
                  <a
                    key={index}
                    href={item.href}
                    className="flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition-all duration-200 group dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-emerald-400"
                    onClick={onClose}
                  >
                    <div className="w-8 h-8 bg-gray-100 group-hover:bg-emerald-100 rounded-lg flex items-center justify-center transition-colors duration-200 dark:bg-zinc-800 dark:group-hover:bg-emerald-950">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </a>
                ))
                
                }
               

                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex items-center space-x-3 px-3 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 w-full text-left group dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <div className="w-8 h-8 bg-red-100 group-hover:bg-red-200 rounded-lg flex items-center justify-center transition-colors duration-200 dark:bg-red-900/20 dark:group-hover:bg-red-900/40">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <span className="font-medium">{t("logout")}</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-3 px-3">
                <a
                  href="/signin"
                  className="block w-full py-3 text-center border border-emerald-200 text-emerald-600 rounded-xl font-medium hover:bg-emerald-50 transition-colors duration-200 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950"
                  onClick={onClose}
                >
                  {t("signin")}
                </a>
                <a
                  href="/signup"
                  className="block w-full py-3 text-center bg-gradient-to-r from-emerald-500 to-blue-500 text-white rounded-xl font-medium hover:from-emerald-600 hover:to-blue-600 transition-all duration-200 shadow-lg"
                  onClick={onClose}
                >
                  {t("signup")}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default MobileMenu;
