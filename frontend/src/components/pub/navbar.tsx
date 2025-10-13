// src/components/Navbar.tsx

import React, { useState, useRef, useEffect } from "react";
import { Menu, User, ChevronDown } from "lucide-react";
import * as jwtDecode from "jwt-decode";
import { useTranslation } from "react-i18next";

// Components
import Logo from "./Logo";
import UserMenu from "./UserMenu";
import MobileMenu from "./MobileMenu";
import NotificationBell from "./NotificationBell";

// Hooks
import { useTheme } from "../../ThemeProvider";
import { useRoleID, useUserID } from "./decodetoken";
import { useProfileUrl } from "./getProfile";
import { LanguageBT } from "./LanguageBT";
// Services
import { LogOutClsStatus } from "../../services/auth";
import { DarkModeBT } from "./headdashbord";

// Types
interface DecodedToken {
  user_id?: string;
  username?: string;
  email?: string;
  role_id?: string;
  accept_policy: boolean;
  exp: number;
  iss: string;
}

interface NavigationItem {
  href: string;
  label: string;
}

const isAuthenticated = (): boolean => {
  const token = localStorage.getItem("token");
  if (!token) return false;

  try {
    const decoded: DecodedToken = jwtDecode.jwtDecode(token);
    const now = Date.now() / 1000;
    return decoded.exp > now && decoded.accept_policy === true;
  } catch (error) {
    return false;
  }
};

const Navbar: React.FC = () => {
  // Local state for UI toggles
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [userMenuOpen, setUserMenuOpen] = useState<boolean>(false);
  const [exerciseDropdownOpen, setExerciseDropdownOpen] =
    useState<boolean>(false);

  // Refs for closing dropdowns on outside click
  const exerciseDropdownRef = useRef<HTMLDivElement>(null);
  const languageDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Authentication and User Info
  const isLoggedIn = isAuthenticated();
  const rawUserID = useUserID();
  // Safely parse the user ID to prevent NaN. Default to 0 if not available.
  const userId = rawUserID ? parseInt(rawUserID, 10) : 0;
  const rawRole = useRoleID();
  // Safely parse the role ID as well.
  const roleID = rawRole ? parseInt(rawRole, 10) : 0;
  const profileUrl = useProfileUrl();

  // Hooks for theme and translation
  const { theme } = useTheme();
  const { t } = useTranslation(["navbar", "health"]);

  // Logout handler
  const handleLogout = async (): Promise<void> => {
    try {
      // Ensure userId is valid before making the API call
      if (userId) {
        await LogOutClsStatus(userId, { is_online: false });
      }
      localStorage.removeItem("token");
      window.location.href = "/signin";
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Effect for handling clicks outside of dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (
        exerciseDropdownRef.current &&
        !exerciseDropdownRef.current.contains(event.target as Node)
      ) {
        setExerciseDropdownOpen(false);
      }
      if (
        languageDropdownRef.current &&
        !languageDropdownRef.current.contains(event.target as Node)
      )
        if (
          userMenuRef.current &&
          !userMenuRef.current.contains(event.target as Node)
        ) {
          setUserMenuOpen(false);
        }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Generate navigation items
  const navigationItems: NavigationItem[] = [
    { href: "/", label: t("navbar:home") },
    { href: "/articles", label: t("navbar:articles") },
    ...(roleID === 1 || roleID === 2
      ? [{ href: "/articles/write", label: t("navbar:write_article") }]
      : []),
  ];

  // Dynamically generate health dropdown items based on language
  const exerciseDropdownItems: NavigationItem[] = [
    { href: "/health", label: t("health:daily_quiz") },
    { href: "/waterintake-chart", label: t("health:water_tracker") },
    { href: "/exercise-tracker", label: t("health:exercise_tracker") },
    { href: "/leaderboardNew", label: t("health:leaderboard") },
  ];

  return (
    <>
      <nav className="bg-white/95 dark:bg-gray-900 backdrop-blur-lg border-b border-gray-200/50 dark:border-gray-700 shadow-sm sticky top-0 z-[9999] transition-colors duration-300">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Logo />

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-8">
              {navigationItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors duration-200 relative group"
                >
                  {item.label}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-emerald-500 group-hover:w-full transition-all duration-300"></span>
                </a>
              ))}

              {/* Health Dropdown - Conditionally rendered based on login status */}
              {isLoggedIn && (
                <div className="relative" ref={exerciseDropdownRef}>
                  <button
                    onClick={() => setExerciseDropdownOpen(!exerciseDropdownOpen)}
                    className="flex items-center space-x-1 text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors duration-200 relative group"
                  >
                    <span>{t("navbar:health")}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        exerciseDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-emerald-500 group-hover:w-full transition-all duration-300"></span>
                  </button>

                  {exerciseDropdownOpen && (
                    <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
                      {exerciseDropdownItems.map((item) => (
                        <a
                          key={item.href}
                          href={item.href}
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-150"
                          onClick={() => setExerciseDropdownOpen(false)}
                        >
                          {item.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Right Side */}
            <div className="hidden lg:flex items-center space-x-4">
              {/* Language Selector */}
              <LanguageBT />

              {/* Theme Toggle Button */}
              <DarkModeBT />

              <NotificationBell
                color={theme === "dark" ? "white" : "black"}
                mode="dropdown"
              />

              {!isLoggedIn ? (
                <div className="flex items-center space-x-3">
                  <a
                    href="/signin"
                    className="text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors duration-200"
                  >
                    {t("navbar:signin")}
                  </a>
                  <a
                    href="/signup"
                    className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white px-6 py-2 rounded-full font-medium hover:from-emerald-600 hover:to-blue-600 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    {t("navbar:signup")}
                  </a>
                </div>
              ) : (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center space-x-2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors duration-200 group"
                  >
                    {profileUrl && profileUrl.trim() !== "" ? (
                      <img
                        src={profileUrl}
                        alt="profile"
                        className="w-9 h-9 rounded-full border-2 border-emerald-200 object-cover group-hover:border-emerald-300 transition-colors duration-200"
                      />
                    ) : (
                      <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                        <User className="w-5 h-5 text-white" />
                      </div>
                    )}
                  </button>
                  <UserMenu
                    isOpen={userMenuOpen}
                    onClose={() => setUserMenuOpen(false)}
                    roleID={roleID}
                    profileUrl={profileUrl}
                    onLogout={handleLogout}
                  />
                </div>
              )}
            </div>

            {/* Mobile Menu Trigger */}
            <div className="lg:hidden flex items-center space-x-2">
              <NotificationBell
                color={theme === "dark" ? "white" : "black"}
                mode="link"
              />
              <button
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu className="h-6 w-6 text-gray-700 dark:text-gray-200" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Component */}
        <MobileMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          isLoggedIn={isLoggedIn}
          roleID={roleID}
          profileUrl={profileUrl}
          onLogout={handleLogout}
          navigationItems={navigationItems}
          exerciseDropdownItems={exerciseDropdownItems}
          t={t}
        />
      </nav>

      <div className=" inline sm:hidden fixed top-20 right-6 z-50 bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-full shadow hover:scale-105 transition">
        {/* <DarkModeBT /> */}
      </div>
    </>
  );
};

export default Navbar;
