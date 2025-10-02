import React, { useState, useEffect } from 'react';
import { Edit3, Save, X, Activity, Heart, Scale, Ruler, Check } from 'lucide-react';
import { GetLastestHealthstatsByUserId, UpdateHealthstatsById } from '../../services/healthstats';
import { CreateHealthstatsLog } from '../../services/healthstatslog';
import FirstStat from '../../components/healthstats/firstStat';
import { useUserID } from '../../components/pub/decodetoken';
import { useUserName } from '../../components/pub/decodetoken';
import { useProfileUrl } from '../../components/pub/getProfile';

const achievementsData = [
  { id: 1, title: "First Steps", description: "Complete your first lesson", icon: "🏅" },
  { id: 2, title: "7-Day Streak", description: "Practice 7 days in a row", icon: "🔥" },
  { id: 3, title: "Water Drinker", description: "ดื่มน้ำเป็นประจำ", icon: "💦" },
  { id: 4, title: "Good Healthy", description: "Complete all grammar lessons", icon: "❤️‍🩹" },
];

const initialStatistics = [
  { id: 1, label: "Age", value: "25", position: "head", icon: Activity, color: "blue" },
  { id: 2, label: "Weight (kg)", value: "70", position: "torso", icon: Scale, color: "green" },
  { id: 3, label: "Height (cm)", value: "175", position: "full", icon: Ruler, color: "purple" },
  { id: 4, label: "Fat %", value: "15%", position: "abdomen", icon: Activity, color: "orange" },
  { id: 5, label: "BMI", value: "22.9", position: "chest", icon: Heart, color: "red" },
  { id: 6, label: "ความดันสูง", value: "120", position: "heart", icon: Heart, color: "red" },
  { id: 7, label: "ความดันต่ำ", value: "80", position: "heart-low", icon: Heart, color: "red" },
];

interface UserData {
  name: string;
  picture: string;
}

const ProfilePage2 = ({ 
  name = "Jane Doe", 
  picture = "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400" 
}) => {
  const [statistics, setStatistics] = useState(initialStatistics);
  const [editingStatId, setEditingStatId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState(() =>
    Object.fromEntries(initialStatistics.map(stat => [stat.id, stat.value]))
  );

  const rawUserId = useUserID(); 
  const numericUserId = Number(rawUserId);
  const UserName = useUserName();
  const [imageError, setImageError] = useState(false);
  const PicUrl = useProfileUrl();
  const [showFirstStat, setShowFirstStat] = useState(false);
  const [statId, setStatId] = useState<number | null>(null);
  const [userData, setUserData] = useState<UserData>({ name, picture });

  const handleImageError = () => {
    setImageError(true);
  };

  const getInitials = (name: string | undefined) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const getBMIStatus = (bmi: string) => {
    const bmiValue = parseFloat(bmi);
    if (bmiValue < 18.5) return { status: 'Underweight', color: 'text-blue-600', bg: 'bg-blue-100' };
    if (bmiValue < 25) return { status: 'Normal', color: 'text-green-600', bg: 'bg-green-100' };
    if (bmiValue < 30) return { status: 'Overweight', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { status: 'Obese', color: 'text-red-600', bg: 'bg-red-100' };
  };

  const getBloodPressureStatus = (systolic: string, diastolic: string) => {
    const sys = parseInt(systolic);
    const dia = parseInt(diastolic);
    if (sys < 120 && dia < 80) return { status: 'Normal', color: 'text-green-600', bg: 'bg-green-100' };
    if (sys < 130 && dia < 80) return { status: 'Elevated', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    if (sys < 140 || dia < 90) return { status: 'High Stage 1', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { status: 'High Stage 2', color: 'text-red-600', bg: 'bg-red-100' };
  };

  useEffect(() => {
    if (!rawUserId) return;

    const numericUserId = parseInt(rawUserId);
    if (isNaN(numericUserId)) {
      console.error("❌ user_id is not a valid number");
      return;
    }

    const fetchLatestStats = async () => {
      try {
        const res = await GetLastestHealthstatsByUserId(numericUserId);

        if (!res || !res.data) {
          setShowFirstStat(true);
          return;
        }

        const latest = res.data;
        
        setUserData({
          name: latest.User.user_name || name,
          picture: latest.User.avatar_url || picture,
        });
        setStatId(latest.ID);
        
        const weight = parseFloat(latest.weight);
        const heightCm = parseFloat(latest.height);
        let bmi = "-";
        if (weight > 0 && heightCm > 0) {
          const heightM = heightCm / 100;
          bmi = (weight / (heightM * heightM)).toFixed(1);
        }
        
        const updated = [
          { id: 1, label: "อายุ", value: latest.age, position: "head", icon: Activity, color: "blue" },
          { id: 2, label: "น้ำหนัก (kg)", value: latest.weight, position: "torso", icon: Scale, color: "green" },
          { id: 3, label: "ส่วนสูง (cm)", value: latest.height, position: "full", icon: Ruler, color: "purple" },
          { id: 4, label: "Fat %", value: `${latest.body_fat}%`, position: "abdomen", icon: Activity, color: "orange" },
          { id: 5, label: "BMI", value: bmi, position: "chest", icon: Heart, color: "red" },
          { id: 6, label: "ความดันสูง", value: latest.systolic, position: "heart", icon: Heart, color: "red" },
          { id: 7, label: "ความดันต่ำ", value: latest.diastolic, position: "heart-low", icon: Heart, color: "red" },
        ];

        setStatistics(updated);
        setEditValues(Object.fromEntries(updated.map(stat => [stat.id, stat.value])));
      } catch (error) {
        console.error("Error fetching latest health stats:", error);
        setShowFirstStat(true);
      }
    };

    fetchLatestStats();
  }, [rawUserId]);

  const handleChange = (id: number, newValue: string) => {
    setEditValues(prev => ({ ...prev, [id]: newValue }));
  };

  const startEditing = (statId: number) => {
    setEditingStatId(statId);
  };

  const saveIndividualStat = async (statIdToSave: number) => {
    // Update BMI if weight or height changed
    if (statIdToSave === 2 || statIdToSave === 3) {
      const weight = parseFloat(editValues[2]);
      const heightCm = parseFloat(editValues[3]);
      if (weight > 0 && heightCm > 0) {
        const heightM = heightCm / 100;
        const newBmi = (weight / (heightM * heightM)).toFixed(1);
        setEditValues(prev => ({ ...prev, [5]: newBmi }));
        
        // Update BMI in statistics as well
        setStatistics(prev => 
          prev.map(stat => 
            stat.id === 5 ? { ...stat, value: newBmi } : stat
          )
        );
      }
    }

    // Update the specific statistic
    setStatistics(prev => 
      prev.map(stat => 
        stat.id === statIdToSave ? { ...stat, value: editValues[statIdToSave] } : stat
      )
    );

    // Save to database if we have a statId
    if (statId !== null) {
      const payload = {
        age: parseInt(editValues[1]),
        weight: parseFloat(editValues[2]),
        height: parseFloat(editValues[3]),
        body_fat: parseFloat(editValues[4]?.replace('%', '') || '0'),
        systolic: parseInt(editValues[6]),
        diastolic: parseInt(editValues[7]),
      };

      try {
        const updated = await UpdateHealthstatsById(statId, payload);
        const updatedData = updated.data.data;

        const now = new Date();
        const day = String(now.getDate()).padStart(2, "0");
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const year = now.getFullYear();
        const formattedDate = `${day}-${month}-${year}`;

        // Calculate current BMI for the log
        const weight = parseFloat(editValues[2]);
        const heightCm = parseFloat(editValues[3]);
        let bmi = 0;
        if (weight > 0 && heightCm > 0) {
          const heightM = heightCm / 100;
          bmi = parseFloat((weight / (heightM * heightM)).toFixed(1));
        }

        const logPayload = {
          healthstats_id: statId,
          age: payload.age,
          bmi: bmi,
          weight: payload.weight,
          height: payload.height,
          body_fat: payload.body_fat,
          systolic: payload.systolic,
          diastolic: payload.diastolic,
          user_id: updatedData.user_id,
          gender_id: updatedData.gender_id,
          date_recorded: formattedDate,
        };

        await CreateHealthstatsLog(logPayload);
      

      } catch (error) {
        console.error("❌ Failed to update stats or create log:", error);
      }
    }

    setEditingStatId(null);
  };

  const cancelEdit = (statIdToCancel: number) => {
    // Reset the edit value to the original
    const originalStat = statistics.find(stat => stat.id === statIdToCancel);
    if (originalStat) {
      setEditValues(prev => ({ ...prev, [statIdToCancel]: originalStat.value }));
    }
    setEditingStatId(null);
  };

  const CircularDashboard = () => {
    const centerStats = [statistics[4]]; // BMI in center
    const outerStats = statistics.filter(stat => stat.id !== 5); // All others around the circle

    return (
      <div className="relative mx-auto flex items-center justify-center" style={{ width: '400px', height: '400px' }}>
        {/* Center Circle - BMI */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex flex-col items-center justify-center shadow-2xl border-4 border-white">
            <div className="text-center">
              <span className="text-2xl font-bold text-white">{statistics[4].value}</span>
              <div className="text-xs text-blue-100 mt-1">BMI</div>
              {(() => {
                const bmiStatus = getBMIStatus(statistics[4].value);
                return (
                  <div className={`text-xs mt-1 px-2 py-1 rounded-full bg-white bg-opacity-20 text-white`}>
                    {bmiStatus.status}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Outer Circle Stats */}
        {outerStats.map((stat, index) => {
          const angle = (index * 60) - 90; // 6 stats around circle, starting from top
          const radius = 180; // Increased radius for more spacing
          const x = Math.cos((angle * Math.PI) / 180) * radius;
          const y = Math.sin((angle * Math.PI) / 180) * radius;
          
          const Icon = stat.icon;
          const isEditingThis = editingStatId === stat.id;
          let statusInfo = null;
          
          if (stat.id === 6 || stat.id === 7) { // Blood Pressure
            const systolic = statistics.find(s => s.id === 6)?.value || "120";
            const diastolic = statistics.find(s => s.id === 7)?.value || "80";
            statusInfo = getBloodPressureStatus(systolic, diastolic);
          }

          return (
            <div
              key={stat.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 group z-[30]"
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
              }}
            >
              {/* Connecting Line */}
              <div 
                className="absolute w-24 h-0.5 bg-gradient-to-r from-blue-300 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  left: x > 0 ? '-96px' : '0px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  transformOrigin: x > 0 ? 'right' : 'left',
                }}
              ></div>
              
              {/* Stat Card */}
              <div className={`bg-white rounded-xl p-4 shadow-lg border-2 ${isEditingThis ? 'border-blue-500' : 'border-gray-100'} hover:shadow-xl transition-all duration-300 hover:scale-105 min-w-[140px]`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Icon size={16} className={`text-${stat.color}-600`} />
                    <span className="text-sm font-semibold text-gray-800">{stat.label}</span>
                  </div>
                  
                  {!isEditingThis && editingStatId === null && (
                    <button
                      onClick={() => startEditing(stat.id)}
                      className="text-gray-400 hover:text-blue-600 transition-colors duration-200 p-1 hover:bg-blue-50 rounded"
                    >
                      <Edit3 size={12} />
                    </button>
                  )}
                </div>
                
                {isEditingThis ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editValues[stat.id]}
                      onChange={(e) => handleChange(stat.id, e.target.value)}
                      className="text-center text-lg font-bold w-full bg-gray-50 rounded-lg p-2 border-2 border-blue-200 focus:border-blue-500 focus:outline-none"
                      autoFocus
                    />
                    <div className="flex space-x-1">
                      <button
                        onClick={() => saveIndividualStat(stat.id)}
                        className="flex-1 flex items-center justify-center space-x-1 bg-green-600 text-white px-2 py-1 rounded-lg hover:bg-green-700 transition-colors duration-200 text-xs"
                      >
                        <Save size={10} />
                        <span>Save</span>
                      </button>
                      <button
                        onClick={() => cancelEdit(stat.id)}
                        className="flex-1 flex items-center justify-center space-x-1 bg-gray-500 text-white px-2 py-1 rounded-lg hover:bg-gray-600 transition-colors duration-200 text-xs"
                      >
                        <X size={10} />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <span className="text-xl font-bold text-gray-900">{stat.value}</span>
                    {statusInfo && (
                      <div className={`text-xs mt-1 px-2 py-1 rounded-full ${statusInfo.bg} ${statusInfo.color}`}>
                        {statusInfo.status}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Decorative Circles */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 border-2 border-blue-200 rounded-full opacity-20"></div>
          <div className="absolute inset-4 border border-blue-300 rounded-full opacity-30"></div>
          <div className="absolute inset-8 border border-blue-400 rounded-full opacity-40"></div>
        </div>
      </div>
    );
  };

  return showFirstStat ? (
    <FirstStat onSuccess={() => setShowFirstStat(false)} />
  ) : (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 rounded-full border-4 border-blue-500 shadow-lg overflow-hidden bg-gray-200">
              {PicUrl && !imageError ? (
                <img
                  src={PicUrl}
                  alt={`${UserName} profile`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={handleImageError}
                />
              ) : (
                <div className="w-full h-full bg-blue-500 flex items-center justify-center text-white font-bold text-xl">
                  {getInitials(UserName)}
                </div>
              )}
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{userData.name}</h1>
              <p className="text-gray-600 mt-1">Health & Wellness Dashboard</p>
              <div className="flex items-center space-x-4 mt-2">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-500">Health tracking active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {editingStatId !== null && (
              <div className="flex items-center space-x-2 text-blue-600 bg-blue-50 px-4 py-2 rounded-xl">
                <Edit3 size={16} />
                <span className="text-sm font-medium">Editing Mode</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Health Dashboard */}
          <div className="bg-white rounded-2xl p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Health Dashboard</h2>
            <div className="flex justify-center">
              <CircularDashboard />
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <p className="text-sm text-blue-800 text-center">
                <strong>💡 Tip:</strong> Click the edit icon on any statistic to update it individually. 
                BMI is automatically calculated from weight and height.
              </p>
            </div>
          </div>

          {/* Statistics Summary */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Health Summary</h3>
              <div className="space-y-4">
                {/* BMI Status */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-green-50 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700">BMI Status</span>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getBMIStatus(statistics[4].value).bg} ${getBMIStatus(statistics[4].value).color}`}>
                      {getBMIStatus(statistics[4].value).status}
                    </div>
                  </div>
                </div>

                {/* Blood Pressure Status */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-red-50 to-pink-50 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700">Blood Pressure</span>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getBloodPressureStatus(statistics[5].value, statistics[6].value).bg} ${getBloodPressureStatus(statistics[5].value, statistics[6].value).color}`}>
                      {getBloodPressureStatus(statistics[5].value, statistics[6].value).status}
                    </div>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {statistics[5].value}/{statistics[6].value} mmHg
                  </div>
                </div>

                {/* Body Composition */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-orange-50 to-yellow-50 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700">Body Fat</span>
                    <span className="text-lg font-bold text-orange-600">
                      {statistics[3].value}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 gap-4">
                {statistics.slice(0, 4).map((stat) => {
                  const Icon = stat.icon;
                  const isEditingThis = editingStatId === stat.id;
                  
                  return (
                    <div key={stat.id} className={`p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border-2 ${isEditingThis ? 'border-blue-500' : 'border-gray-200'} hover:shadow-md transition-all duration-200 relative group`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Icon size={16} className={`text-${stat.color}-600`} />
                          <span className="text-sm font-medium text-gray-700">{stat.label}</span>
                        </div>
                        
                        {!isEditingThis && editingStatId === null && (
                          <button
                            onClick={() => startEditing(stat.id)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-all duration-200 p-1 hover:bg-blue-50 rounded"
                          >
                            <Edit3 size={12} />
                          </button>
                        )}
                      </div>
                      
                      {isEditingThis ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editValues[stat.id]}
                            onChange={(e) => handleChange(stat.id, e.target.value)}
                            className="text-center text-lg font-bold w-full bg-white rounded-lg p-2 border-2 border-blue-200 focus:border-blue-500 focus:outline-none"
                            autoFocus
                          />
                          <div className="flex space-x-1">
                            <button
                              onClick={() => saveIndividualStat(stat.id)}
                              className="flex-1 flex items-center justify-center space-x-1 bg-green-600 text-white px-2 py-1 rounded-lg hover:bg-green-700 transition-colors duration-200 text-xs"
                            >
                              <Save size={10} />
                              <span>Save</span>
                            </button>
                            <button
                              onClick={() => cancelEdit(stat.id)}
                              className="flex-1 flex items-center justify-center space-x-1 bg-gray-500 text-white px-2 py-1 rounded-lg hover:bg-gray-600 transition-colors duration-200 text-xs"
                            >
                              <X size={10} />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-lg font-bold text-gray-900">{stat.value}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Achievements */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Achievements</h3>
              <div className="grid grid-cols-2 gap-3">
                {achievementsData.map((ach) => (
                  <div
                    key={ach.id}
                    className="flex flex-col items-center bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer group border border-yellow-200"
                    title={`${ach.title}: ${ach.description}`}
                  >
                    <div className="text-2xl mb-2 group-hover:scale-110 transition-transform duration-200">
                      {ach.icon}
                    </div>
                    <div className="font-semibold text-gray-800 text-center text-xs">
                      {ach.title}
                    </div>
                    <div className="text-xs text-gray-600 text-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      {ach.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Statistics View */}
        <div className="lg:hidden mt-8 bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Health Statistics</h3>
          <div className="grid grid-cols-1 gap-4">
            {statistics.map((stat) => {
              const Icon = stat.icon;
              const isEditingThis = editingStatId === stat.id;
              
              return (
                <div key={stat.id} className={`bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border-2 ${isEditingThis ? 'border-blue-500' : 'border-blue-200'} relative group`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Icon size={16} className={`text-${stat.color}-600`} />
                      <span className="text-sm font-medium text-gray-700">{stat.label}</span>
                    </div>
                    
                    {!isEditingThis && editingStatId === null && (
                      <button
                        onClick={() => startEditing(stat.id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-all duration-200 p-1 hover:bg-blue-50 rounded"
                      >
                        <Edit3 size={12} />
                      </button>
                    )}
                  </div>
                  
                  {isEditingThis ? (
                    <div className="space-y-2">
                      {stat.label === "BMI" ? (
                        <div className="text-center">
                          <span className="text-lg font-bold text-blue-600">{stat.value}</span>
                          <div className="text-xs text-gray-500 mt-1">Auto-calculated from weight & height</div>
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={editValues[stat.id]}
                          onChange={(e) => handleChange(stat.id, e.target.value)}
                          className="text-center text-lg font-bold w-full bg-white rounded-lg p-2 border-2 border-blue-200 focus:border-blue-500 focus:outline-none"
                          autoFocus
                        />
                      )}
                      
                      {stat.label !== "BMI" && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => saveIndividualStat(stat.id)}
                            className="flex-1 flex items-center justify-center space-x-2 bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200 text-sm"
                          >
                            <Save size={14} />
                            <span>Save</span>
                          </button>
                          <button
                            onClick={() => cancelEdit(stat.id)}
                            className="flex-1 flex items-center justify-center space-x-2 bg-gray-500 text-white px-3 py-2 rounded-lg hover:bg-gray-600 transition-colors duration-200 text-sm"
                          >
                            <X size={14} />
                            <span>Cancel</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-lg font-bold text-gray-900">{stat.value}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage2;