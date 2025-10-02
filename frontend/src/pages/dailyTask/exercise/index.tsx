import React, { useState, useEffect } from "react";
import { GetCardioExerciseTypes } from "../../../services/cardioexercises";
import { GetStrengthExerciseTypes } from "../../../services/strengthexercises";
import { GetTodayDailyLogByUserId } from "../../../services/dailylogs";
import { CreateCardioExercise } from "../../../services/cardioexercises";
import { CreateStrengthExercise } from "../../../services/strengthexercises";
import { CreateCardioExercise as CardioPayload, CreateStrengthExercise as StrengthPayload } from "../../../interface/exercise";
import { useUserID } from "../../../components/pub/decodetoken";
import { Heart, Dumbbell, Clock, Zap, Target, Weight, RotateCcw, Save, ArrowLeft, ArrowRight } from 'lucide-react';

const ExerciseType = [
  { id: 1, name: "Cardio", icon: Heart, color: "from-red-400 to-pink-500", bgColor: "bg-red-50", hoverColor: "hover:bg-red-100" },
  { id: 2, name: "Strength", icon: Dumbbell, color: "from-blue-400 to-indigo-500", bgColor: "bg-blue-50", hoverColor: "hover:bg-blue-100" },
];

// Exercise images from Pexels (Note: Image URLs remain the same)
const exerciseImages = {
  cardio: {
    running: "https://images.pexels.com/photos/2402235/pexels-photo-2402235.jpeg?auto=compress&cs=tinysrgb&w=600",
    cycling: "https://images.pexels.com/photos/1562019/pexels-photo-1562019.jpeg?auto=compress&cs=tinysrgb&w=600",
    swimming: "https://images.pexels.com/photos/1263349/pexels-photo-1263349.jpeg?auto=compress&cs=tinysrgb&w=600",
    walking: "https://images.pexels.com/photos/1556691/pexels-photo-1556691.jpeg?auto=compress&cs=tinysrgb&w=600",
    default: "https://images.pexels.com/photos/841130/pexels-photo-841130.jpeg?auto=compress&cs=tinysrgb&w=600"
  },
  strength: {
    weightlifting: "https://images.pexels.com/photos/1229356/pexels-photo-1229356.jpeg?auto=compress&cs=tinysrgb&w=600",
    dumbbells: "https://images.pexels.com/photos/791763/pexels-photo-791763.jpeg?auto=compress&cs=tinysrgb&w=600",
    barbell: "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=600",
    gym: "https://images.pexels.com/photos/1954524/pexels-photo-1954524.jpeg?auto=compress&cs=tinysrgb&w=600",
    default: "https://images.pexels.com/photos/703016/pexels-photo-703016.jpeg?auto=compress&cs=tinysrgb&w=600"
  }
};

const Exercise = () => {
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<number | null>(null);
  const [exerciseList, setExerciseList] = useState<any[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<number | null>(null);
  const [cardioData, setCardioData] = useState<CardioPayload>({ duration_min: undefined, calories: 0 });
  const [strengthData, setStrengthData] = useState<StrengthPayload>({ sets: 0, reps: 0, weight_kg: 0 });
  const [caloriePerMin, setCaloriePerMin] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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
    setIsLoading(true);
    setMessage(null);
    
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

        await CreateCardioExercise(payload);
        setMessage("Cardio exercise saved successfully! 🎉");
      } else if (selectedType === 2 && selectedExercise) {
        // Strength
        const payload: StrengthPayload = {
          sets: Number(strengthData.sets),
          reps: Number(strengthData.reps),
          weight_kg: Number(strengthData.weight_kg),
          dailylog_id: dailylog_id,
          strength_exercise_type_id: selectedExercise,
        };

        await CreateStrengthExercise(payload);
        
        setMessage("Strength exercise saved successfully! 💪");
      } else {
        throw new Error("Missing exercise type or data.");
      }

      // Reset state after successful save
      setTimeout(() => {
        setStep(1);
        setSelectedType(null);
        setSelectedExercise(null);
        setCardioData({ duration_min: undefined, calories: 0 });
        setStrengthData({ sets: 0, reps: 0, weight_kg: 0 });
        setMessage(null);
      }, 2000);

    } catch (error) {
      console.error("Failed to save exercise:", error);
      setMessage("Failed to save exercise. Please try again. ❌");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedType(null);
    setSelectedExercise(null);
    setExerciseList([]);
    setStep(1);
    setMessage(null);
  };

  useEffect(() => {
    if (step === 2 && selectedType !== null) {
      const fetchExercises = async () => {
        setIsLoading(true);
        try {
          const res = selectedType === 1
            ? await GetCardioExerciseTypes()
            : await GetStrengthExerciseTypes();
          setExerciseList(res.data || []);
        } catch (error) {
          console.error("Failed to fetch exercises:", error);
          setMessage("Failed to load exercises. Please try again.");
        } finally {
          setIsLoading(false);
        }
      };
      fetchExercises();
    }
  }, [step, selectedType]);

  const selectedTypeData = ExerciseType.find(e => e.id === selectedType);
  const selectedExerciseData = exerciseList.find(e => e.ID === selectedExercise);

  // Check if all strength inputs are valid for button enabling
  const isStrengthValid = selectedType === 2 && strengthData.sets > 0 && strengthData.reps > 0 && strengthData.weight_kg >= 0;
  // Check if cardio duration is valid for button enabling
  const isCardioValid = selectedType === 1 && (cardioData.duration_min ?? 0) > 0;
  // Overall validation for step 3 save button
  const isFormValid = selectedType === 1 ? isCardioValid : isStrengthValid;


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-lg rounded-2xl shadow-xl dark:shadow-2xl dark:shadow-gray-700/50 p-8 min-h-[600px] flex flex-col transition-colors duration-500">
        
        {/* Progress Indicator */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((s) => (
              <React.Fragment key={s}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                  step === s 
                    ? 'bg-blue-500 text-white shadow-lg scale-110' 
                    : step > s 
                      ? 'bg-green-500 text-white' 
                      : 'bg-gray-200 text-gray-500 dark:bg-gray-600 dark:text-gray-200'
                }`}>
                  {s}
                </div>
                {s < 3 && (
                  <div className={`w-8 h-1 rounded transition-all duration-300 ${
                    step > s ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-600'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Message Display */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg text-center font-medium ${
            message.includes('successfully') 
              ? 'bg-green-100 text-green-800 border border-green-200 dark:bg-green-800 dark:text-green-100 dark:border-green-700' 
              : 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-800 dark:text-red-100 dark:border-red-700'
          }`}>
            {message}
          </div>
        )}

          {/* STEP 1: Exercise Type Selection */}
        {step === 1 && (
          <div className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-2">Choose Exercise Type</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">Select the type of workout you want to track</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {ExerciseType.map((exercise) => {
                const IconComponent = exercise.icon;
                const typeImage = exercise.id === 1 ? exerciseImages.cardio.default : exerciseImages.strength.default;
                
                return (
                  <div
                    key={exercise.id}
                    onClick={() => handleNextStep(exercise.id)}
                    className="bg-white dark:bg-gray-700 rounded-xl shadow-lg hover:shadow-xl dark:shadow-gray-700/30 dark:hover:shadow-gray-600/50 cursor-pointer transition-all duration-300 hover:scale-105 overflow-hidden border border-transparent dark:border-gray-600"
                  >
                    <div className="h-32 overflow-hidden">
                      <img 
                        src={typeImage} 
                        alt={exercise.name}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                      />
                    </div>
                    <div className="p-6">
                      <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${exercise.color} flex items-center justify-center mx-auto mb-3`}>
                        <IconComponent className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">{exercise.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {exercise.id === 1 ? 'Track cardio activities' : 'Track strength training'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* STEP 2: Exercise Selection */}
        {step === 2 && (
          <div className="flex-1 flex flex-col">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Select Exercise</h2>
              <div className="flex items-center justify-center space-x-2">
                <span className="text-gray-600 dark:text-gray-400">You chose:</span>
                <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${selectedTypeData?.color} text-white font-semibold`}>
                  {selectedTypeData?.name}
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col space-y-6">
              <div className="relative">
                <select
                  value={selectedExercise ?? ""}
                  onChange={(e) => {
                    const selectedId = Number(e.target.value);
                    setSelectedExercise(selectedId);
                    
                    const selectedItem = exerciseList.find((item) => item.ID === selectedId);
                    if (selectedType === 1 && selectedItem?.calorie_per_min) {
                      setCaloriePerMin(selectedItem.calorie_per_min);
                    } else {
                      setCaloriePerMin(0);
                    }
                  }}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors duration-200 text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 dark:border-gray-600"
                  disabled={isLoading}
                >
                  <option value="" disabled>
                    {isLoading ? "Loading exercises..." : "-- Select an exercise --"}
                  </option>
                  {exerciseList.map((item) => (
                    <option 
                      key={item.ID} 
                      value={item.ID}
                      className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                      {item.Name}
                    </option>
                  ))}
                </select>
                <Target className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              </div>

              <div className="flex justify-between items-center mt-auto">
                <button
                  onClick={handleBack}
                  className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors duration-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  onClick={() => selectedExercise && setStep(3)}
                  disabled={!selectedExercise || isLoading}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                    selectedExercise && !isLoading
                      ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg hover:shadow-xl'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400'
                  }`}
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* STEP 3: Exercise Details */}
        {step === 3 && (
          <div className="flex-1 flex flex-col">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Exercise Details</h2>
              
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 space-y-2 border border-gray-100 dark:border-gray-600">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Type:</span>
                  <span className="font-semibold text-gray-800 dark:text-white">{selectedTypeData?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Exercise:</span>
                  <span className="font-semibold text-gray-800 dark:text-white">{selectedExerciseData?.Name || "Unknown"}</span>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6">
              {/* Cardio Input Section */}
              {selectedType === 1 && (
                <div className="space-y-4">
                  <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Duration (minutes)
                    </label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        value={cardioData.duration_min || ""}
                        onChange={(e) => {
                          const duration = e.target.value;
                          const calories = caloriePerMin * parseFloat(duration || "0");
                          setCardioData({
                            ...cardioData,
                            duration_min: Number(duration),
                            calories: calories,
                          });
                        }}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors duration-200 dark:bg-gray-700 dark:border-gray-600 dark:text-white placeholder-gray-400"
                        placeholder="Enter duration"
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Calories Burned (auto-calculated)
                    </label>
                    <div className="relative">
                      <Zap className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={cardioData.calories.toFixed(1)}
                        readOnly
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-600 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Strength Input Section */}
              {selectedType === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="relative">
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Sets
                      </label>
                      <input
                        type="number"
                        value={strengthData.sets || ""}
                        onChange={(e) =>
                          setStrengthData({ ...strengthData, sets: Number(e.target.value) })
                        }
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors duration-200 dark:bg-gray-700 dark:border-gray-600 dark:text-white placeholder-gray-400"
                        placeholder="0"
                      />
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Reps
                      </label>
                      <input
                        type="number"
                        value={strengthData.reps || ""}
                        onChange={(e) =>
                          setStrengthData({ ...strengthData, reps: Number(e.target.value) })
                        }
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors duration-200 dark:bg-gray-700 dark:border-gray-600 dark:text-white placeholder-gray-400"
                        placeholder="0"
                      />
                    </div>

                    <div className="relative">
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Weight (kg)
                      </label>
                      <div className="relative">
                        <Weight className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="number"
                          value={strengthData.weight_kg || ""}
                          onChange={(e) =>
                            setStrengthData({ ...strengthData, weight_kg: Number(e.target.value) })
                          }
                          className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors duration-200 dark:bg-gray-700 dark:border-gray-600 dark:text-white placeholder-gray-400"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center mt-8">
              <button
                onClick={() => setStep(2)}
                className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                onClick={handleSave}
                disabled={isLoading || !isFormValid} // Disable if loading OR form is invalid
                className={`flex items-center space-x-2 px-8 py-3 rounded-xl font-semibold transition-all duration-200 ${
                  isLoading || !isFormValid
                    ? 'bg-gray-400 text-white cursor-not-allowed dark:bg-gray-600 dark:text-gray-400'
                    : 'bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl'
                }`}
              >
                {isLoading ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Exercise</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Exercise;