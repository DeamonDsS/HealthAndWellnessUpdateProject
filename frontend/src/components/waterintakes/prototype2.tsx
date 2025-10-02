import React, { useState, useEffect } from "react";
import { GetWaterintakesByDailyLogID } from "../../services/waterintakes";
import { GetTodayDailyLogByUserId } from "../../services/dailylogs";
import { StoreWaterData } from "../../interface/waterintakes";
import { UpdateLeaderboardByUserId } from "../../services/leaderboard";
import { useUserID } from "../../components/pub/decodetoken";
import Water from "../../pages/dailyTask/water";

const Waterprogress = () => {
  const [intake, setIntake] = useState(0); // in ml
  const dailyGoal = 2500; // total daily goal in ml
  const [waterData, setWaterdata] = useState<StoreWaterData[]>([]);
  const [showPopup, setShowPopup] = useState(false);
  const [rewarded, setRewarded] = useState(false);

  const percentage = Math.min((intake / dailyGoal) * 100, 100); // cap at 100%
  const isGoalReached = intake >= dailyGoal;

  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);

  // Generate a unique key for today's reward status
  const getTodayRewardKey = () => {
    const today = new Date().toDateString();
    return `water_reward_${numericUserId}_${today}`;
  };

  // Check if user has already been rewarded today
  const hasBeenRewardedToday = () => {
    const rewardKey = getTodayRewardKey();
    return localStorage.getItem(rewardKey) === 'true';
  };

  // Mark user as rewarded for today
  const markAsRewardedToday = () => {
    const rewardKey = getTodayRewardKey();
    localStorage.setItem(rewardKey, 'true');
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dailylogRes = await GetTodayDailyLogByUserId(numericUserId);
        const dailylogID = dailylogRes?.data?.dailylog_id;
        console.log("Today log id is:", dailylogID, "userId:", numericUserId);

        if (dailylogID) {
          const waterRes = await GetWaterintakesByDailyLogID(dailylogID);
          const records: StoreWaterData[] = waterRes?.data || [];

          setWaterdata(records);

          // Sum total intake
          const total = records.reduce((sum, item) => sum + (item.amount || 0), 0);
          setIntake(total);
          
          // Check if already rewarded today
          setRewarded(hasBeenRewardedToday());
        }
      } catch (error) {
        console.error("Failed to fetch water intake data:", error);
      }
    };

    if (numericUserId && !Number.isNaN(numericUserId)) {
      fetchData();
    }
  }, [numericUserId]);

  // 🎯 Reward user when they reach goal
  useEffect(() => {
    const updateLeaderboardPoints = async () => {
      try {
        await UpdateLeaderboardByUserId(numericUserId, {
          point: 50, // just the increment
        });

        console.log("Leaderboard updated from Water: +50 points");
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

  return (
    <div className="w-full bg-white rounded-lg p-4 m-2 border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-gray-900 font-medium text-base">Daily Water</h3>
          <p className="text-gray-500 text-sm mt-1">
            {intake} / {dailyGoal} ml
          </p>
        </div>
        <button
          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
          onClick={() => setShowPopup(true)}
        >
          Add Water
        </button>
      </div>

      {/* Progress Bar */}
      <div className="relative">
        <div className="bg-gray-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isGoalReached 
                ? 'bg-gradient-to-r from-green-400 to-green-500' 
                : 'bg-gradient-to-r from-blue-400 to-blue-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        
        {/* Goal Marker */}
        <div className="absolute top-0 right-0 transform translate-y-0">
          <div className={`w-0.5 h-3 ${isGoalReached ? 'bg-green-500' : 'bg-gray-400'}`} />
          <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
            isGoalReached ? 'bg-green-500' : 'bg-gray-400'
          }`} />
        </div>

        {/* Goal Achievement Indicator */}
        {isGoalReached && (
          <div className="flex items-center justify-center mt-2">
            <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
              <span>🎉</span>
              <span>Goal Reached!</span>
            </div>
          </div>
        )}
      </div>

      {/* Popup */}
      {showPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-11/12 max-w-lg relative shadow-xl">
            <button
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-xl font-light w-6 h-6 flex items-center justify-center"
              onClick={() => setShowPopup(false)}
            >
              ×
            </button>
            <div className="p-4">
              <Water />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Waterprogress;