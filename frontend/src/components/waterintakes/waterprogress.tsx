import { useState, useEffect } from "react";
import { GetWaterintakesByDailyLogID } from "../../services/waterintakes";
import { GetTodayDailyLogByUserId } from "../../services/dailylogs";
import { StoreWaterData } from "../../interface/waterintakes";
import { UpdateLeaderboardByUserId } from "../../services/leaderboard";
import { useUserID } from "../../components/pub/decodetoken";
import Water from "../../pages/dailyTask/water";
import {
  Droplets,
  Target,
  Zap,
  Waves,
  CupSoda as Cup,
  BarChart3,
} from "lucide-react";
import { useWaterGoal } from "../waterChart/WaterGoalContext";
import { useNavigate } from "react-router-dom"; // ✨ 1. เพิ่ม useNavigate

const Waterprogress = () => {
  const [intake, setIntake] = useState(0);
  const [waterData, setWaterdata] = useState<StoreWaterData[]>([]);

  const [showPopup, setShowPopup] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { dailyGoal, isLoading: isGoalLoading } = useWaterGoal();
  const navigate = useNavigate();

  const percentage = Math.min((intake / dailyGoal) * 100, 100);
  const isGoalReached = intake >= dailyGoal;

  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);

  const handleNavigateToChart = () => {
    navigate("/waterintake-chart");
  };

  const getTodayRewardKey = () => {
    const today = new Date().toDateString();
    return `water_reward_${numericUserId}_${today}`;
  };

  // Check if user has already been rewarded today
  const hasBeenRewardedToday = () => {
    const rewardKey = getTodayRewardKey();
    return localStorage.getItem(rewardKey) === "true";
  };

  // Mark user as rewarded for today
  const markAsRewardedToday = () => {
    const rewardKey = getTodayRewardKey();
    localStorage.setItem(rewardKey, "true");
  };

  // Extract fetchData function so it can be reused for real-time updates
  const fetchData = async () => {
    if (!numericUserId || Number.isNaN(numericUserId)) return;
    setIsLoading(true);
    try {
      const dailylogRes = await GetTodayDailyLogByUserId(numericUserId);
      const dailylogID = dailylogRes?.data?.dailylog_id;

      // ❌❌❌ ลบส่วนของการดึง Health Stats และ Water Goal ออกทั้งหมด ❌❌❌
      // เราได้ dailyGoal มาจาก useWaterGoal() แล้ว

      if (dailylogID) {
        const waterRes = await GetWaterintakesByDailyLogID(dailylogID);
        const records: StoreWaterData[] = waterRes?.data || [];
        setWaterdata(records);
        const total = records.reduce(
          (sum, item) => sum + (item.amount || 0),
          0
        );
        setIntake(total);
        setRewarded(hasBeenRewardedToday());
      }
    } catch (error) {
      console.error("Failed to fetch water intake data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    if (numericUserId && !Number.isNaN(numericUserId)) {
      fetchData();
    }
  }, [numericUserId]);

  // Optional: Add polling for real-time updates when popup is open
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (showPopup) {
      // Poll every 2 seconds while popup is open
      intervalId = setInterval(() => {
        fetchData();
      }, 2000);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [showPopup, numericUserId]);

  // 🎯 Reward user when they reach goal
  useEffect(() => {
    const updateLeaderboardPoints = async () => {
      try {
        await UpdateLeaderboardByUserId(numericUserId, {
          point: 50, // just the increment
        });

        // console.log("Leaderboard updated from Water: +50 points");
        setRewarded(true);
        markAsRewardedToday(); // Mark as rewarded in localStorage
      } catch (error) {
        console.error("Failed to update leaderboard:", error);
      }
    };

    if (isGoalReached && !rewarded) {
      updateLeaderboardPoints();
    }
  }, [isGoalReached, rewarded, numericUserId]);

  // Function to handle popup close and refresh data
  const handlePopupClose = async () => {
    setShowPopup(false);
    // Refresh data when popup closes (after adding water)
    console.log("🔄 Refreshing water data after popup close...");
    await fetchData();
  };

  const formatAmount = (ml: number) => {
    if (ml >= 1000) {
      return `${(ml / 1000).toFixed(1)}L`;
    }
    return `${ml}ml`;
  };

  const getGlassesCount = () => {
    return Math.floor(intake / 250); // Assuming 250ml per glass
  };

  return (
    <>
      <div className="w-full relative overflow-hidden rounded-xl p-4 shadow-lg min-h-[250px] backdrop-blur-sm border border-white/20">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white/20 backdrop-blur-sm flex items-center justify-center z-20 rounded-xl">
            <div className="flex items-center gap-2 text-white">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm font-medium">Updating...</span>
            </div>
          </div>
        )}

        {/* Dynamic Water Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-400 via-cyan-500 to-teal-600 opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-tl from-blue-300/30 via-transparent to-cyan-400/20" />

        {/* Animated Water Bubbles */}
        <div className="absolute -top-8 -right-8 w-24 h-24 bg-white/10 rounded-full blur-xl animate-pulse" />
        <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-cyan-300/20 rounded-full blur-lg animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/4 w-16 h-16 bg-blue-200/10 rounded-full blur-md animate-pulse delay-500" />

        <div className="relative z-10">
          {/* Header - FINAL UPDATED STRUCTURE */}
          <div className="flex items-center justify-between mb-6">
            {/* ส่วนซ้าย: หัวข้อ (จะถูกดันไปชิดซ้าย) */}
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Droplets className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-base flex items-center gap-2">
                  Daily Hydration
                  {isGoalReached && (
                    <Zap className="w-4 h-4 text-cyan-300 animate-pulse" />
                  )}
                </h3>
                <p className="text-white/80 text-sm mt-0.5 font-medium">
                  {formatAmount(intake)} / {formatAmount(dailyGoal)} today
                </p>
              </div>
            </div>

            {/* ✨ START: ส่วนขวา: กลุ่มของปุ่ม (จะถูกดันไปชิดขวา) ✨ */}
            <div className="flex items-center gap-2">
              {/* ปุ่ม Add Water */}
              <button
                className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 hover:scale-105 active:scale-95 border border-white/30 shadow-lg"
                onClick={() => setShowPopup(true)}
                disabled={isLoading}
              >
                + Add Water
              </button>

              {/* ปุ่ม Chart */}
              <button
                onClick={handleNavigateToChart}
                className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 border border-white/20"
                aria-label="View hydration chart"
              >
                <BarChart3 className="w-5 h-5" />
              </button>
            </div>
            {/* ✨ END: สิ้นสุดกลุ่มของปุ่ม ✨ */}
          </div>

          {/* Progress Bar Container */}
          <div className="relative">
            <div className="bg-white/20 backdrop-blur-sm rounded-full h-4 overflow-hidden shadow-inner border border-white/30">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
                  isGoalReached
                    ? "bg-gradient-to-r from-emerald-400 via-green-400 to-teal-500"
                    : "bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-500"
                }`}
                style={{ width: `${percentage}%` }}
              >
                {/* Water flow effect */}
                <div
                  className={`absolute inset-0 rounded-full ${
                    isGoalReached
                      ? "shadow-lg shadow-emerald-400/50"
                      : "shadow-md shadow-cyan-400/40"
                  }`}
                />

                {/* Animated water ripple effect */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
              </div>
            </div>

            {/* Goal Target Icon */}
            <div className="absolute top-0 right-0 transform -translate-y-1">
              <div
                className={`p-1.5 rounded-full ${
                  isGoalReached
                    ? "bg-emerald-500 shadow-lg shadow-emerald-400/50"
                    : "bg-white/40 backdrop-blur-sm"
                } transition-all duration-500`}
              >
                <Target
                  className={`w-3 h-3 ${
                    isGoalReached ? "text-white" : "text-white/70"
                  }`}
                />
              </div>
            </div>

            {/* Progress Status */}
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-white/90 font-medium">
                {intake === 0
                  ? "Time to hydrate! 💧"
                  : percentage < 50
                  ? "Great start! Keep sipping 🥤"
                  : percentage < 100
                  ? "You're doing amazing! Almost there 🌊"
                  : ""}
              </div>

              {isGoalReached && (
                <div className="flex items-center gap-2 text-white bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full text-sm font-semibold border border-white/30 animate-bounce">
                  <span>🏆</span>
                  <span>Hydration Hero!</span>
                </div>
              )}
            </div>

            {/* Enhanced Water Stats */}
            {waterData.length > 0 ? (
              <div className="mt-3 flex items-center justify-between">
                <div className="flex space-x-4">
                  <div className="flex items-center gap-1.5 text-white/90 text-sm bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                    <Cup className="w-4 h-4 text-cyan-300" />
                    <span className="font-medium">
                      {getGlassesCount()} glasses
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/90 text-sm bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                    <Waves className="w-4 h-4 text-blue-300" />
                    <span className="font-medium">
                      {waterData.length} entries
                    </span>
                  </div>
                </div>
                {!isGoalReached && (
                  <div className="text-white/80 text-sm font-medium bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                    {formatAmount(dailyGoal - intake)} to goal
                  </div>
                )}
              </div>
            ) : (
              intake === 0 && (
                <div className="mt-3 text-center">
                  <div className="inline-flex items-center gap-2 text-white/80 text-sm bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full border border-white/30">
                    <Droplets className="w-4 h-4" />
                    <span>No water logged today</span>
                  </div>
                </div>
              )
            )}

            {/* Hydration Level Indicator */}
            {intake > 0 && (
              <div className="mt-3 text-center">
                <div className="inline-flex items-center gap-2 text-white/90 text-xs bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      percentage >= 100
                        ? "bg-emerald-400 animate-pulse"
                        : percentage >= 75
                        ? "bg-cyan-400"
                        : percentage >= 50
                        ? "bg-blue-400"
                        : percentage >= 25
                        ? "bg-indigo-400"
                        : "bg-purple-400"
                    }`}
                  />
                  <span className="font-medium">
                    {percentage >= 100
                      ? "Perfectly Hydrated"
                      : percentage >= 75
                      ? "Well Hydrated"
                      : percentage >= 50
                      ? "Good Progress"
                      : percentage >= 25
                      ? "Getting Started"
                      : "Need More Water"}
                  </span>
                </div>
              </div>
            )}

            {/* Real-time Update Indicator */}
            {showPopup && (
              <div className="mt-2 text-center">
                <div className="inline-flex items-center gap-2 text-white/70 text-xs bg-white/5 backdrop-blur-sm px-2 py-1 rounded-full border border-white/10">
                  <div className="w-1 h-1 bg-cyan-400 rounded-full animate-pulse"></div>
                  <span>Live updates active</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Popup - Now rendered outside the main container with enhanced functionality */}
      {showPopup && (
        <div
          // Backdrop: เปลี่ยนสีพื้นหลังสำหรับ dark mode
          className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999]"
          onClick={handlePopupClose} // Close when clicking backdrop
        >
          <div
            // Modal Content: เปลี่ยนสีพื้นหลังและเงาสำหรับ dark mode
            className="bg-white dark:bg-gray-800 rounded-2xl w-11/12 max-w-lg relative shadow-2xl dark:shadow-slate-700/50 transform transition-all duration-300 scale-100"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking modal content
          >
            <button
              // Close Button: เปลี่ยนสีตัวอักษรและพื้นหลังเมื่อ hover สำหรับ dark mode
              className="absolute top-4 right-4 text-gray-400 dark:text-gray-500 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-700 rounded-full w-8 h-8 flex items-center justify-center text-xl font-light transition-all duration-200 z-10"
              onClick={handlePopupClose}
            >
              ×
            </button>
            <div className="p-4">
              {/* สมมติว่าคอมโพเนนต์ Water ถูกออกแบบให้รองรับ dark mode ด้วย */}
              <Water onWaterAdded={handlePopupClose} initialIntake={intake} />
            </div>
          </div>
        </div>
      )}

    </>
  );
};

export default Waterprogress;
