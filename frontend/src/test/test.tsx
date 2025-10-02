import React, { useState } from "react";
import { Headdashbord } from "../components/pub/headdashbord";

import ArticleManage from "../components/educate/admin/tabArticle/ArticleManage";
import ApporoveArticle from "../components/educate/admin/tabArticle/ApporoveArticle";
import RestoreArticle from "../components/educate/admin/tabArticle/RestoreArticle";
import ArticleReport from "../components/educate/admin/tabArticle/ArticleReport";
import ResolveReportA from "../components/educate/admin/tabArticle/ResolveReportA";

import { FaFileAlt, FaCheckCircle, FaUndo, FaFlag, FaTools } from "react-icons/fa";

const tabs = [
  { key: "A", label: "บทความ", icon: <FaFileAlt />, des: "จัดการบทความทั้งหมดในระบบ" },
  { key: "B", label: "อนุมัติ", icon: <FaCheckCircle />, des: "ตรวจสอบและอนุมัติบทความใหม่" },
  { key: "C", label: "กู้คืน", icon: <FaUndo />, des: "กู้คืนบทความที่ถูกลบหรือซ่อน" },
  { key: "D", label: "รายงาน", icon: <FaFlag />, des: "ดูรายการบทความที่ถูกรายงาน" },
  { key: "E", label: "จัดการรายงาน", icon: <FaTools />, des: "จัดการและแก้ไขรายงานบทความ" },
];

const Test: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"A" | "B" | "C" | "D" | "E">("A");

  const renderTab = () => {
    switch (activeTab) {
      case "A":
        return <ArticleManage />;
      case "B":
        return <ApporoveArticle />;
      case "C":
        return <RestoreArticle />;
      case "D":
        return <ArticleReport />;
      case "E":
        return <ResolveReportA />;
      default:
        return null;
    }
  };

  const currentTab = tabs.find((tab) => tab.key === activeTab);

  return (
    <div className="space-y-6">
      {currentTab && (
        <Headdashbord icon={currentTab.icon} head={currentTab.label} des={currentTab.des} />
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as "A" | "B" | "C" | "D" | "E")}
            className={`px-4 py-2 rounded transition ${
              activeTab === key
                ? "bg-blue-600 text-white shadow"
                : "bg-gray-200 hover:bg-gray-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="p-4 border rounded bg-white shadow">{renderTab()}</div>
    </div>
  );
};

export default Test;