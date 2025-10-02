import React, { useState } from 'react';
import { CreateWaterintake } from '../../../services/waterintakes';
import { GetTodayDailyLogByUserId } from '../../../services/dailylogs';
import { useUserID } from '../../../components/pub/decodetoken';
import { format } from 'date-fns';
import { Droplets, Plus, Minus, Save, Target, Waves } from 'lucide-react';
import { useWaterGoal } from '../../../components/waterChart/WaterGoalContext';

const AmountOfWater = [
  { id: 1, label: "250 ml", value: 250, icon: "🥤" },
  { id: 2, label: "500 ml", value: 500, icon: "🍶" },
  { id: 3, label: "1,000 ml", value: 1000, icon: "💧" },
  { id: 4, label: "Custom", value: 0, icon: "⚡" },
];

// Define the props interface
interface WaterProps {
  onWaterAdded?: () => void;
  initialIntake: number;
}

const Water: React.FC<WaterProps> = ({ onWaterAdded, initialIntake }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [customAmount, setCustomAmount] = useState<number>(0);
  const { dailyGoal } = useWaterGoal();
  const [totalIntake, setTotalIntake] = useState(initialIntake);
  const [amountToAdd, setAmountToAdd] = useState(0);

  const userId = useUserID();
  if (!userId) {
    return <div className="text-center p-4 text-red-500 dark:text-red-400">Error: User not logged in.</div>;
  }
  const numericId = parseInt(userId);

  const progressPercentage = Math.min(((totalIntake + amountToAdd) / dailyGoal) * 100, 100);

  const handleAdd = (value: number) => {
    if (value === 0) { // Custom amount
      if (customAmount > 0) {
        setAmountToAdd((prev) => prev + customAmount);
        setCustomAmount(0);
      }
    } else {
      setAmountToAdd((prev) => prev + value);
    }
  };

  const handleIncrement = () => {
    setAmountToAdd((prev) => prev + 50);
  };

  const handleDecrement = () => {
    if (amountToAdd >= 50) {
      setAmountToAdd((prev) => prev - 50);
    }
  };

  const handleSave = async () => {
    if (amountToAdd <= 0) {
      setMessage("Please add some water before saving! 💧");
      return;
    }

    setIsLoading(true);
    setMessage(null);
    
    try {
      const dailylog = await GetTodayDailyLogByUserId(numericId);
      const payload = {
        amount: amountToAdd,
        dailylog_id: dailylog.data.dailylog_id,
        time_logged: format(new Date(), "dd-MM-yyyy HH:mm"),
      };

      const response = await CreateWaterintake(payload);
      // console.log("Water intake saved:", response);
      setMessage("Water intake saved successfully! 🎉");
      setTotalIntake(prevIntake => prevIntake + amountToAdd);
      setAmountToAdd(0);
      
      setTimeout(() => {
        if (onWaterAdded) {
          onWaterAdded();
        }
      }, 1000);
      
    } catch (error) {
      console.error("Failed to save water intake:", error);
      setMessage("Failed to save water intake. Please try again. ❌");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-100 dark:bg-gray-900 p-2 sm:p-4 h-auto transition-colors duration-300">
      <div className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-xl p-3 sm:p-4 w-full max-w-sm mx-auto">
        
        {/* Header */}
        <div className="text-center mb-3">
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg">
            <Droplets className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white mb-1">Daily Water</h2>
          <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm">Stay hydrated!</p>
        </div>

        {/* Progress Circle */}
        <div className="flex justify-center mb-3">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24">
            <svg className="w-20 h-20 sm:w-24 sm:h-24 transform -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="45"
                stroke="#E5E7EB"
                className="dark:stroke-gray-700"
                strokeWidth="6"
                fill="none"
              />
              <circle
                cx="60"
                cy="60"
                r="45"
                stroke="url(#gradient)"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 45}`}
                strokeDashoffset={`${2 * Math.PI * 45 * (1 - progressPercentage / 100)}`}
                className="transition-all duration-500 ease-out"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Waves className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500" />
              <span className="text-base font-bold text-gray-800 dark:text-white">{totalIntake + amountToAdd}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">ml</span>
            </div>
          </div>
        </div>

        {/* Daily Goal */}
        <div className="bg-blue-50 dark:bg-blue-900 rounded-lg p-2 mb-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-gray-700 dark:text-gray-300 font-medium text-xs sm:text-sm">Goal</span>
          </div>
          <span className="text-blue-600 dark:text-blue-400 font-bold text-xs sm:text-sm">{dailyGoal.toLocaleString()}ml</span>
        </div>

        {/* Amount Controls */}
        <div className="flex items-center justify-center space-x-2 mb-3">
          <button
            onClick={handleDecrement}
            className="w-8 h-8 sm:w-9 sm:h-9 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full flex items-center justify-center transition-colors duration-200"
          >
            <Minus className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />
          </button>
          
          <div className="bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl p-2 min-w-[80px] sm:min-w-[90px]">
            <div className="text-center">
              <div className="text-base sm:text-lg font-bold text-white">{amountToAdd}</div>
              <div className="text-blue-100 text-xs">to add</div>
            </div>
          </div>
          
          <button
            onClick={handleIncrement}
            className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 rounded-full flex items-center justify-center transition-colors duration-200"
          >
            <Plus className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
          </button>
        </div>

        {/* Quick Add Options */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {AmountOfWater.map((water) => (
            <div key={water.id}>
              {water.id === 4 ? (
                <div className="space-y-1">
                  <input
                    type="number"
                    value={customAmount || ""}
                    onChange={(e) => setCustomAmount(Number(e.target.value))}
                    placeholder="Custom"
                    className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-transparent text-center text-xs"
                  />
                  <button
                    onClick={() => handleAdd(0)}
                    disabled={customAmount <= 0}
                    className={`w-full rounded-lg p-2 transition-all duration-200 ${
                      customAmount > 0
                        ? 'bg-gradient-to-r from-purple-400 to-pink-400 hover:from-purple-500 hover:to-pink-500 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-sm">{water.icon}</div>
                    <div className="text-xs font-medium">{water.label}</div>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleAdd(water.value)}
                  className="w-full bg-gradient-to-r from-blue-400 to-cyan-400 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg p-2 transition-all duration-200 transform hover:scale-105"
                >
                  <div className="text-sm mb-1">{water.icon}</div>
                  <div className="text-xs font-medium">{water.label}</div>
                  <div className="text-xs opacity-90">+{water.value}ml</div>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Message Display */}
        {message && (
          <div className={`mb-3 p-2 rounded-lg text-center text-xs ${
            message.includes('successfully') 
              ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800' 
              : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'
          }`}>
            {message}
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isLoading || amountToAdd <= 0}
          className={`w-full py-2.5 sm:py-3 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center space-x-2 ${
            isLoading || amountToAdd <= 0
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-xl'
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="text-sm">Save Water Intake</span>
            </>
          )}
        </button>

        {/* Progress Text */}
        <div className="text-center mt-2">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {(totalIntake + amountToAdd) >= dailyGoal 
              ? "🎉 Goal reached!" 
              : `${dailyGoal - (totalIntake + amountToAdd)}ml to go!`
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default Water;