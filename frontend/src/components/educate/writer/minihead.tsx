import { ChevronDown, Search, Pen } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
interface MiniheaderProps {
  searchText: string;
  setSearchText: (text: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
}

const Minieader = ({
  searchText,
  setSearchText,
  statusFilter,
  setStatusFilter,
}: MiniheaderProps) => {
  const { t } = useTranslation("mini_header"); 
  const navigator = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 3. Define status options using t function
  const statusOptions = [
    { value: "", label: t("status_all") },
    { value: "1", label: t("status_draft") },
    { value: "2", label: t("status_pending") },
    { value: "3", label: t("status_published") },
    { value: "4", label: t("status_rejected") },
    { value: "7", label: t("status_revision") },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchText(e.target.value);
  };

  const handleStatusSelect = (status: string) => {
    setStatusFilter(status);
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const getCurrentStatusLabel = () => {
    const current = statusOptions.find(
      (option) => option.value === statusFilter
    );
    return current ? current.label : t("status_all");
  };

  return (
    <div className="flex flex-col gap-2 p-2 mx-4 md:flex-row md:items-center md:justify-between md:mx-14">
      <button
        onClick={() => navigator("/articles/write")}
        className="flex items-center justify-center bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 text-sm py-2 rounded-lg w-full sm:w-40 hover:bg-gray-700 dark:hover:bg-gray-300 transition-colors"
      >
        <Pen className="w-4 h-4 mr-1" /> {t("write_article_button")}
      </button>

      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:flex-row">
        <div className="flex gap-2 w-full md:w-auto">
          <div className="flex items-center bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg px-2 shadow-sm flex-1">
            <Search className="w-4 h-4 text-gray-500 dark:text-gray-400 mr-1" />
            <input
              type="text"
              placeholder={t("search_placeholder")}
              value={searchText}
              onChange={handleInputChange}
              className="outline-none text-sm py-1 w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
            />
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm px-3 py-1 border dark:border-gray-700 rounded-lg flex items-center shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-32 justify-between"
            >
              {getCurrentStatusLabel()}
              <ChevronDown
                className={`w-4 h-4 ml-1 text-gray-500 dark:text-gray-400 transition-transform ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute top-full left-0 mt-1 w-32 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg z-50">
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleStatusSelect(option.value)}
                    className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                      statusFilter === option.value
                        ? "bg-gray-100 dark:bg-gray-700 font-medium text-gray-900 dark:text-white"
                        : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Minieader;
