import React, { useState } from 'react';
import { CreateWaterIntakeLog } from '../../../interface/waterintakes';
import { CreateWaterintake } from '../../../services/waterintakes';
import { GetTodayDailyLogByUserId } from '../../../services/dailylogs';
import { useUserID } from '../../../components/pub/decodetoken';
import { format } from 'date-fns';

const AmountOfWater = [
  { id: 1, label: "250 ml", value: 250, icon: "/src/assets/glass-of-water.png" },
  { id: 2, label: "500 ml", value: 500, icon: "/src/assets/mineral-water.png" },
  { id: 3, label: "1,000 ml", value: 1000, icon: "/src/assets/water.png" },
  { id: 4, label: "custom", value: 0, icon: "/src/assets/water-4.png" },
];

const Water = () => {
  const [waterAmount, setWaterAmount] = useState(0);

  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return;
  }
  const numericId = parseInt(userId);

  const handleAdd = (value: number) => {
    setWaterAmount((prev) => prev + value);
  };

  const handleIncrement = () => {
    setWaterAmount((prev) => prev + 1);
  };

  const handleDecrement = () => {
    if (waterAmount > 0) setWaterAmount((prev) => prev - 1);
  };

  const handleSave = async () => {
    if (waterAmount <= 0) {
      alert("Please add some water before saving.");
      return;
    }

    try {
      const dailylog = await GetTodayDailyLogByUserId(numericId);
      const payload = {
        amount: waterAmount,
        dailylog_id: dailylog.data.dailylog_id,
        time_logged: format(new Date(), "dd-MM-yyyy HH:mm"),
      };

      const response = await CreateWaterintake(payload);
      // console.log("Water intake saved:", response);
      alert("Water intake saved successfully!");
      setWaterAmount(0);
    } catch (error) {
      console.error("Failed to save water intake:", error);
      alert("Failed to save water intake.");
    }
  };

  return (
    <div className='bg-gray-200 w-full sm:w-auto min-w-72 min-h-screen flex flex-col justify-evenly p-4 sm:p-6 rounded-md'>
      <p className='text-center font-semibold text-lg text-black'>จำนวนน้ำที่ดื่มของวันนี้</p>

      <div className='flex justify-center items-center my-4'>
        <img
          src="/src/assets/3-glasses.png"
          alt="Base water"
          className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
        />
      </div>

      <div className='text-center text-sm mb-4 text-black'>
        <p>Daily Goal: <strong>2,500 ml</strong></p>
      </div>

      <div className='flex justify-center items-center gap-4 mb-6'>
        <button
          onClick={handleDecrement}
          className='bg-white border border-gray-400 px-4 py-2 rounded text-lg text-gray-800'
        >
          −
        </button>
        <input
          type='number'
          value={waterAmount}
          readOnly
          className='w-full max-w-[12rem] h-14 text-center text-xl text-gray-400 font-bold bg-white rounded border border-gray-300'
        />
        <button
          onClick={handleIncrement}
          className='bg-white border border-gray-400 px-4 py-2 rounded text-lg text-gray-800'
        >
          +
        </button>
      </div>

      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 justify-items-center mb-6'>
        {AmountOfWater.map((water) => (
          <div
            key={water.id}
            onClick={() => handleAdd(water.value || 0)}
            className="flex flex-col items-center w-full max-w-[6rem] bg-blue-100 hover:bg-blue-200 rounded-lg p-3 shadow cursor-pointer transition-all"
            title={water.label}
          >
            <img src={water.icon} alt={water.label} className="w-10 h-10 mb-1" />
            <div className="text-sm font-medium text-gray-700 text-center">{water.label}</div>
            <div className="text-blue-500 text-lg font-bold">+</div>
          </div>
        ))}
      </div>

      <div className='flex justify-center'>
        <button
          onClick={handleSave}
          className='w-full sm:w-auto bg-green-400 hover:bg-green-500 text-white font-semibold px-6 py-3 rounded-md text-lg shadow'
        >
          SAVE
        </button>
      </div>
    </div>
  );
};

export default Water;
