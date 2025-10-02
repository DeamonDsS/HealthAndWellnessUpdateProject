import React, { useState, useEffect } from "react";
import Exercise from "../../pages/dailyTask/exercise";

const Exerciseprogress = () => {
  const [showPopup, setShowPopup] = useState(false);

  return (
    <div className="w-full h-48 bg-white text-black rounded-md flex flex-col p-1.5 m-2">
      <div className="flex m-1 items-start">
        <p>Daily Exercise</p>
      </div>

      <div className="flex flex-row m-1 items-end">
        <button
          className="bg-cyan-700 rounded-sm p-1.5 text-white"
          onClick={() => setShowPopup(true)}
        >
          Enter
        </button>
      </div>

      <div className="flex justify-end h-full m-1 mt-10">
        <div className="bg-gray-200 rounded-full w-full h-8 relative overflow-hidden">
          <div
            className="bg-orange-500 h-full rounded-full transition-all duration-500 ease-in-out"
            style={{ width: `100%` }}
          ></div>
          <span className="absolute inset-0 flex items-center justify-center font-bold text-sm">
             Do it!
          </span>
        </div>
      </div>
       {/* Popup */}
      {showPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-xl w-11/12 max-w-lg relative">
            <button
              className="absolute top-2 right-3 text-black text-xl font-bold"
              onClick={() => setShowPopup(false)}
            >
              x
            </button>
            <Exercise />
          </div>
        </div>
      )}
    </div>
  );
};

export default Exerciseprogress;
