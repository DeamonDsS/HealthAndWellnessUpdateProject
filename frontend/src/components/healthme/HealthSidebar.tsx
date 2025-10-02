import React, { useState } from "react";
import {
  CheckSquare,
  User,
  Activity,
  Book,
  ArrowLeft,
  Menu,
  X,
  HeartPulse,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useTheme } from "../../ThemeProvider";
import { useTranslation } from "react-i18next";

const HealthSidebar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";
  const { t } = useTranslation("health_sidebar");

  const navigationItems = [
    { to: "task&quest", label: t("task_quest"), icon: CheckSquare },
    { to: "quiz", label: t("quiz"), icon: Book },
    { to: "submission", label: t("submission"), icon: Activity },
    { to: "healthstats", label: t("health_data"), icon: User },
    { to: "/", label: t("return"), icon: ArrowLeft }, // outside /health
  ];

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={toggleMobileMenu}
        className={`lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg shadow-lg transition-colors duration-200
          ${
            isDarkMode
              ? "bg-gray-700 text-white hover:bg-gray-600"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }
        `}
      >
        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
          onClick={toggleMobileMenu}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed lg:relative inset-y-0 left-0 z-40
          w-64 shadow-lg lg:shadow-none
          transform transition-transform duration-300 ease-in-out
          ${
            isMobileMenuOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
          ${isDarkMode ? "bg-gray-800 text-white" : "bg-white text-gray-900"}
        `}
      >
        {/* Sidebar Header */}
        <div
          className={`flex items-center gap-3 p-6 border-b ${
            isDarkMode ? "border-gray-700" : "border-gray-200"
          }`}
        >
          <HeartPulse
            className={`h-8 w-8 ${
              isDarkMode ? "text-pink-400" : "text-pink-500"
            }`}
            strokeWidth={2.5}
          />
          <h1
            className={`text-xl font-bold ${
              isDarkMode ? "text-white" : "text-gray-800"
            }`}
          >
            Health Boost
          </h1>
        </div>

        {/* Navigation */}
        <nav className="p-4">
          <ul className="space-y-2">
            {navigationItems.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    `
                      w-full flex items-center px-4 py-3 rounded-lg text-left
                      transition-all duration-200 ease-in-out
                      ${
                        isActive
                          ? isDarkMode
                            ? "bg-blue-700 text-white border-r-4 border-blue-500"
                            : "bg-blue-50 text-blue-600 border-r-4 border-blue-600"
                          : isDarkMode
                          ? "text-gray-300 hover:bg-gray-700 hover:text-blue-400"
                          : "text-gray-700 hover:bg-gray-50 hover:text-blue-600"
                      }
                    `
                  }
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Icon
                    size={20}
                    className={`mr-3 transition-colors duration-200
                      ${isDarkMode ? "text-gray-300" : "text-gray-700"}
                    `}
                  />
                  <span className="font-medium">{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Sidebar Footer */}
        <div
          className={`absolute bottom-0 left-0 right-0 p-4 border-t ${
            isDarkMode ? "border-gray-700" : "border-gray-100"
          }`}
        >
          <div
            className={`text-xs text-center ${
              isDarkMode ? "text-gray-400" : "text-gray-500"
            }`}
          >
            v1.0.0
          </div>
        </div>
      </div>
    </>
  );
};

export default HealthSidebar;
