import React, { useState } from "react";
import { FileText, Tag as TagIcon, Menu, X, Book, LayoutGrid, ChartColumnStacked } from "lucide-react";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation hook

// Import Components
import { Headdashbord } from "../../components/pub/headdashbord"; 
import DocsManage from "../../components/chatbotdashboard/DocsAndKeywordManageForChatbot/DocsManage";
import KeywordManagement from "./../../components/chatbotdashboard/DocsAndKeywordManageForChatbot/ChatbotKeywordManagement";
import ChatbotCategoryManagement from "../../components/chatbotdashboard/DocsAndKeywordManageForChatbot/ChatbotCategoryManagement";

const KnowledgeBasePage: React.FC = () => {
  // 2. เรียกใช้ hook และระบุ namespace 'knowledgeBase'
  const { t } = useTranslation(["knowledgeBase"]); 
  const [activeTab, setActiveTab] = useState<"documents" | "keywords" | "categories">("documents");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // 3. เปลี่ยนข้อความ label ใน object `tabs` ให้ใช้ฟังก์ชัน t()
  const tabs = [
    { key: "documents", label: t('tabDocuments'), icon: FileText },
    { key: "keywords", label: t('tabKeywords'), icon: TagIcon },
    { key: "categories", label: t('tabCategories'), icon: ChartColumnStacked },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case "documents": return <DocsManage />;
      case "keywords": return <KeywordManagement />;
      case "categories": return <ChatbotCategoryManagement />;
      default: return null;
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-800 dark:text-gray-200 transition-colors duration-300">
      
      {/* 4. เปลี่ยน props ของ Headdashbord ให้ใช้ฟังก์ชัน t() */}
      <Headdashbord
        icon={<Book className="w-7 h-7 text-white" />}
        head={t('headerTitle')}
        des={t('headerDescription')}
      />

      <div className="px-3 sm:px-4 md:px-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            {/* Desktop Navigation */}
            <nav className="hidden sm:flex space-x-2 px-4 sm:px-6" aria-label="Tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? "border-blue-500 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <tab.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.label}</span>
                </button>
              ))}
            </nav>

            {/* Mobile Navigation */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  {(() => {
                    const currentTab = tabs.find(tab => tab.key === activeTab);
                    const IconComponent = currentTab?.icon;
                    return IconComponent ? <IconComponent className="w-5 h-5 text-blue-600 dark:text-blue-400" /> : null;
                  })()}
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {tabs.find(tab => tab.key === activeTab)?.label}
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  {isMobileMenuOpen ? <X className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                </button>
              </div>

              {isMobileMenuOpen && (
                <div className="bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveTab(tab.key as any);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        activeTab === tab.key
                          ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="p-0">{renderContent()}</div>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBasePage;
