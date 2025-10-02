// src/pages/settings/CustomWaterGoalPage.tsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWaterGoal } from './WaterGoalContext';
import { Droplets, Save, CheckCircle, Loader, RotateCcw } from 'lucide-react';
import Navbar from '../../components/pub/navbar'; // ปรับ path

const CustomWaterGoalPage: React.FC = () => {
  const navigate = useNavigate();
  const { dailyGoal, setCustomGoal, resetCustomGoal } = useWaterGoal();
  
  // State สำหรับเก็บค่าใน input field (หน่วยเป็น ml)
  const [inputValue, setInputValue] = useState<number>(dailyGoal);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false); // State สำหรับสถานะรีเซ็ต
  const [error, setError] = useState<string | null>(null); // State สำหรับจัดการข้อผิดพลาด (แทนที่ alert)

  const handleSave = () => {
    if (inputValue > 0) {
      setCustomGoal(inputValue); // เรียกฟังก์ชันจาก Context เพื่อบันทึกค่า
      setIsSaved(true);
      // ทำให้ข้อความ "Saved" แสดงอยู่ 2 วินาทีก่อนจะกลับไปหน้าเดิม
      setTimeout(() => {
        navigate(-1); // กลับไปหน้าก่อนหน้า
      }, 2000);
    } else {
      setError("Please enter a valid amount greater than 0.");
    }
  };

  // <-- ฟังก์ชันสำหรับจัดการการรีเซ็ต -->
  const handleReset = () => {
    setIsResetting(true);
    resetCustomGoal(); // เรียกฟังก์ชันจาก context
    // หน่วงเวลาเล็กน้อยเพื่อให้ user เห็น feedback ก่อนกลับ
    setTimeout(() => {
      setIsResetting(false);
      navigate(-1);
    }, 1500);
  };

  return (
    // Applied Dark Mode: bg-slate-50 -> dark:bg-gray-900
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 font-sans transition-colors">
      <Navbar />
      <div className="max-w-2xl mx-auto p-6 mt-8">
        {/* Applied Dark Mode: bg-white, border-gray-100, shadow-lg */}
        <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl dark:shadow-gray-950/50 border border-gray-100 dark:border-gray-700">
          
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Droplets className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              {/* Applied Dark Mode: text-gray-900 */}
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Set Your Daily Water Goal</h1>
              {/* Applied Dark Mode: text-gray-600 */}
              <p className="text-gray-600 dark:text-gray-400">Manually set your hydration target.</p>
            </div>
          </div>

          {/* Error Message Display */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg dark:bg-red-900/30 dark:border-red-600 dark:text-red-300" role="alert">
              <p className="text-sm font-medium flex items-center">
                <span className="font-extrabold mr-2">Error:</span> {error}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <label htmlFor="water-goal-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Your daily goal in milliliters (ml)
            </label>
            <div className="relative">
              <input
                type="number"
                id="water-goal-input"
                // Applied Dark Mode: input background, border, focus ring/border, text color
                className="w-full px-4 py-3 text-lg border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400 dark:bg-gray-700 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 transition-colors"
                value={inputValue}
                onChange={(e) => setInputValue(parseInt(e.target.value, 10) || 0)}
                placeholder="e.g., 2500"
                disabled={isSaved || isResetting}
              />
              {/* Applied Dark Mode: text-gray-500 */}
              <span className="absolute inset-y-0 right-4 flex items-center text-gray-500 dark:text-gray-400">ml</span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Equivalent to: <span className="font-semibold text-gray-700 dark:text-gray-200">{(inputValue / 1000).toFixed(2)} liters</span>
            </p>
          </div>

          {/* <-- Action Buttons --> */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* ปุ่ม Reset */}
            <button
              onClick={handleReset}
              // Applied Dark Mode: Reset button colors
              className="inline-flex items-center justify-center w-full sm:w-auto px-6 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors shadow-md dark:shadow-black/20"
              disabled={isSaved || isResetting}
            >
              {isResetting ? (
                <>
                  <Loader className="w-5 h-5 mr-2 animate-spin" />
                  Resetting...
                </>
              ) : (
                <>
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Reset to Default
                </>
              )}
            </button>
            
            {/* กลุ่มปุ่ม Cancel และ Save */}
            <div className="flex items-center justify-end gap-4 w-full sm:w-auto">
              <button
                onClick={() => navigate(-1)}
                // Applied Dark Mode: Cancel button colors
                className="px-6 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                disabled={isSaved || isResetting}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className={`inline-flex items-center justify-center px-6 py-2 text-sm font-medium text-white rounded-lg shadow-md transition-colors ${
                  isSaved
                    ? 'bg-green-500 hover:bg-green-600'
                    : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-blue-400'
                } disabled:opacity-50`}
                disabled={isSaved || isResetting || inputValue === dailyGoal}
              >
                {isSaved ? (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    Save Goal
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CustomWaterGoalPage;
