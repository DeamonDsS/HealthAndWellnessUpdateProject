import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { GetTodayDailyLogByUserId } from "../../services/dailylogs";
import { GetCardioExercisesByDailyLogID } from "../../services/cardioexercises";
import { GetStrengthExercisesByDailyLogID } from "../../services/strengthexercises";
import { UpdateLeaderboardByUserId } from "../../services/leaderboard";
import { useUserID } from "../../components/pub/decodetoken";
import Exercise from "../../pages/dailyTask/exercise";
import { Activity, Target, Zap, Heart, Dumbbell } from "lucide-react";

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

  // Prevent body scroll when popup is open
  useEffect(() => {
    if (showPopup) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup function to reset overflow when component unmounts
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showPopup]);

  const formatTime = (minutes: number) => {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    }
    return `${minutes}m`;
  };

  // Popup component to be rendered via portal
const PopupModal = () => {
  if (!showPopup) return null;

  return createPortal(
    <div 
      // Dark Mode: Change backdrop to a darker shade of black with less opacity
      className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-[99999] p-4"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div 
        // Dark Mode: Change modal background to a dark gray
        className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg relative shadow-2xl dark:shadow-gray-700/50 max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          // Dark Mode: Change close button colors for dark background
          className="absolute top-4 right-4 
                     text-gray-400 dark:text-gray-300 
                     hover:text-gray-600 dark:hover:text-white 
                     hover:bg-gray-100 dark:hover:bg-gray-700 
                     rounded-full w-8 h-8 flex items-center justify-center text-xl font-light 
                     transition-all duration-200 z-10 
                     bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm"
          onClick={() => setShowPopup(false)}
        >
          ×
        </button>
        <div className="p-4">
          {/* NOTE: The Exercise component itself must handle dark mode for its content, 
            which was done in the previous response.
          */}
          <Exercise /> 
        </div>
      </div>
    </div>,
    document.body
  );
};

  return (
    <>
      <div className="w-full relative overflow-hidden rounded-xl p-4 shadow-lg min-h-[250px] backdrop-blur-sm border border-white/20 ">
        {/* Dynamic Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-orange-400 via-red-500 to-pink-600 opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-tl from-orange-300/30 via-transparent to-yellow-400/20" />
        
        {/* Animated Background Elements */}
        <div className="absolute -top-8 -right-8 w-24 h-24 bg-white/10 rounded-full blur-xl animate-pulse" />
        <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-yellow-300/20 rounded-full blur-lg animate-pulse delay-1000" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-base flex items-center gap-2">
                  Daily Exercise
                  {isGoalReached && <Zap className="w-4 h-4 text-yellow-300 animate-pulse" />}
                </h3>
                <p className="text-white/80 text-sm mt-0.5 font-medium">
                  {formatTime(exerciseMinutes)} / {formatTime(dailyGoal)} today
                </p>
              </div>
            </div>
            <button
              className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 hover:scale-105 active:scale-95 border border-white/30 shadow-lg"
              onClick={() => setShowPopup(true)}
            >
              + Log Exercise
            </button>
          </div>

          {/* Progress Bar Container */}
          <div className="relative">
            <div className="bg-white/20 backdrop-blur-sm rounded-full h-4 overflow-hidden shadow-inner border border-white/30">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
                  isGoalReached 
                    ? 'bg-gradient-to-r from-green-400 via-emerald-400 to-green-500' 
                    : 'bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400'
                }`}
                style={{ width: `${percentage}%` }}
              >
                {/* Progress glow effect */}
                <div className={`absolute inset-0 rounded-full ${
                  isGoalReached 
                    ? 'shadow-lg shadow-green-400/50' 
                    : 'shadow-md shadow-orange-400/40'
                }`} />
              </div>
            </div>
            
            {/* Goal Target Icon */}
            <div className="absolute top-0 right-0 transform -translate-y-1">
              <div className={`p-1.5 rounded-full ${
                isGoalReached ? 'bg-green-500 shadow-lg shadow-green-400/50' : 'bg-white/40 backdrop-blur-sm'
              } transition-all duration-500`}>
                <Target className={`w-3 h-3 ${isGoalReached ? 'text-white' : 'text-white/70'}`} />
              </div>
            </div>

            {/* Progress Status */}
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-white/90 font-medium">
                {exerciseMinutes === 0 ? "Ready to get moving! 🚀" : 
                 percentage < 50 ? "Great start! Keep going 💪" :
                 percentage < 100 ? "Almost there! You've got this 🔥" : 
                 ""}
              </div>
              
              {isGoalReached && (
                <div className="flex items-center gap-2 text-white bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full text-sm font-semibold border border-white/30 animate-bounce">
                  <span>🏆</span>
                  <span>Goal Crushed!</span>
                </div>
              )}
            </div>

            {/* Enhanced Quick Stats */}
            {exerciseData.cardio.length > 0 || exerciseData.strength.length > 0 ? (
              <div className="mt-3 flex items-center justify-between">
                <div className="flex space-x-4">
                  {exerciseData.cardio.length > 0 && (
                    <div className="flex items-center gap-1.5 text-white/90 text-sm bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                      <Heart className="w-4 h-4 text-red-300" />
                      <span className="font-medium">{exerciseData.cardio.length} cardio</span>
                    </div>
                  )}
                  {exerciseData.strength.length > 0 && (
                    <div className="flex items-center gap-1.5 text-white/90 text-sm bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                      <Dumbbell className="w-4 h-4 text-blue-300" />
                      <span className="font-medium">{exerciseData.strength.length} strength</span>
                    </div>
                  )}
                </div>
                {!isGoalReached && (
                  <div className="text-white/80 text-sm font-medium bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                    {dailyGoal - exerciseMinutes} min to goal
                  </div>
                )}
              </div>
            ) : exerciseMinutes === 0 && (
              <div className="mt-3 text-center">
                <div className="inline-flex items-center gap-2 text-white/80 text-sm bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full border border-white/30">
                  <Activity className="w-4 h-4" />
                  <span>No exercises logged today</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Render popup via portal */}
      <PopupModal />
    </>
  );
};

export default Exerciseprogress;