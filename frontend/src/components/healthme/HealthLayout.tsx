import React, { useState, useEffect } from "react";
import HealthSidebar from "./HealthSidebar";
import { Outlet, useLocation, Navigate, useNavigate } from "react-router-dom";
import QuestsSidebar from "../quest/questsidebar";
import { GetLastestHealthstatsByUserId } from "../../services/healthstats";
import { GetLeaderboardByUserId } from "../../services/leaderboard";
import { useUserID } from "../pub/decodetoken";

const HealthLayout: React.FC = () => {
  const [isQuestsSidebarOpen, setIsQuestsSidebarOpen] = useState(false);
  const [userPoints, setUserPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasHealthStat, setHasHealthStat] = useState<boolean | null>(null);
  const [hasRedirected, setHasRedirected] = useState(false); // ไม่ได้ถูกใช้ใน useEffect ที่ 2

  const rawUserId = useUserID();
  const numericUserId = Number(rawUserId);
  const location = useLocation();
  const navigate = useNavigate();

  const isDailyTaskPage = location.pathname.endsWith("task&quest");

    // --- useEffect ที่ 1: สำหรับดึงข้อมูลเท่านั้น ---
  useEffect(() => {
    const fetchUserData = async () => {
      if (!numericUserId) {
        setHasHealthStat(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [healthRes, leaderboardRes] = await Promise.all([
          GetLastestHealthstatsByUserId(numericUserId),
          GetLeaderboardByUserId(numericUserId)
        ]);

        setHasHealthStat(!!healthRes?.data);
        if (leaderboardRes?.data.point !== undefined) {
          setUserPoints(leaderboardRes.data.point);
        }
      } catch (error) {
        console.error("Failed to fetch initial data:", error);
        setHasHealthStat(false);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [numericUserId]); // ทำงานเมื่อ user ID เปลี่ยนเท่านั้น

    // --- useEffect ที่ 2: สำหรับจัดการการ Redirect เท่านั้น ---
  useEffect(() => {
    // จะทำงานก็ต่อเมื่อ: ไม่ได้กำลัง loading และมีข้อมูล health stat แล้ว
    if (!loading && hasHealthStat) {
      // ถ้าผู้ใช้อยู่ที่ path /health ให้ redirect ไปยังหน้า task&quest
      if (location.pathname === '/health') {
        navigate('/health/task&quest', { replace: true });
        // ไม่จำเป็นต้องใช้ setHasRedirected ถ้าใช้ {replace: true}
      }
    }
  }, [loading, hasHealthStat, location.pathname, navigate]); // ทำงานเมื่อค่าเหล่านี้เปลี่ยน

  if (loading) {
    return (
      // ปรับ UI Loading สำหรับ Dark mode
      <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-500 dark:text-gray-400">Checking health data...</p>
      </div>
    );
  }

  if (hasHealthStat === false && !location.pathname.includes("health-intro")) {
    return <Navigate to="/health-intro" replace />;
  }

  // ปรับ UI Redirecting สำหรับ Dark mode
  // Note: hasRedirected ถูกกำหนดค่าตายตัวเป็น false จึงทำให้เงื่อนไขนี้ทำงานเมื่อ location.pathname === '/health'
  if (hasHealthStat && !hasRedirected && location.pathname === '/health') {
      return (
        <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-gray-900">
          <p className="text-gray-500 dark:text-gray-400">Redirecting...</p>
        </div>
      );
  }

  return (
    // ปรับ Container หลักสำหรับ Dark mode
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      {/* Sidebar (HealthSidebar) จะต้องถูกปรับ Dark mode ในไฟล์ของมันเอง */}
      <HealthSidebar />

      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        <Outlet
          context={{
            onOpenQuests: () => setIsQuestsSidebarOpen(true),
            userPoints,
            setUserPoints,
          }}
        />
      </div>
      

      {/* Quests Sidebar (QuestsSidebar) จะต้องถูกปรับ Dark mode ในไฟล์ของมันเอง */}
      {isDailyTaskPage && (
        <QuestsSidebar
          isOpen={isQuestsSidebarOpen}
          onClose={() => setIsQuestsSidebarOpen(false)}
          onPointsEarned={(points) => setUserPoints((prev) => prev + points)}
        />
      )}
    </div>
  );
};

export default HealthLayout;