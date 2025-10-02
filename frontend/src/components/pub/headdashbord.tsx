import React, { useState } from "react";
import NotificationBell from "./NotificationBell";
import { useTheme } from "../../ThemeProvider"; // สมมติว่า path นี้ถูกต้อง
import { Moon, Sun, X, Settings2 } from "lucide-react"; // เพิ่ม Menu และ X
import { LanguageBT } from "./LanguageBT";

interface hdbinterface {
  icon: React.ReactNode;
  head: string;
  des: string;
}

export const Headdashbord: React.FC<hdbinterface> = ({ icon, head, des }) => {
  const { theme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    // เปลี่ยนเป็น relative เพื่อให้ dropdown อยู่ในขอบเขต
    <div className="relative mb-6 p-4 sm:p-6">
      <div className="flex justify-between items-center w-full">
        {/* Left Side: Icon, Title, Description */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex-shrink-0 w-12 h-12 text-white bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            {icon}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white">{head}</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">{des}</p>
          </div>
        </div>
        
        {/* Right Side: Action Buttons (Desktop) */}
        <div className="hidden lg:flex items-center space-x-4">
          <LanguageBT />
          <DarkModeBT />
          <NotificationBell color={theme === 'dark' ? 'white' : 'black'} />
        </div>

        {/* --- [ ใหม่ ] Mobile Menu Button --- */}
        <div className="lg:hidden">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Settings2 className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* --- [ ใหม่ ] Mobile Menu Dropdown --- */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full right-4 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50">
          <div className="p-2 space-y-1">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Language</span>
              <LanguageBT />
            </div>
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Theme</span>
              <DarkModeBT />
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button className="w-full flex items-center justify-between px-2 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md">
              <span>Notifications</span>
              <NotificationBell color={theme === 'dark' ? 'white' : 'black'} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// DarkModeBT Component (ไม่ต้องแก้ไข)
export const DarkModeBT: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
      title="Toggle Theme"
    >
      {theme === "dark" ? (
        <Sun className="w-5 h-5 text-yellow-400" />
      ) : (
        <Moon className="w-5 h-5 text-gray-700" />
      )}
    </button>
  );
};
