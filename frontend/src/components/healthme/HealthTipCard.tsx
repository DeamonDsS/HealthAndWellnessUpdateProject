import React, { useState, useEffect } from 'react';
import { Heart, Award, Flame, CheckCircle, RefreshCw, Star } from 'lucide-react';
import { GetHealthTips } from '../../services/healthstats';
import { UpdateLeaderboardByUserId } from '../../services/leaderboard';
import { useUserID } from '../pub/decodetoken';

// ... (HealthTip and DailyTipsStatus interfaces remain the same)
interface HealthTip {
  id: number;
  title: string;
  tip: string;
  points: number;
  category: 'nutrition' | 'exercise' | 'mental' | 'sleep';
}

interface DailyTipsStatus {
  date: string;
  completedTipIds: number[];
}

// --- NEW: Interface for storing streak data ---
interface StreakData {
  streakCount: number;
  lastCompletedDate: string; // Stored as "YYYY-MM-DD"
}

const HealthTipCard: React.FC = () => {
  const [healthTips, setHealthTips] = useState<HealthTip[]>([]);
  const [currentTip, setCurrentTip] = useState<HealthTip | null>(null);
  const [completedTips, setCompletedTips] = useState<number[]>([]);
  const [streak, setStreak] = useState(0); // This will now be loaded from storage
  // const [totalPoints, setTotalPoints] = useState(245);
  const [isAnimating, setIsAnimating] = useState(false);
  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);

  // --- NEW: Separate storage key for streak data ---
  const TIPS_STORAGE_KEY = `healthTipsStatus_${userId}`;
  const STREAK_STORAGE_KEY = `healthStreak_${userId}`;

  useEffect(() => {
    // --- NEW: Function to load and validate the streak ---
    const loadAndValidateStreak = () => {
      const streakDataJSON = localStorage.getItem(STREAK_STORAGE_KEY);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      const todayStr = today.toISOString().split('T')[0];
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (streakDataJSON) {
        const streakData: StreakData = JSON.parse(streakDataJSON);
        // If the last completion was neither today nor yesterday, the streak is broken.
        if (streakData.lastCompletedDate !== todayStr && streakData.lastCompletedDate !== yesterdayStr) {
          setStreak(0);
          localStorage.removeItem(STREAK_STORAGE_KEY); // Clean up old streak
        } else {
          // Otherwise, load the valid streak count
          setStreak(streakData.streakCount);
        }
      }
    };

    const loadCompletedTips = () => {
      const savedStateJSON = localStorage.getItem(TIPS_STORAGE_KEY);
      const todayStr = new Date().toISOString().split('T')[0];

      if (savedStateJSON) {
        const savedState: DailyTipsStatus = JSON.parse(savedStateJSON);
        if (savedState.date === todayStr) {
          setCompletedTips(savedState.completedTipIds);
          return savedState.completedTipIds;
        } else {
          localStorage.removeItem(TIPS_STORAGE_KEY);
        }
      }
      return [];
    };

    const fetchTips = async () => {
      const initiallyCompleted = loadCompletedTips();
      loadAndValidateStreak(); // Load and check the streak on component mount

      try {
        const tips = await GetHealthTips();
        const mappedTips: HealthTip[] = tips.map((t: any) => ({
          id: t.ID,
          title: t.title,
          tip: t.tip,
          points: t.point,
          category: t.category,
        }));
        setHealthTips(mappedTips);

        if (mappedTips.length > 0) {
          const firstUncompleted = mappedTips.find(tip => !initiallyCompleted.includes(tip.id));
          setCurrentTip(firstUncompleted || mappedTips[0]);
        }
      } catch (err) {
        console.error("Failed to load health tips:", err);
      }
    };

    if (userId !== "0") {
        fetchTips();
    }
  }, [userId]);

  const isCurrentTipCompleted = currentTip ? completedTips.includes(currentTip.id) : false;

  // --- NEW: Function to update the streak ---
  const updateStreak = () => {
    const streakDataJSON = localStorage.getItem(STREAK_STORAGE_KEY);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let currentStreak = 0;
    let lastDate = '';

    if (streakDataJSON) {
      const streakData: StreakData = JSON.parse(streakDataJSON);
      currentStreak = streakData.streakCount;
      lastDate = streakData.lastCompletedDate;
    }

    let newStreakCount = currentStreak;

    if (lastDate === yesterdayStr) {
      // Continued the streak from yesterday
      newStreakCount = currentStreak + 1;
    } else if (lastDate !== todayStr) {
      // Missed a day or first time, reset to 1
      newStreakCount = 1;
    }
    // If lastDate is today, do nothing (streak already counted for today)

    setStreak(newStreakCount);

    // Save the new streak data to localStorage
    const newStreakData: StreakData = {
      streakCount: newStreakCount,
      lastCompletedDate: todayStr,
    };
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(newStreakData));
  };

  const completeTip = async () => {
    if (!currentTip || isCurrentTipCompleted || !numericUserId) {
      return;
    }

    try {
      await UpdateLeaderboardByUserId(numericUserId, {
        point: currentTip.points,
      });

      // --- Call the streak update logic ---
      // This should only be called the *first time* a tip is completed each day.
      // Since `completedTips` is empty on a new day, this condition works perfectly.
      if (completedTips.length === 0) {
        updateStreak();
      }

      const newCompletedTips = [...completedTips, currentTip.id];
      setCompletedTips(newCompletedTips);
      // setTotalPoints(prev => prev + currentTip.points);

      const todayStr = new Date().toISOString().split('T')[0];
      const newState: DailyTipsStatus = {
        date: todayStr,
        completedTipIds: newCompletedTips,
      };
      localStorage.setItem(TIPS_STORAGE_KEY, JSON.stringify(newState));

    } catch (err) {
      console.error("Failed to update leaderboard or complete tip:", err);
    }
  };

  // ... (The rest of the component, including getCategoryColor, getCategoryIcon, getNextTip, and the JSX, remains the same)
  const getCategoryColor = (category: string) => {
    const colors = {
      nutrition: 'from-green-400 to-emerald-500',
      exercise: 'from-blue-400 to-cyan-500',
      mental: 'from-purple-400 to-violet-500',
      sleep: 'from-indigo-400 to-blue-500'
    };
    return colors[category as keyof typeof colors] || 'from-slate-400 to-slate-500';
  };

  const getCategoryIcon = (category: string) => {
    const icons = {
      nutrition: <Heart className="w-4 h-4 sm:w-5 sm:h-5" />,
      exercise: <Flame className="w-4 h-4 sm:w-5 sm:h-5" />,
      mental: <Star className="w-4 h-4 sm:w-5 sm:h-5" />,
      sleep: <Award className="w-4 h-4 sm:w-5 sm:h-5" />
    };
    return icons[category as keyof typeof icons] || <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />;
  };

  const getNextTip = () => {
    if (!healthTips.length || !currentTip) return;
    setIsAnimating(true);
    setTimeout(() => {
      const currentIndex = healthTips.findIndex(tip => tip.id === currentTip.id);
      const nextIndex = (currentIndex + 1) % healthTips.length;
      setCurrentTip(healthTips[nextIndex]);
      setIsAnimating(false);
    }, 200);
  };

  if (!currentTip) {
    return (
      <div className="bg-slate-700 w-full h-44 sm:h-48 rounded-2xl flex items-center justify-center text-white text-sm sm:text-base">
        Loading tips...
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-700 to-slate-800 w-full h-auto min-h-44 sm:h-48 rounded-2xl p-4 sm:p-5 shadow-2xl border border-slate-600/30 relative overflow-hidden group hover:shadow-3xl transition-all duration-300">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
      <div className="flex items-center justify-between mb-2 sm:mb-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className={`p-1.5 sm:p-2 rounded-full bg-gradient-to-r ${getCategoryColor(currentTip.category)} shadow-lg`}>
            {getCategoryIcon(currentTip.category)}
          </div>
          <div>
            <h3 className="text-white font-bold text-xs sm:text-sm">Tip of the Day</h3>
            <p className="text-slate-300 text-[11px] sm:text-xs">{currentTip.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 bg-orange-500/20 px-2 py-0.5 sm:py-1 rounded-full">
            <Flame className="w-3 h-3 sm:w-4 sm:h-4 text-orange-400" />
            <span className="text-orange-300 text-[11px] sm:text-xs font-semibold">{streak}</span>
          </div>
          <button 
            onClick={getNextTip}
            className="p-1 sm:p-1.5 bg-slate-600/50 hover:bg-slate-500/50 rounded-full transition-colors group-hover:rotate-180 duration-300"
          >
            <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 text-slate-300 transition-transform duration-200 ${isAnimating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      <div className={`transition-all duration-200 ${isAnimating ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
        <p className="text-slate-200 text-xs sm:text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-2">
          {currentTip.tip}
        </p>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mt-auto">
        <div className="flex items-center">
          <button
            onClick={completeTip}
            disabled={isCurrentTipCompleted}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 ${
              isCurrentTipCompleted 
                ? 'bg-green-500/30 text-green-300 cursor-default' 
                : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 hover:scale-105 active:scale-95'
            }`}
          >
            <CheckCircle className={`w-3 h-3 sm:w-4 sm:h-4 ${isCurrentTipCompleted ? 'fill-current' : ''}`} />
            {isCurrentTipCompleted ? 'Completed!' : 'Mark as Done'}
          </button>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="text-right">
            <div className="text-slate-400 text-[11px] sm:text-xs">Points</div>
            <div className="text-amber-400 font-bold text-xs sm:text-sm">
              +{currentTip.points}
            </div>
          </div>
          <div className="text-right">
            {/* <div className="text-slate-400 text-[11px] sm:text-xs">Total</div>
            <div className="text-white font-bold text-xs sm:text-sm">
              {totalPoints}
            </div> */}
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-600/30">
        <div 
          className={`h-full bg-gradient-to-r ${getCategoryColor(currentTip.category)} transition-all duration-500`}
          style={{ width: isCurrentTipCompleted ? '100%' : '0%' }}
        ></div>
      </div>
    </div>
  );
};

export default HealthTipCard;
