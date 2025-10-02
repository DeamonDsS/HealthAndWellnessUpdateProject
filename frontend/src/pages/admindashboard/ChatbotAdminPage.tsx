import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Headdashbord } from "../../components/pub/headdashbord";
import {
  // GetCountDocsPending,
  // GetCountKeywordsPending,
  // GetCountModelsPending,
} from "../../services/chatbot";

// Import icons from react-icons
import {
  FaRobot,
  FaFile,
  FaKey,
  FaCog,
  FaChartBar,
  FaHistory,
} from "react-icons/fa";

// Define tab configuration
const tabs = [
  {
    key: "docs",
    label: "เอกสาร",
    icon: <FaFile />,
    des: "จัดการเอกสารและฐานความรู้ของ Chatbot",
    route: "/admin/dashboard/docs",
  },
  {
    key: "keywords",
    label: "คำสำคัญ",
    icon: <FaKey />,
    des: "จัดการคำสำคัญและการตอบกลับอัตโนมัติ",
    route: "/admin/dashboard/keywords",
  },
  {
    key: "models",
    label: "โมเดล",
    icon: <FaCog />,
    des: "จัดการการตั้งค่าและโมเดล AI",
    route: "/admin/dashboard/models",
  },
  {
    key: "analytics",
    label: "สถิติ",
    icon: <FaChartBar />,
    des: "ดูสถิติการใช้งานและประสิทธิภาพ",
  },
  {
    key: "history",
    label: "ประวัติ",
    icon: <FaHistory />,
    des: "ดูประวัติการสนทนาและการใช้งาน",
  },
];

const ChatbotAdminPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"docs" | "keywords" | "models" | "analytics" | "history">("docs");
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );
  const [total, setTotal] = useState({
    docsPending: 0,
    keywordsPending: 0,
    modelsPending: 0,
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        // Uncomment when services are implemented
        // const [res1, res2, res3] = await Promise.all([
        //   GetCountDocsPending(),
        //   GetCountKeywordsPending(),
        //   GetCountModelsPending(),
        // ]);

        // setTotal({
        //   docsPending: res1.data.count,
        //   keywordsPending: res2.data.count,
        //   modelsPending: res3.data.count,
        // });

        // Temporary mock data
        setTotal({
          docsPending: 3,
          keywordsPending: 7,
          modelsPending: 1,
        });
      } catch (error) {
        console.error("Error fetching counts:", error);
      }
    };

    fetchCounts();
  }, []);

  const handleTabClick = (key: string) => {
    const tab = tabs.find(t => t.key === key);
    
    if (tab?.route) {
      // Navigate to specific routes for docs, keywords, and models
      navigate(tab.route);
    } else {
      // For tabs without routes (analytics, history), just set active tab
      setActiveTab(key as "docs" | "keywords" | "models" | "analytics" | "history");
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "docs":
        return (
          <div className="p-6">
            <div className="text-center text-gray-600 dark:text-gray-400">
              <FaFile className="mx-auto text-4xl mb-4" />
              <p>กำลังเปลี่ยนเส้นทางไปยังหน้าจัดการเอกสาร...</p>
            </div>
          </div>
        );
      case "keywords":
        return (
          <div className="p-6">
            <div className="text-center text-gray-600 dark:text-gray-400">
              <FaKey className="mx-auto text-4xl mb-4" />
              <p>กำลังเปลี่ยนเส้นทางไปยังหน้าจัดการคำสำคัญ...</p>
            </div>
          </div>
        );
      case "models":
        return (
          <div className="p-6">
            <div className="text-center text-gray-600 dark:text-gray-400">
              <FaCog className="mx-auto text-4xl mb-4" />
              <p>กำลังเปลี่ยนเส้นทางไปยังหน้าจัดการโมเดล...</p>
            </div>
          </div>
        );
      case "analytics":
        return (
          <div className="p-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">สถิติการใช้งาน Chatbot</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="flex items-center">
                    <FaRobot className="text-blue-600 dark:text-blue-400 text-2xl mr-3" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">การสนทนารวม</p>
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">1,234</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <div className="flex items-center">
                    <FaChartBar className="text-green-600 dark:text-green-400 text-2xl mr-3" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">ประสิทธิภาพ</p>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">94.2%</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                  <div className="flex items-center">
                    <FaFile className="text-purple-600 dark:text-purple-400 text-2xl mr-3" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">เอกสารใช้งาน</p>
                      <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">156</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="text-center text-gray-500 dark:text-gray-400">
                <p>📊 รายละเอียดเพิ่มเติมจะพัฒนาในเร็วๆ นี้</p>
              </div>
            </div>
          </div>
        );
      case "history":
        return (
          <div className="p-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">ประวัติการใช้งานล่าสุด</h3>
              
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <FaHistory className="text-gray-400 dark:text-gray-500 mr-3" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        ผู้ใช้งานหมายเลข {item} สร้างการสนทนาใหม่
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(Date.now() - item * 3600000).toLocaleString('th-TH')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="text-center mt-6">
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                  ดูประวัติทั้งหมด
                </button>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:bg-gray-900 dark:from-gray-900 dark:to-slate-800">
      {/* Header section */}
      <Headdashbord
        icon={<FaRobot />}
        head={"จัดการ Chatbot"}
        des={"จัดการระบบ Chatbot และฐานความรู้"}
      />
      
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex border-b border-slate-200 dark:border-gray-700 overflow-x-auto">
          {tabs.map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => handleTabClick(key)}
              className={`relative flex items-center gap-2 px-6 py-4 font-semibold transition-colors whitespace-nowrap
                ${
                  activeTab === key
                    ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:text-blue-400 dark:border-blue-400 dark:bg-gray-700"
                    : "text-slate-600 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700"
                }
              `}
            >
              {icon}
              {label}

              {/* Badge for "เอกสาร" */}
              {key === "docs" && total.docsPending > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {total.docsPending > 99 ? "99+" : total.docsPending}
                </span>
              )}

              {/* Badge for "คำสำคัญ" */}
              {key === "keywords" && total.keywordsPending > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {total.keywordsPending > 99 ? "99+" : total.keywordsPending}
                </span>
              )}

              {/* Badge for "โมเดล" */}
              {key === "models" && total.modelsPending > 0 && (
                <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {total.modelsPending > 99 ? "99+" : total.modelsPending}
                </span>
              )}
            </button>
          ))}
        </div>
        
        {/* Tab content */}
        <div className="min-h-[400px]">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default ChatbotAdminPage;