import React, { useState, useEffect } from "react";
import { GetTodayDailyLogByUserId } from "../../services/dailylogs";
import { GetCardioExercisesByDailyLogID } from "../../services/cardioexercises";
import { GetStrengthExercisesByDailyLogID } from "../../services/strengthexercises";
import { UpdateLeaderboardByUserId } from "../../services/leaderboard";
import { useUserID } from "../../components/pub/decodetoken";
import Exercise from "../../pages/dailyTask/exercise";

// Exercise interfaces
interface CardioExerciseType {
  ID: number;
  Name: string;
  calorie_per_min: number;
}

interface StrengthExerciseType {
  ID: number;
  Name: string;
  body_part: string;
  equipment: string;
}

interface CardioExercise {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  dailylog_id: number;
  cardio_exercise_type_id: number;
  CardioExerciseType: CardioExerciseType;
  duration_min: number;
  calories: number;
}

interface StrengthExercise {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  dailylog_id: number;
  strength_exercise_type_id: number;
  StrengthExerciseType: StrengthExerciseType;
  sets: number;
  reps: number;
  weight_kg: number;
}

interface ExerciseData {
  cardio: CardioExercise[];
  strength: StrengthExercise[];
}

const Exerciseprogress = () => {
  const [showPopup, setShowPopup] = useState(false);
  const [exerciseMinutes, setExerciseMinutes] = useState(0);
  const [exerciseData, setExerciseData] = useState<ExerciseData>({ cardio: [], strength: [] });
  const dailyGoal = 30; // daily goal in minutes (30 min recommended)
  const [rewarded, setRewarded] = useState(false); // <-- prevent multiple updates in one day
  
  const percentage = Math.min((exerciseMinutes / dailyGoal) * 100, 100);
  const isGoalReached = exerciseMinutes >= dailyGoal;

  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);

  // Generate a unique key for today's reward status
  const getTodayRewardKey = () => {
    const today = new Date().toDateString();
    return `exercise_reward_${numericUserId}_${today}`;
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
    const fetchExerciseData = async () => {
      try {
        const dailylogRes = await GetTodayDailyLogByUserId(numericUserId);
        const dailylogID = dailylogRes?.data?.dailylog_id;
        
        if (dailylogID) {
          // Fetch both cardio and strength exercises
          const [cardioRes, strengthRes] = await Promise.all([
            GetCardioExercisesByDailyLogID(dailylogID),
            GetStrengthExercisesByDailyLogID(dailylogID)
          ]);

          const cardioRecords: CardioExercise[] = cardioRes?.data?.data || []; // Access nested data
          const strengthRecords: StrengthExercise[] = strengthRes?.data?.data || []; // Access nested data

          setExerciseData({ cardio: cardioRecords, strength: strengthRecords });

          // Calculate total minutes from cardio exercises
          const cardioMinutes = cardioRecords.reduce((sum: number, item: CardioExercise) => sum + (item.duration_min || 0), 0);
          
          // For strength exercises, estimate duration (assume 2-3 minutes per set)
          const strengthMinutes = strengthRecords.reduce((sum: number, item: StrengthExercise) => {
            const estimatedDuration = (item.sets || 0) * 2.5; // 2.5 minutes per set
            return sum + estimatedDuration;
          }, 0);

          setExerciseMinutes(Math.round(cardioMinutes + strengthMinutes));
          
          // Check if already rewarded today
          setRewarded(hasBeenRewardedToday());
        }
      } catch (error) {
        console.error("Failed to fetch exercise data:", error);
      }
    };

    if (numericUserId) {
      fetchExerciseData();
    }
  }, [numericUserId]);

   // 🎯 Reward user when they reach goal
  useEffect(() => {
    const updateLeaderboardPoints = async () => {
      try {
        await UpdateLeaderboardByUserId(numericUserId, {
          point: 50, // just the increment
        });

        console.log("Leaderboard updated from Exercise: +50 points");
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

  const formatTime = (minutes: number) => {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="w-full bg-white rounded-lg p-4 m-2 border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-gray-900 font-medium text-base">Daily Exercise</h3>
          <p className="text-gray-500 text-sm mt-1">
            {formatTime(exerciseMinutes)} / {formatTime(dailyGoal)} today
          </p>
        </div>
        <button
          className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
          onClick={() => setShowPopup(true)}
        >
          Log Exercise
        </button>
      </div>

      {/* Progress Bar */}
      <div className="relative">
        <div className="bg-gray-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isGoalReached 
                ? 'bg-gradient-to-r from-green-400 to-green-500' 
                : 'bg-gradient-to-r from-orange-400 to-orange-500'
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

        {/* Progress Status */}
        <div className="flex items-center justify-between mt-3">
          <div className="text-xs text-gray-500">
            {exerciseMinutes === 0 ? "Let's get moving!" : 
             percentage < 50 ? "Good start!" :
             percentage < 100 ? "Almost there!" : 
             ""}
          </div>
          
          {isGoalReached && (
            <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
              <span>💪</span>
              <span>Goal Crushed!</span>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        {exerciseData.cardio.length > 0 || exerciseData.strength.length > 0 ? (
          <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
            <div className="flex space-x-3">
              {exerciseData.cardio.length > 0 && (
                <span>💗 {exerciseData.cardio.length} cardio</span>
              )}
              {exerciseData.strength.length > 0 && (
                <span>💪 {exerciseData.strength.length} strength</span>
              )}
            </div>
            {!isGoalReached && (
              <span>{dailyGoal - exerciseMinutes} min to goal</span>
            )}
          </div>
        ) : exerciseMinutes === 0 && (
          <div className="mt-2 text-xs text-gray-500 text-center">
            No exercises logged today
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
              <Exercise />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Exerciseprogress;