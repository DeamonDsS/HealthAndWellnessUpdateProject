// src/pages/settings/CustomWaterGoalPage.tsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWaterGoal } from '../WaterGoalContext';
import { Droplets, Save, CheckCircle, Loader, RotateCcw } from 'lucide-react';
import Navbar from '../../pub/navbar';

const CustomWaterGoalPage: React.FC = () => {
  const navigate = useNavigate();
  const { dailyGoal, setCustomGoal, resetCustomGoal } = useWaterGoal();
  
  // State สำหรับเก็บค่าใน input field (หน่วยเป็น ml)
  const [inputValue, setInputValue] = useState<number>(dailyGoal);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false); // State สำหรับสถานะรีเซ็ต

  const handleSave = () => {
    if (inputValue > 0) {
      setCustomGoal(inputValue); // เรียกฟังก์ชันจาก Context เพื่อบันทึกค่า
      setIsSaved(true);
      // ทำให้ข้อความ "Saved" แสดงอยู่ 2 วินาทีก่อนจะกลับไปหน้าเดิม
      setTimeout(() => {
        navigate(-1); // กลับไปหน้าก่อนหน้า
      }, 2000);
    } else {
      alert("Please enter a valid amount greater than 0.");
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
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-2xl mx-auto p-6 mt-8">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
          
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-blue-100 rounded-full">
              <Droplets className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Set Your Daily Water Goal</h1>
              <p className="text-gray-600">Manually set your hydration target.</p>
            </div>
          </div>

          <div className="space-y-4">
            <label htmlFor="water-goal-input" className="block text-sm font-medium text-gray-700">
              Your daily goal in milliliters (ml)
            </label>
            <div className="relative">
              <input
                type="number"
                id="water-goal-input"
                className="w-full px-4 py-3 text-lg border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500"
                value={inputValue}
                onChange={(e) => setInputValue(parseInt(e.target.value, 10) || 0)}
                placeholder="e.g., 2500"
                disabled={isSaved || isResetting}
              />
              <span className="absolute inset-y-0 right-4 flex items-center text-gray-500">ml</span>
            </div>
            <p className="text-sm text-gray-500">
              Equivalent to: <span className="font-semibold">{(inputValue / 1000).toFixed(2)} liters</span>
            </p>
          </div>

          {/* <-- ส่วนของปุ่มที่อัปเดตแล้ว --> */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* ปุ่ม Reset */}
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center w-full sm:w-auto px-6 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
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
                className="px-6 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100"
                disabled={isSaved || isResetting}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className={`inline-flex items-center justify-center px-6 py-2 text-sm font-medium text-white rounded-lg shadow-sm transition-colors ${
                  isSaved
                    ? 'bg-green-500'
                    : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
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
