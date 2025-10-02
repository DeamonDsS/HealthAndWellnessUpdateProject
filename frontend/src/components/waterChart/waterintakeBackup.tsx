import React, { useEffect, useState } from "react";
import { Droplets, Target, TrendingUp, Calendar, Users, } from "lucide-react";
import { GetWaterintakeStreak, Get7DayWaterintakesWithUser } from "../../services/waterintakes";
import { useUserID } from "../pub/decodetoken";
import Loader from "../loader/GlassOfWater";
import Navbar from "../pub/navbar";
import NoDataFallback from "./noWaterDataFallback";
import { useNavigate } from "react-router-dom";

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
    advice: "พยายามตั้ง reminder หรือพกขวดน้ำติดตัว จะช่วยให้ดื่มน้ำได้บ่อยขึ้น 💧",
  },
  1: {
    title: "Inconsistent Drinker",
    description: "บางวันคุณดื่มเยอะมาก แต่บางวันก็ดื่มน้อยเกินไป",
    advice: "พยายามรักษาความสม่ำเสมอให้ดื่มใกล้เคียงกันทุกวัน จะดีกับร่างกายกว่า ⚖️",
  },
  2: {
    title: "Consistent Hydrator",
    description: "คุณดื่มน้ำได้สม่ำเสมอ ใกล้เป้าหมายทุกวัน",
    advice: "ยอดเยี่ยม! ลองท้าทายตัวเองเพิ่มเป้าหมายอีกนิดเพื่อสุขภาพที่ดีกว่า 🚀",
  },
};

const WaterIntakeChartSimply: React.FC = () => {
  const [data, setData] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [cluster, setCluster] = useState<number | null>(null);
  const [streak, setStreak] = useState<currentStreak>();
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null); // <-- เพิ่ม State นี้

  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return null;
  }
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) {
      setLoading(false); // Stop loading, maybe show a message or redirect
      return;
    }
    const numericId = parseInt(userId);

    // ใน useEffect
const fetchData = async () => {
  try {
    // เรียก API ทั้งสองพร้อมกัน
    const [resBehavior, resStreak] = await Promise.all([
      Get7DayWaterintakesWithUser(),
      GetWaterintakeStreak(numericId)
    ]);

    const user: ClusterResponse = resBehavior.data;
    const streakData: currentStreak = resStreak.data;

    setStreak(streakData);

    if (user && user.daily && user.daily.length > 0) {
      setCluster(user.cluster);
      const goal = 2500;

      const mapped: DayData[] = user.daily.map((d) => ({
        date: d.date,
        dayName: new Date(d.date).toLocaleDateString("th-TH", { weekday: "short" }), // <-- เปลี่ยนเป็น "th-TH"
        amount: d.amount,
        goal,
        percentage: Math.round((d.amount / goal) * 100),
      }));
      setData(mapped);
    }
  } catch (err) {
    console.error("Failed to load hydration data:", err);
  } finally {
    setLoading(false);
  }
};

fetchData();
  }, [userId]); // The effect depends on userId

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        <Loader 
              type={"dots"}
              size="lg"
              text={"Loading hydration data..."}
        />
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

  const maxAmount = Math.max(...data.map((d) => d.amount));
  const totalWeeklyIntake = data.reduce((sum, day) => sum + day.amount, 0);
  const averageDaily = Math.round(totalWeeklyIntake / 7);
  const clusterDetails = cluster !== null ? clusterInfo[cluster] : null;

  const getBarHeight = (amount: number) => (amount / maxAmount) * 100;

  const getBarColor = (percentage: number) => {
    if (percentage >= 100)
      return "bg-gradient-to-t from-emerald-400 to-emerald-500";
    if (percentage >= 80)
      return "bg-gradient-to-t from-blue-400 to-blue-500";
    if (percentage >= 50)
      return "bg-gradient-to-t from-blue-300 to-blue-400";
    return "bg-gradient-to-t from-slate-300 to-slate-400";
  };

  const formatAmount = (amount: number) =>
    amount >= 1000 ? `${(amount / 1000).toFixed(1)}L` : `${amount}ml`;

  return (
    
    // <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white p-6">
      <div className="overflow-y-hidden relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-full">
              <Droplets className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">
              Hydration Tracker
            </h1>
          </div>
          <p className="text-gray-600 text-lg">
            Track your daily water intake and understand your hydration profile
          </p>
        </div>

        {/* Top Row: Cluster Insight + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Cluster Insight */}
          {clusterDetails && (
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 lg:col-span-2">
              <div className="flex items-center gap-3 mb-3">
                <Users className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900">
                  Your Hydration Profile
                </h3>
              </div>
              <p className="text-xl font-bold text-blue-700 mb-1">
                {clusterDetails.title}
              </p>
              <p className="text-gray-600">{clusterDetails.description}</p>
              <p className="text-gray-800 font-medium mt-2">
                💡 {clusterDetails.advice}
              </p>
            </div>
          )}

          {/* Stats Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:col-span-2">
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Target className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Daily Average</h3>
              </div>
              <p className="text-3xl font-bold text-blue-600 mb-1">
                {formatAmount(averageDaily)}
              </p>
              <p className="text-sm text-gray-500">This week</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Weekly Total</h3>
              </div>
              <p className="text-3xl font-bold text-emerald-600 mb-1">
                {formatAmount(totalWeeklyIntake)}
              </p>
              <p className="text-sm text-gray-500">7 days</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Calendar className="w-5 h-5 text-orange-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Current Streak</h3>
              </div>
              <p className="text-3xl font-bold text-orange-600 mb-1">
                {streak?.streak ?? 0} {/* ใช้ค่าจาก state และให้ค่าเริ่มต้นเป็น 0 */}
              </p>
              <p className="text-sm text-gray-500">days</p>
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              7-Day Water Intake
            </h2>
            <p className="text-gray-600">
              Daily progress towards your goal
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-end justify-between h-64 px-4 py-2 bg-gray-50 rounded-xl">
              {data.map((day, index) => (
                <div
                  key={index}
                  className="flex flex-col items-center gap-3 flex-1"
                  onMouseEnter={() => setActiveBarIndex(index)}
                  onMouseLeave={() => setActiveBarIndex(null)}
                  onClick={() => {
                  setActiveBarIndex(activeBarIndex === index ? null : index);
                }}
                >
              <div className="relative flex flex-col items-center w-full max-w-[60px] cursor-pointer">
      
              {/* --- 1. Tooltip (ย้ายมาไว้ตรงนี้) --- */}
              <div
                className={`absolute -top-8 left-1/2 transform -translate-x-1/2 px-2 py-1
                    bg-gray-900 text-white text-xs rounded whitespace-nowrap
                    transition-opacity duration-300 pointer-events-none
                    ${activeBarIndex === index ? "opacity-100" : "opacity-0"}`}
                >
                {formatAmount(day.amount)}
            </div>

              {/* --- 2. Container ของแท่งกราฟ (ไม่มี Tooltip ข้างในแล้ว) --- */}
            <div className="w-full bg-gray-200 rounded-t-xl h-52 flex items-end overflow-hidden">
              <div
                className={`w-full ${getBarColor(
                day.percentage
                )} rounded-t-xl transition-all duration-700 ease-out`}
                style={{ height: `${getBarHeight(day.amount)}%` }}
                >
                    </div>
                  </div>
                </div>
                  <span className="text-sm font-medium text-gray-700">
                  {day.dayName}
                  </span>
                </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
};

export default WaterIntakeChartSimply;
