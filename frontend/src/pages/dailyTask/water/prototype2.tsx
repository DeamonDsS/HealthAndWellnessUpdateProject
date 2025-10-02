import React, { useState } from 'react';
import { CreateWaterintake } from '../../../services/waterintakes';
import { GetTodayDailyLogByUserId } from '../../../services/dailylogs';
import { useUserID } from '../../../components/pub/decodetoken';
import { format } from 'date-fns';
import { Droplets, Plus, Minus, Save, Target, Waves } from 'lucide-react';

const AmountOfWater = [
  { id: 1, label: "250 ml", value: 250, icon: "🥤" },
  { id: 2, label: "500 ml", value: 500, icon: "🍶" },
  { id: 3, label: "1,000 ml", value: 1000, icon: "💧" },
  { id: 4, label: "Custom", value: 0, icon: "⚡" },
];

const Water = () => {
  const [waterAmount, setWaterAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [customAmount, setCustomAmount] = useState<number>(0);

  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return;
  }
  const numericId = parseInt(userId);

  const dailyGoal = 2500;
  const progressPercentage = Math.min((waterAmount / dailyGoal) * 100, 100);

  const handleAdd = (value: number) => {
    if (value === 0) {
      // Custom amount
      if (customAmount > 0) {
        setWaterAmount((prev) => prev + customAmount);
        setCustomAmount(0);
      }
    } else {
      setWaterAmount((prev) => prev + value);
    }
  };

  const handleIncrement = () => {
    setWaterAmount((prev) => prev + 50);
  };

  const handleDecrement = () => {
    if (waterAmount >= 50) setWaterAmount((prev) => prev - 50);
  };

  const handleSave = async () => {
    if (waterAmount <= 0) {
      setMessage("Please add some water before saving! 💧");
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const dailylog = await GetTodayDailyLogByUserId(numericId);
      const payload = {
        amount: waterAmount,
        dailylog_id: dailylog.data.dailylog_id,
        time_logged: format(new Date(), "dd-MM-yyyy HH:mm"),
      };

      const response = await CreateWaterintake(payload);
      console.log("Water intake saved:", response);
      setMessage("Water intake saved successfully! 🎉");
      setWaterAmount(0);
    } catch (error) {
      console.error("Failed to save water intake:", error);
      setMessage("Failed to save water intake. Please try again. ❌");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-md min-h-[700px] flex flex-col">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Droplets className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Water Intake</h2>
          <p className="text-gray-600">Stay hydrated, stay healthy!</p>
        </div>

        {/* Progress Circle */}
        <div className="flex justify-center mb-8">
          <div className="relative w-32 h-32">
            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke="#E5E7EB"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke="url(#gradient)"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - progressPercentage / 100)}`}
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
              <Waves className="w-6 h-6 text-blue-500 mb-1" />
              <span className="text-lg font-bold text-gray-800">{waterAmount}</span>
              <span className="text-xs text-gray-500">ml</span>
            </div>
          </div>
        </div>

        {/* Daily Goal */}
        <div className="bg-blue-50 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Target className="w-5 h-5 text-blue-600" />
            <span className="text-gray-700 font-medium">Daily Goal</span>
          </div>
          <span className="text-blue-600 font-bold">{dailyGoal.toLocaleString()} ml</span>
        </div>

        {/* Amount Controls */}
        <div className="flex items-center justify-center space-x-4 mb-6">
          <button
            onClick={handleDecrement}
            className="w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 shadow-md"
          >
            <Minus className="w-5 h-5 text-gray-600" />
          </button>
          
          <div className="bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl p-4 min-w-[120px]">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{waterAmount}</div>
              <div className="text-blue-100 text-sm">ml today</div>
            </div>
          </div>
          
          <button
            onClick={handleIncrement}
            className="w-12 h-12 bg-blue-500 hover:bg-blue-600 rounded-full flex items-center justify-center transition-colors duration-200 shadow-md"
          >
            <Plus className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Quick Add Options */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {AmountOfWater.map((water) => (
            <div key={water.id} className="space-y-2">
              {water.id === 4 ? (
                <div className="space-y-2">
                  <input
                    type="number"
                    value={customAmount || ""}
                    onChange={(e) => setCustomAmount(Number(e.target.value))}
                    placeholder="Custom ml"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center"
                  />
                  <button
                    onClick={() => handleAdd(0)}
                    disabled={customAmount <= 0}
                    className={`w-full rounded-xl p-4 transition-all duration-200 ${
                      customAmount > 0
                        ? 'bg-gradient-to-r from-purple-400 to-pink-400 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg hover:shadow-xl'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-2xl mb-1">{water.icon}</div>
                    <div className="text-sm font-medium">{water.label}</div>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleAdd(water.value)}
                  className="w-full bg-gradient-to-r from-blue-400 to-cyan-400 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl p-4 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                >
                  <div className="text-2xl mb-1">{water.icon}</div>
                  <div className="text-sm font-medium">{water.label}</div>
                  <div className="text-xs opacity-90">+{water.value}ml</div>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Message Display */}
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-center text-sm ${
            message.includes('successfully') 
              ? 'bg-green-100 text-green-800 border border-green-200' 
              : 'bg-red-100 text-red-800 border border-red-200'
          }`}>
            {message}
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isLoading || waterAmount <= 0}
          className={`w-full py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center justify-center space-x-2 ${
            isLoading || waterAmount <= 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              <span>Save Water Intake</span>
            </>
          )}
        </button>

        {/* Progress Text */}
        <div className="text-center mt-4">
          <p className="text-sm text-gray-600">
            {waterAmount >= dailyGoal 
              ? "🎉 Congratulations! You've reached your daily goal!" 
              : `${dailyGoal - waterAmount}ml more to reach your goal!`
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default Water;