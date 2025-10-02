import { t } from "i18next";
import { Globe, ChevronDown } from "lucide-react";
import React, { useRef, useState } from "react";
import i18n from "../../i18n";
interface LanguageOption {
  code: string;
  name: string;
  flag: string;
}

export const LanguageBTMB = () => {
  const [languageDropdownOpen, setLanguageDropdownOpen] =
    useState<boolean>(false);
  const languageOptions: LanguageOption[] = [
    { code: "th", name: "ไทย", flag: "🇹🇭" },
    { code: "en", name: "English", flag: "🇺🇸" },
  ];

  // Read current language from i18n instance
  const currentLanguage: LanguageOption =
    languageOptions.find((lang) => lang.code === i18n.language) ||
    languageOptions[0];

  const languageDropdownRef = useRef<HTMLDivElement>(null);
  return (
    <div className="relative" ref={languageDropdownRef}>
      <button
        onClick={() => setLanguageDropdownOpen(!languageDropdownOpen)}
        className="flex items-center space-x-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200 group"
        title={t("navbar:language_selector")}
      >
     
        <Globe className="ml-3 w-4 h-4 text-gray-700 dark:text-gray-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
           <span className="text-lg dark:text-gray-200">
          {currentLanguage.flag}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${
            languageDropdownOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {languageDropdownOpen && (
        <div className="absolute top-0 ml-24 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
          {languageOptions.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                i18n.changeLanguage(lang.code);
                setLanguageDropdownOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-2 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors duration-150 ${
                i18n.language === lang.code
                  ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"
                  : "text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400"
              }`}
            >
              <span className="text-lg dark:text-white">{lang.flag}</span>
              <span className="font-medium dark:text-white">{lang.name}</span>
              {i18n.language === lang.code && (
                <div className="ml-auto w-2 h-2 bg-emerald-500 rounded-full"></div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const LanguageBT = () => {
  const [languageDropdownOpen, setLanguageDropdownOpen] =
    useState<boolean>(false);
  const languageOptions: LanguageOption[] = [
    { code: "th", name: "ไทย", flag: "🇹🇭" },
    { code: "en", name: "English", flag: "🇺🇸" },
  ];

  // Read current language from i18n instance
  const currentLanguage: LanguageOption =
    languageOptions.find((lang) => lang.code === i18n.language) ||
    languageOptions[0];

  const languageDropdownRef = useRef<HTMLDivElement>(null);
  return (
    <div className="relative" ref={languageDropdownRef}>
      <button
        onClick={() => setLanguageDropdownOpen(!languageDropdownOpen)}
        className="flex items-center space-x-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200 group"
        title={t("navbar:language_selector")}
      >
        <span className="text-lg dark:text-gray-200">
          {currentLanguage.flag}
        </span>
        <Globe className="w-4 h-4 text-gray-700 dark:text-gray-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
        <ChevronDown
          className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${
            languageDropdownOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {languageDropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
          {languageOptions.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                i18n.changeLanguage(lang.code);
                setLanguageDropdownOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-2 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors duration-150 ${
                i18n.language === lang.code
                  ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"
                  : "text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400"
              }`}
            >
              <span className="text-lg dark:text-white">{lang.flag}</span>
              <span className="font-medium dark:text-white">{lang.name}</span>
              {i18n.language === lang.code && (
                <div className="ml-auto w-2 h-2 bg-emerald-500 rounded-full"></div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};


