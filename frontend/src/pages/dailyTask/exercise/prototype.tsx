import React, { useState, useEffect } from "react";
import { GetCardioExerciseTypes } from "../../../services/cardioexercises";
import { GetStrengthExerciseTypes } from "../../../services/strengthexercises";
import { GetTodayDailyLogByUserId } from "../../../services/dailylogs";
import { CreateCardioExercise } from "../../../services/cardioexercises";
import { CreateStrengthExercise } from "../../../services/strengthexercises";
import { CreateCardioExercise as CardioPayload, CreateStrengthExercise as StrengthPayload } from "../../../interface/exercise";
import { useUserID } from "../../../components/pub/decodetoken";

const ExerciseType = [
  { id: 1, name: "Cardio", icon: "/src/assets/exercise_cardio.png" },
  { id: 2, name: "Strength", icon: "/src/assets/exercise_weight.png" },
];

const Exercise = () => {
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<number | null>(null);
  const [exerciseList, setExerciseList] = useState<any[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<number | null>(null);
  //  const [cardioData, setCardioData] = useState({ duration: "", distance: "", calories: "" });
  const [cardioData, setCardioData] = useState<CardioPayload>({ duration_min: undefined, calories: 0 });
  const [strengthData, setStrengthData] = useState<StrengthPayload>({ sets: 0, reps: 0, weight_kg: 0 });
  const [caloriePerMin, setCaloriePerMin] = useState<number>(0);

  const userId = useUserID() ?? "0";
      if (!userId) {
      alert("User ID is missing.");
      return;
      }
  const numericId = parseInt(userId);

  const handleNextStep = (typeId: number) => {
    setSelectedType(typeId);
    setStep(2);
  };

  const handleSave = async () => {
  try {
    const dailylog = await GetTodayDailyLogByUserId(numericId);
    const dailylog_id = dailylog.data.dailylog_id;

    if (!dailylog_id) throw new Error("Missing DailyLog ID");

    if (selectedType === 1 && selectedExercise) {
      // Cardio
      const payload: CardioPayload = {
        duration_min: Number(cardioData.duration_min),
        calories: cardioData.calories,
        dailylog_id: dailylog_id,
        cardio_exercise_type_id: selectedExercise,
      };

      const response = await CreateCardioExercise(payload);
      console.log("Cardioexercise saved:", response);
      alert("Cardioexercise saved successfully!");
    } else if (selectedType === 2 && selectedExercise) {
      // Strength
      const payload: StrengthPayload = {
        sets: Number(strengthData.sets),
        reps: Number(strengthData.reps),
        weight_kg: Number(strengthData.weight_kg),
        dailylog_id: dailylog_id,
        strength_exercise_type_id: selectedExercise,
      };

      const response = await CreateStrengthExercise(payload);
      console.log("Strength exercise saved:", response);
      alert("Strength exercise saved successfully!");
    } else {
      alert("Missing exercise type or data.");
    }

    // Reset state if needed
    setStep(1);
    setSelectedType(null);
    setSelectedExercise(null);
    setCardioData({ duration_min: undefined, calories: 0 });
    setStrengthData({ sets: 0, reps: 0, weight_kg: 0 });
  } catch (error) {
    console.error("Failed to save exercise:", error);
    alert("Failed to save exercise.");
  }
};


  const handleBack = () => {
    setSelectedType(null);
    setSelectedExercise(null);
    setExerciseList([]);
    setStep(1);
  };

  useEffect(() => {
    if (step === 2 && selectedType !== null) {
      const fetchExercises = async () => {
        const res =
          selectedType === 1
            ? await GetCardioExerciseTypes()
            : await GetStrengthExerciseTypes();
        setExerciseList(res.data || []);
      };
      fetchExercises();
      
    }
  }, [step, selectedType]);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-b from-red-200 to-red-300 px-4">
      <div className="bg-white w-full max-w-md rounded-xl shadow-lg p-6 flex flex-col justify-between min-h-[500px]">
        {/* STEP 1 */}
        {step === 1 && (
          <>
            <h2 className="text-xl font-bold text-center mb-6 text-black">
              เลือกประเภทการออกกำลังกาย
            </h2>
            <div className="flex justify-center">
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-4 mb-6"> 
                {ExerciseType.map((exercise) => (
                  <div
                    key={exercise.id}
                    onClick={() => handleNextStep(exercise.id)}
                    className="flex flex-col items-center justify-center bg-blue-100 hover:bg-blue-200 rounded-lg p-3 shadow cursor-pointer transition-all"
                  >
                    <img
                      src={exercise.icon}
                      alt={exercise.name}
                      className="w-10 h-10 mb-1"
                    />
                    <div className="text-sm font-medium text-gray-700 text-center">
                      {exercise.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <>
            <h2 className="text-lg font-bold text-center mb-4 text-black">
              คุณเลือก:{" "}
              <span className="text-blue-600">
                {ExerciseType.find((e) => e.id === selectedType)?.name}
              </span>
            </h2>

            <div className="flex flex-col items-center space-y-4">
              <select
                value={selectedExercise ?? ""}
                onChange={(e) => {
                const selectedId = Number(e.target.value);
                setSelectedExercise(selectedId);
                console.log("Show me", selectedId)

              // Get selected exercise object
              const selectedItem = exerciseList.find((item) => item.ID === selectedId);

            // If Cardio, store caloriePerMin
              if (selectedType === 1 && selectedItem?.calorie_per_min) {
                setCaloriePerMin(selectedItem.calorie_per_min);
              } else {
                setCaloriePerMin(0); // Clear if Strength or no data
                }
              }}
                className="p-2 border rounded-md w-full max-w-x text-gray-500"
              >
                <option value="" disabled>
                  -- เลือกท่าออกกำลังกาย --
                </option>
                {exerciseList.map((item) => (
                  <option key={item.ID} value={item.ID}>
                    {item.Name}
                  </option>
                ))}
              </select>

              <div className="flex space-x-4">
                <button
                  onClick={handleBack}
                  className="text-blue-700 hover:underline"
                >
                ◀ กลับ
                </button>

                <button
                  onClick={() => selectedExercise && setStep(3)}
                  className={`text-white px-4 py-2 rounded-md transition ${
                  selectedExercise
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-gray-400 cursor-not-allowed"
                  }`}
                disabled={!selectedExercise}
                  >
                ถัดไป ▶
                </button>
              </div>
            </div>
          </>
        )}

        {/* STEP 3 */}
        {step === 3 && (
      <>
    <h2 className="text-lg font-bold text-center mb-4 text-black">
      เพิ่มข้อมูลการออกกำลังกาย
    </h2>

    <div className="text-gray-800 space-y-4">
      <div>
        <p className="font-semibold">ประเภท:</p>
        <p>{ExerciseType.find((e) => e.id === selectedType)?.name}</p>
      </div>

      <div>
        <p className="font-semibold">ท่าที่เลือก:</p>
        <p>
          {exerciseList.find((e) => e.ID === selectedExercise)?.Name ||
            "ไม่พบข้อมูล"}
        </p>
      </div>

      {/* Cardio Input Section */}
      {selectedType === 1 && (
        
        <div className="space-y-3">
          <label className="block">
            เวลา (นาที):
            <input
                type="number"
                value={cardioData.duration_min}
                onChange={(e) => {
                const duration = e.target.value;
                const calories = caloriePerMin * parseFloat(duration || "0");
                setCardioData({
                ...cardioData,
                duration_min: Number(duration),
                calories: calories,
                  });
                }}
                className="w-full border p-2 rounded mt-1"
             />

          <label className="block">
            แคลอรี่ที่ใช้ (คำนวณอัตโนมัติ):
            <input
              type="text"
              value={cardioData.calories}
              readOnly
              className="w-full border p-2 rounded mt-1 bg-gray-100 text-gray-600"
            />
          </label>
          </label>
          {/* <label className="block">
            ระยะทาง (กิโลเมตร):
            <input
              type="number"
              value={cardioData.distance}
              onChange={(e) =>
                setCardioData({ ...cardioData, distance: e.target.value })
              }
              className="w-full border p-2 rounded mt-1"
            />
          </label> */}
        </div>
      )}

      {/* Strength Input Section */}
      {selectedType === 2 && (
  <div className="space-y-3">
    <label className="block">
      เซต (Sets):
      <input
        type="number"
        value={strengthData.sets ?? ""}
        onChange={(e) =>
          setStrengthData({ ...strengthData, sets: Number(e.target.value) })
        }
        className="w-full border p-2 rounded mt-1"
      />
    </label>
    <label className="block">
      ครั้ง (Reps):
      <input
        type="number"
        value={strengthData.reps ?? ""}
        onChange={(e) =>
          setStrengthData({ ...strengthData, reps: Number(e.target.value) })
        }
        className="w-full border p-2 rounded mt-1"
      />
    </label>
    <label className="block">
      น้ำหนัก (Kg):
      <input
        type="number"
        value={strengthData.weight_kg ?? ""}
        onChange={(e) =>
          setStrengthData({ ...strengthData, weight_kg: Number(e.target.value) })
        }
        className="w-full border p-2 rounded mt-1"
      />
    </label>
  </div>
)}
    </div>

    <div className="flex justify-between mt-6">
      <button
        onClick={() => setStep(2)}
        className="text-blue-700 hover:underline"
      >
        ◀ กลับ
      </button>

      <button
        onClick={handleSave}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        บันทึก
      </button>
    </div>
  </>
)}

        {/* Pagination */}
        <div className="flex justify-center mt-6">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={`w-3 h-3 mx-1 rounded-full ${
                step === s ? "bg-blue-500" : "bg-gray-400"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Exercise;
