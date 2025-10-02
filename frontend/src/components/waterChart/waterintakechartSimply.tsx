import React, { useEffect, useState } from "react";
import {
  Droplets,
  Target,
  TrendingUp,
  Calendar,
  Users,
  Pencil,
  AlertTriangle,
} from "lucide-react"; // เพิ่ม TestTube
import {
  GetWaterintakeStreak,
  Get7DayWaterintakesWithUser,
} from "../../services/waterintakes";
import { useUserID } from "../pub/decodetoken";
import Loader from "../loader/GlassOfWater";
import Navbar from "../pub/navbar";
import NoDataFallback from "./noWaterDataFallback";
import { useNavigate } from "react-router-dom";
import { useWaterGoal } from "./WaterGoalContext";
import { useTheme } from "../../ThemeProvider";
import WaterIntakeLineChart from "./waterIntakeLineChart";
import FloatingTaskButton from "./FloatingTaskButton";

// --- ไม่มีการเปลี่ยนแปลงในส่วนของ Interfaces และ clusterInfo ---
interface DailyRecord {
  date: string;
  amount: number;
}
interface ClusterResponse {
  user_id: number;
  cluster: number;
  daily: DailyRecord[];
}
interface DayData {
  date: string;
  dayName: string;
  amount: number;
  shortDate: string;
  goal: number;
  percentage: number;
}
interface currentStreak {
  streak: number;
  user_id: number;
}
const clusterInfo: Record<
  number,
  { title: string; description: string; advice: string }
> = {
  0: {
    title: "Low Drinker",
    description: "คุณดื่มน้ำน้อยกว่าที่ควรในเกือบทุกวัน",
    advice:
      "พยายามตั้ง reminder หรือพกขวดน้ำติดตัว จะช่วยให้ดื่มน้ำได้บ่อยขึ้น 💧",
  },
  1: {
    title: "Inconsistent Drinker",
    description: "บางวันคุณดื่มเยอะมาก แต่บางวันก็ดื่มน้อยเกินไป",
    advice:
      "พยายามรักษาความสม่ำเสมอให้ดื่มใกล้เคียงกันทุกวัน จะดีกับร่างกายกว่า ⚖️",
  },
  2: {
    title: "Consistent Hydrator",
    description: "คุณดื่มน้ำได้สม่ำเสมอ ใกล้เป้าหมายทุกวัน",
    advice:
      "ยอดเยี่ยม! ลองท้าทายตัวเองเพิ่มเป้าหมายอีกนิดเพื่อสุขภาพที่ดีกว่า 🚀",
  },
};

// ✅ Helper function to format date to YYYY-MM-DD
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const WaterIntakeChartSimply: React.FC = () => {
  const [data, setData] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [cluster, setCluster] = useState<number | null>(null);
  const [streak, setStreak] = useState<currentStreak>();
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);
  const { dailyGoal, goalNotes, isConflicting } = useWaterGoal();
  const { theme } = useTheme(); // ✅✅✅ เพิ่มการเรียกใช้ useTheme ✅✅✅

  const userId = useUserID() ?? "0";
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId || userId === "0") {
      setLoading(false);
      return;
    }
    const numericId = parseInt(userId);

    const fetchData = async () => {
      setLoading(true);
      try {
        const [behaviorRes, streakRes] = await Promise.all([
          Get7DayWaterintakesWithUser(),
          GetWaterintakeStreak(numericId),
        ]);

        const currentGoal = dailyGoal;
        const userBehavior: ClusterResponse = behaviorRes.data;
        setStreak(streakRes.data);

        // ✅ 1. Create a map of the fetched data for easy lookup
        const fetchedDataMap = new Map<string, number>();
        if (userBehavior && userBehavior.daily) {
          userBehavior.daily.forEach((record) => {
            const dateKey = record.date.split("T")[0];
            fetchedDataMap.set(
              dateKey,
              (fetchedDataMap.get(dateKey) || 0) + record.amount
            );
          });
        }

        setCluster(userBehavior.cluster);

        // ✅ 2. Generate the last 7 days, starting from today
        const sevenDaysData: DayData[] = [];
        const today = new Date();
        for (let i = 6; i >= 0; i--) {
          const day = new Date(today);
          day.setDate(today.getDate() - i);

          const dateKey = formatDate(day);
          const amount = fetchedDataMap.get(dateKey) || 0;

          sevenDaysData.push({
            date: dateKey,
            dayName: day.toLocaleDateString("th-TH", { weekday: "short" }),
            shortDate: day.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "2-digit",
            }), // Format: DD/MM
            amount: amount,
            goal: currentGoal,
            percentage:
              currentGoal > 0 ? Math.round((amount / currentGoal) * 100) : 0,
          });
        }

        setData(sevenDaysData);
      } catch (err) {
        console.error("Failed to load chart data:", err);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, dailyGoal]);

  // --- ส่วนของการแสดงผล Loading และ NoData ไม่เปลี่ยนแปลง ---
  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        <Loader type={"dots"} size="lg" text={"Loading hydration data..."} />
      </div>
    );
  }
  if (!data.length) {
    return (
      <div className="p-0 text-center text-gray-600">
        <NoDataFallback onReturn={() => navigate(-1)} />
      </div>
    );
  }

  // --- ส่วนของ Logic การคำนวณและการแสดงผลไม่เปลี่ยนแปลง ---
  const maxAmount = Math.max(...data.map((d) => d.amount), dailyGoal); // ทำให้แกน Y ไม่เตี้ยเกินไป
  const totalWeeklyIntake = data.reduce((sum, day) => sum + day.amount, 0);
  const averageDaily = Math.round(totalWeeklyIntake / data.length); // หารด้วยจำนวนวันที่มีข้อมูลจริง
  const clusterDetails = cluster !== null ? clusterInfo[cluster] : null;
  const getBarHeight = (amount: number) => (amount / maxAmount) * 100;

  const getBarColor = (percentage: number) => {
    // --- Light Mode Colors (เหมือนเดิม) ---
    if (theme === "light") {
      if (percentage >= 100)
        return "bg-gradient-to-t from-emerald-400 to-emerald-500";
      if (percentage >= 80) return "bg-gradient-to-t from-blue-400 to-blue-500";
      if (percentage >= 50) return "bg-gradient-to-t from-blue-300 to-blue-400";
      return "bg-gradient-to-t from-slate-300 to-slate-400";
    }

    // --- ✨ UPDATED: Dark Mode Colors (สว่างขึ้นเพื่อเพิ่ม Contrast) ✨ ---
    if (theme === "dark") {
      if (percentage >= 100)
        return "bg-gradient-to-t from-emerald-400 to-emerald-500"; // สว่างขึ้น
      if (percentage >= 80) return "bg-gradient-to-t from-sky-400 to-sky-500"; // เปลี่ยนเป็น Sky Blue ที่สว่างกว่า
      if (percentage >= 50) return "bg-gradient-to-t from-sky-500 to-sky-600"; // เปลี่ยนเป็น Sky Blue ที่สว่างกว่า
      return "bg-gradient-to-t from-gray-400 to-gray-500"; // สว่างขึ้นอย่างชัดเจน
    }

    // Fallback
    return "bg-gradient-to-t from-slate-300 to-slate-400";
  };

  const formatAmount = (amount: number) =>
    amount >= 1000 ? `${(amount / 1000).toFixed(1)}L` : `${amount}ml`;

  return (
    <div className="overflow-y-hidden relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <Navbar />
      {/* พื้นหลังของ Content */}
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-gray-800 p-6">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* 2. Header */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-full">
                <Droplets className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Hydration Tracker
              </h1>
            </div>
            <div className="flex items-center justify-center gap-3">
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                Your personalized daily water goal:
                <span className="font-bold text-blue-600 dark:text-blue-400 ml-2">
                  {formatAmount(dailyGoal)}
                </span>
              </p>
              {(isConflicting ||
                (goalNotes.length > 0 &&
                  goalNotes[0].includes("กำหนดโดยคุณ"))) && (
                <button
                  onClick={() => navigate("/water-goal")}
                  className="p-2 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-300 hover:bg-blue-100 dark:hover:bg-gray-700 rounded-full transition-colors duration-200"
                  aria-label="Edit water goal"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Top Row: Cluster Insight + Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {clusterDetails && (
              <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 lg:col-span-2">
                <div className="flex items-center gap-3 mb-3">
                  <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    Your Hydration Profile
                  </h3>
                </div>
                <p className="text-xl font-bold text-blue-700 dark:text-blue-400 mb-1">
                  {clusterDetails.title}
                </p>
                <p className="text-gray-600 dark:text-gray-400">
                  {clusterDetails.description}
                </p>
                <p className="text-gray-800 dark:text-gray-200 font-medium mt-2">
                  💡 {clusterDetails.advice}
                </p>
              </div>
            )}

            {/* Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:col-span-2">
              <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                    <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    Daily Average
                  </h3>
                </div>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">
                  {formatAmount(averageDaily)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This week
                </p>
              </div>
              {/* การ์ด Weekly Total ที่อัปเดตแล้ว */}
              <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    Weekly Total
                  </h3>
                </div>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                  {formatAmount(totalWeeklyIntake)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  7 days
                </p>
              </div>

              {/* การ์ด Current Streak ที่อัปเดตแล้ว */}
              <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/50 rounded-lg">
                    <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    Current Streak
                  </h3>
                </div>
                <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mb-1">
                  {streak?.streak ?? 0}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">days</p>
              </div>
            </div>
          </div>

          {/* 4. Health Advisory Box */}
          {goalNotes.length > 0 && (
            <div
              className={
                isConflicting
                  ? "bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 dark:border-red-600 rounded-r-lg p-4 shadow-md"
                  : "bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-400 dark:border-yellow-500 rounded-r-lg p-4 shadow-md"
              }
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 pt-0.5">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-300" />
                </div>
                <div>
                  <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">
                    คำแนะนำเพิ่มเติมสำหรับคุณ (Health Advisory)
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                    {goalNotes.map((note, index) => (
                      <p key={index}>{note}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* ✅ REFINED Bar Chart Section - UPDATED for Dark Mode Visibility */}
          <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-4 sm:p-8 shadow-lg border border-gray-100 dark:border-gray-700">
            <div className="mb-6 px-2 sm:px-0">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                7-Day Water Intake
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Daily progress towards your goal of{" "}
                <span className="font-semibold">{formatAmount(dailyGoal)}</span>
              </p>
            </div>

            <div className="overflow-x-auto pb-4">
              <div className="flex items-end justify-between h-64 bg-gray-50 dark:bg-gray-700/50 rounded-xl min-w-[450px] p-2 sm:p-4">
                {data.map((day, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center justify-end h-full w-full max-w-[60px] px-1"
                    onMouseEnter={() => setActiveBarIndex(index)}
                    onMouseLeave={() => setActiveBarIndex(null)}
                    onClick={() => {
                      setActiveBarIndex(
                        activeBarIndex === index ? null : index
                      );
                    }}
                  >
                    <div className="relative w-full flex-1 flex flex-col justify-end items-center">
                      {/* Tooltip */}
                      <div
                        className={`absolute -top-2 left-1/2 transform -translate-x-1/2 px-2 py-1 bg-gray-900 dark:bg-black text-white dark:text-gray-200 text-xs rounded whitespace-nowrap transition-opacity duration-300 pointer-events-none z-10 ${
                          activeBarIndex === index ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        {formatAmount(day.amount)}
                      </div>

                      {/* Bar Container */}
                      <div className="w-full h-full bg-gray-200 dark:bg-gray-600 rounded-t-xl flex items-end overflow-hidden">
                        <div
                          className={`relative w-full ${getBarColor(
                            day.percentage
                          )} rounded-t-xl transition-all duration-700 ease-out flex justify-center items-start pt-1`}
                          style={{ height: `${getBarHeight(day.amount)}%` }}
                        >
                          {/* ✨ START: Percentage Text with dynamic color ✨ */}
                          {day.percentage > 15 && (
                            <span
                              className={`text-xs font-bold text-shadow-sm ${
                                // ถ้าเปอร์เซ็นต์น้อย (แท่งสีเทา) ใช้สีดำ/ขาว, ถ้ามาก (แท่งสีฟ้า/เขียว) ใช้สีที่ตัดกัน
                                day.percentage < 50
                                  ? theme === "dark"
                                    ? "text-black"
                                    : "text-white"
                                  : theme === "dark"
                                  ? "text-black"
                                  : "text-white"
                              }`}
                            >
                              {day.percentage}%
                            </span>
                          )}
                          {/* ✨ END: Percentage Text ✨ */}
                        </div>
                      </div>
                    </div>

                    {/* Day Name and Date */}
                    <div className="text-center mt-2 flex-shrink-0">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 block">
                        {day.dayName}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {day.shortDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <WaterIntakeLineChart data={data} dailyGoal={dailyGoal} />
        </div>
      </div>
      <FloatingTaskButton />
    </div>
  );
};

export default WaterIntakeChartSimply;
