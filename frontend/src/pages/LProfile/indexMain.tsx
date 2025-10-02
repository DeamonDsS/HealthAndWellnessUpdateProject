import { useState, useEffect } from 'react';
import { Edit3, Save, X, Activity, Heart, Scale, Ruler, Check, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { GetLastestHealthstatsByUserId, UpdateHealthstatsById } from '../../services/healthstats';
import { CreateHealthstatsLog } from '../../services/healthstatslog';
import { GetAllChronicDiseases } from '../../services/chronicdiseases';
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

const HealthStatPage = ({ 
  name = "Jane Doe", 
  picture = "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400" 
}) => {
  const [statistics, setStatistics] = useState(initialStatistics);
  const [editingStats, setEditingStats] = useState<Set<number>>(new Set()); // Changed to Set for multiple editing
  const [editValues, setEditValues] = useState(() =>
    Object.fromEntries(initialStatistics.map(stat => [stat.id, stat.value]))
  );

  const rawUserId = useUserID(); 
  const UserName = useUserName();
  const [imageError, setImageError] = useState(false);
  const PicUrl = useProfileUrl();
  const [showFirstStat, setShowFirstStat] = useState(false);
  const [statId, setStatId] = useState<number | null>(null);
  const [userData, setUserData] = useState<UserData>({ name, picture });
  
  // Chronic diseases state
  const [chronicDiseases, setChronicDiseases] = useState<string[]>([]);
  const [editingChronicDiseases, setEditingChronicDiseases] = useState(false);
  const [tempChronicDiseases, setTempChronicDiseases] = useState<string[]>([]);
  const [newDiseaseInput, setNewDiseaseInput] = useState("");
  const [availableChronicDiseases, setAvailableChronicDiseases] = useState<any[]>([]);
  const [userChronicDiseaseIds, setUserChronicDiseaseIds] = useState<number[]>([]);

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
    if (bmiValue < 18.5) return { status: 'Underweight', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900' };
    if (bmiValue < 25) return { status: 'Normal', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900' };
    if (bmiValue < 30) return { status: 'Overweight', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900' };
    return { status: 'Obese', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900' };
  };

  const getBloodPressureStatus = (systolic: string, diastolic: string) => {
    const sys = parseInt(systolic);
    const dia = parseInt(diastolic);
    if (sys < 120 && dia < 80) return { status: 'Normal', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900' };
    if (sys < 130 && dia < 80) return { status: 'Elevated', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900' };
    if (sys < 140 || dia < 90) return { status: 'High Stage 1', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900' };
    return { status: 'High Stage 2', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900' };
  };

  // Chronic diseases functions
  const addChronicDisease = (disease: string) => {
    if (disease && !tempChronicDiseases.includes(disease)) {
      setTempChronicDiseases([...tempChronicDiseases, disease]);
      setNewDiseaseInput("");
    }
  };

  const addChronicDiseaseById = (diseaseId: number, diseaseName: string) => {
    if (!tempChronicDiseases.includes(diseaseName)) {
      setTempChronicDiseases([...tempChronicDiseases, diseaseName]);
    }
  };

  const removeChronicDisease = (diseaseToRemove: string) => {
    setTempChronicDiseases(tempChronicDiseases.filter(disease => disease !== diseaseToRemove));
  };

  const startEditingChronicDiseases = () => {
    setEditingChronicDiseases(true);
    setTempChronicDiseases([...chronicDiseases]);
  };

  const saveChronicDiseases = async () => {
    setChronicDiseases([...tempChronicDiseases]);
    setEditingChronicDiseases(false);

    // Save to database if we have a statId
    if (statId !== null) {
      const payload = {
        age: parseInt(editValues[1]),
        weight: parseFloat(editValues[2]),
        height: parseFloat(editValues[3]),
        body_fat: parseFloat(editValues[4]?.replace('%', '') || '0'),
        systolic: parseInt(editValues[6]),
        diastolic: parseInt(editValues[7]),
        chronic_diseases: tempChronicDiseases,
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
  };

  const cancelEditChronicDiseases = () => {
    setEditingChronicDiseases(false);
    setTempChronicDiseases([...chronicDiseases]);
    setNewDiseaseInput("");
  };

  useEffect(() => {
    // Fetch available chronic diseases from API
    const fetchChronicDiseases = async () => {
      try {
        const res = await GetAllChronicDiseases();
        const diseases = res.data;
        setAvailableChronicDiseases(diseases);
      } catch (error) {
        console.error("Error fetching ChronicDiseases:", error);
      }
    };

    fetchChronicDiseases();
  }, []);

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
        
        // Set chronic diseases - extract names from objects and store IDs
        if (latest.chronic_diseases && Array.isArray(latest.chronic_diseases)) {
          const diseaseNames = latest.chronic_diseases.map((disease: { name: any; }) => 
            typeof disease === 'string' ? disease : disease.name
          );
          const diseaseIds = latest.chronic_diseases.map((disease: { ID: any; }) =>
            typeof disease === 'object' ? disease.ID : null
          ).filter((id: null) => id !== null);
          
          setChronicDiseases(diseaseNames);
          setUserChronicDiseaseIds(diseaseIds);
        }
        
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

  // Modified to support multiple editing
  const startEditing = (statId: number) => {
    setEditingStats(prev => new Set([...prev, statId]));
  };

  // Modified to save all edited stats at once
  const saveAllStats = async () => {
    // Update BMI if weight or height changed
    if (editingStats.has(2) || editingStats.has(3)) {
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

    // Update all edited statistics
    setStatistics(prev => 
      prev.map(stat => 
        editingStats.has(stat.id) ? { ...stat, value: editValues[stat.id] } : stat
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
        chronic_diseases: chronicDiseases,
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

    setEditingStats(new Set());
  };

  const cancelAllEdits = () => {
    // Reset all edit values to original
    editingStats.forEach(statId => {
      const originalStat = statistics.find(stat => stat.id === statId);
      if (originalStat) {
        setEditValues(prev => ({ ...prev, [statId]: originalStat.value }));
      }
    });
    setEditingStats(new Set());
  };

  const GridDashboard = () => {
    return (
      <div className="w-full max-w-4xl mx-auto">
        {/* BMI Highlight Card */}
        <div className="mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-2">Body Mass Index</h3>
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-bold">{statistics[4].value}</span>
                  <span className="text-blue-100">BMI</span>
                </div>
                {(() => {
                  const bmiStatus = getBMIStatus(statistics[4].value);
                  return (
                    <div className="mt-2 px-3 py-1 bg-white bg-opacity-20 rounded-full inline-block">
                      <span className="text-sm font-medium">{bmiStatus.status}</span>
                    </div>
                  );
                })()}
              </div>
              <div className="text-right">
                <Heart size={48} className="text-blue-100 mb-2" />
                {/* {!editingStats.has(5) && (
                  <button
                    onClick={() => startEditing(5)}
                    className="text-blue-100 hover:text-white transition-colors duration-200 p-2 hover:bg-white hover:bg-opacity-20 rounded-lg"
                  >
                    <Edit3 size={16} />
                  </button>
                )} */}
              </div>
            </div>
            {editingStats.has(5) && (
              <div className="mt-4">
                <input
                  type="text"
                  value={editValues[5]}
                  onChange={(e) => handleChange(5, e.target.value)}
                  className="w-full bg-white bg-opacity-20 text-white placeholder-blue-100 rounded-lg p-3 border-2 border-white border-opacity-30 focus:border-opacity-60 focus:outline-none text-center font-bold"
                  placeholder="BMI Value"
                  autoFocus
                />
              </div>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {statistics.filter(stat => stat.id !== 5).map((stat) => {
            const Icon = stat.icon;
            const isEditingThis = editingStats.has(stat.id);
            let statusInfo = null;
            
            if (stat.id === 6 || stat.id === 7) { // Blood Pressure
              const systolic = statistics.find(s => s.id === 6)?.value || "120";
              const diastolic = statistics.find(s => s.id === 7)?.value || "80";
              statusInfo = getBloodPressureStatus(systolic, diastolic);
            }

            return (
              <div
                key={stat.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border-2 ${
                  isEditingThis ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'
                } hover:shadow-xl transition-all duration-300`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <div className={`p-2 rounded-lg bg-${stat.color}-100 dark:bg-${stat.color}-900`}>
                      <Icon size={20} className={`text-${stat.color}-600 dark:text-${stat.color}-400`} />
                    </div>
                    <span className="font-semibold text-gray-800 dark:text-white text-sm">{stat.label}</span>
                  </div>
                  {!isEditingThis && (
                    <button
                      onClick={() => startEditing(stat.id)}
                      className="text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 p-1 hover:bg-blue-50 dark:hover:bg-gray-700 rounded"
                    >
                      <Edit3 size={14} />
                    </button>
                  )}
                </div>
                
                {isEditingThis ? (
                  <input
                    type="text"
                    value={editValues[stat.id]}
                    onChange={(e) => handleChange(stat.id, e.target.value)}
                    className="w-full text-center text-xl font-bold bg-gray-50 dark:bg-gray-700 dark:text-white rounded-lg p-3 border-2 border-blue-200 dark:border-blue-700 focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none"
                    autoFocus
                  />
                ) : (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                      {stat.value}
                    </div>
                    {statusInfo && (
                      <div className={`text-xs px-2 py-1 rounded-full ${statusInfo.bg} ${statusInfo.color} inline-block`}>
                        {statusInfo.status}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (showFirstStat) {
    return <FirstStat />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-8 bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-4 mb-4 sm:mb-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-4 border-blue-200 dark:border-blue-700 shadow-lg">
              {!imageError && PicUrl ? (
                <img
                  src={PicUrl}
                  alt={userData.name}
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
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{userData.name}</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Health & Wellness Dashboard</p>
              <div className="flex items-center space-x-4 mt-2">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Health tracking active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {(editingStats.size > 0 || editingChronicDiseases) && (
              <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900 px-4 py-2 rounded-xl">
                <Edit3 size={16} />
                <span className="text-sm font-medium">Editing Mode</span>
              </div>
            )}
            {editingStats.size > 0 && (
              <div className="flex space-x-2">
                <button
                  onClick={saveAllStats}
                  className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200"
                >
                  <Save size={16} />
                  <span className="hidden sm:inline">Save All</span>
                </button>
                <button
                  onClick={cancelAllEdits}
                  className="flex items-center space-x-2 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors duration-200"
                >
                  <X size={16} />
                  <span className="hidden sm:inline">Cancel</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Health Dashboard */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">Health Dashboard</h2>
            <div className="flex justify-center">
              <GridDashboard />
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900 rounded-xl border border-blue-200 dark:border-blue-700">
              <p className="text-sm text-blue-800 dark:text-blue-300 text-center">
                <strong>💡 Tip:</strong> Click the edit icon on any statistic to update it. You can edit multiple stats at once and save them all together.
                BMI is automatically calculated from weight and height.
              </p>
            </div>
          </div>

          {/* Statistics Summary */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white mb-4">Health Summary</h3>
              <div className="space-y-4">
                {/* BMI Status */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-green-50 dark:from-gray-700 dark:to-gray-800 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">BMI Status</span>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getBMIStatus(statistics[4].value).bg} ${getBMIStatus(statistics[4].value).color}`}>
                      {getBMIStatus(statistics[4].value).status}
                    </div>
                  </div>
                </div>

                {/* Blood Pressure Status */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-red-50 to-pink-50 dark:from-gray-700 dark:to-gray-800 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">Blood Pressure</span>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getBloodPressureStatus(statistics[5].value, statistics[6].value).bg} ${getBloodPressureStatus(statistics[5].value, statistics[6].value).color}`}>
                      {getBloodPressureStatus(statistics[5].value, statistics[6].value).status}
                    </div>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {statistics[5].value}/{statistics[6].value} mmHg
                  </div>
                </div>

                {/* Body Composition */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-gray-700 dark:to-gray-800 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">Body Fat</span>
                    <span className="text-lg font-bold text-orange-600 dark:text-orange-400">
                      {statistics[3].value}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Chronic Diseases Section */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white">Chronic Diseases</h3>
                {!editingChronicDiseases && (
                  <button
                    onClick={startEditingChronicDiseases}
                    className="flex items-center space-x-1 text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 p-2 hover:bg-blue-50 dark:hover:bg-gray-700 rounded"
                  >
                    <Edit3 size={16} />
                    <span className="text-sm">Edit</span>
                  </button>
                )}
              </div>

              {editingChronicDiseases ? (
                <div className="space-y-4">
                  {/* Current diseases */}
                  <div className="space-y-2">
                    {tempChronicDiseases.map((disease, index) => (
                      <div key={index} className="flex items-center justify-between bg-red-50 dark:bg-red-900 px-3 py-2 rounded-lg border border-red-200 dark:border-red-700">
                        <div className="flex items-center space-x-2">
                          <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
                          <span className="text-sm font-medium text-red-800 dark:text-red-200">{disease}</span>
                        </div>
                        <button
                          onClick={() => removeChronicDisease(disease)}
                          className="text-red-400 hover:text-red-600 transition-colors duration-200 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add new disease */}
                  <div className="space-y-3">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={newDiseaseInput}
                        onChange={(e) => setNewDiseaseInput(e.target.value)}
                        placeholder="Enter chronic disease or condition..."
                        className="flex-1 px-3 py-2 border-2 border-gray-200 dark:border-gray-700 rounded-lg focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                        onKeyPress={(e) => e.key === 'Enter' && addChronicDisease(newDiseaseInput)}
                      />
                      <button
                        onClick={() => addChronicDisease(newDiseaseInput)}
                        className="flex items-center space-x-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 text-sm"
                      >
                        <Plus size={14} />
                        <span className="hidden sm:inline">Add</span>
                      </button>
                    </div>

                    {/* Quick add buttons for available diseases */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {availableChronicDiseases
                        .filter(disease => !tempChronicDiseases.includes(disease.name))
                        .slice(0, 12)
                        .map((disease) => (
                          <button
                            key={disease.ID}
                            onClick={() => addChronicDiseaseById(disease.ID, disease.name)}
                            className="text-left px-3 py-2 bg-gray-50 dark:bg-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg border border-gray-200 dark:border-gray-700 transition-colors duration-200 text-sm"
                          >
                            {disease.name}
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Save/Cancel buttons */}
                  <div className="flex space-x-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={saveChronicDiseases}
                      className="flex-1 flex items-center justify-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200"
                    >
                      <Save size={16} />
                      <span>Save Changes</span>
                    </button>
                    <button
                      onClick={cancelEditChronicDiseases}
                      className="flex-1 flex items-center justify-center space-x-2 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors duration-200"
                    >
                      <X size={16} />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {chronicDiseases.length > 0 ? (
                    <div className="space-y-2">
                      {chronicDiseases.map((disease, index) => (
                        <div key={index} className="flex items-center space-x-2 bg-red-50 dark:bg-red-900 px-3 py-2 rounded-lg border border-red-200 dark:border-red-700">
                          <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
                          <span className="text-sm font-medium text-red-800 dark:text-red-200">{disease}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-green-50 dark:bg-green-900 rounded-lg border border-green-200 dark:border-green-700">
                      <div className="text-4xl mb-2">🎉</div>
                      <p className="text-green-800 dark:text-green-200 font-medium">No chronic diseases recorded</p>
                      <p className="text-green-600 dark:text-green-400 text-sm mt-1">Keep up the healthy lifestyle!</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Stats Grid */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 gap-4">
                {statistics.slice(0, 4).map((stat) => {
                  const Icon = stat.icon;
                  const isEditingThis = editingStats.has(stat.id);
                  
                  return (
                    <div key={stat.id} className={`p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 border-2 ${isEditingThis ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'} hover:shadow-md transition-all duration-200 relative group`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Icon size={20} className={`text-${stat.color}-600 dark:text-${stat.color}-400`} />
                          <span className="font-semibold text-gray-800 dark:text-white text-sm">{stat.label}</span>
                        </div>
                        <div className="text-right">
                          {!isEditingThis && (
                            <button
                              onClick={() => startEditing(stat.id)}
                              className="text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 p-1 hover:bg-blue-50 dark:hover:bg-gray-700 rounded"
                            >
                              <Edit3 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {isEditingThis ? (
                        <input
                          type="text"
                          value={editValues[stat.id]}
                          onChange={(e) => handleChange(stat.id, e.target.value)}
                          className="text-center text-lg font-bold w-full bg-gray-50 dark:bg-gray-700 dark:text-white rounded-lg p-2 border-2 border-blue-200 dark:border-blue-700 focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none"
                          autoFocus
                        />
                      ) : (
                        <div className="text-center">
                          <span className="text-lg font-bold text-gray-900 dark:text-white">{stat.value}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Achievements Section */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white mb-4">Achievements 🏆</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {achievementsData.map((achievement) => (
                  <div key={achievement.id} className="flex items-center space-x-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-700">
                    <div className="text-3xl">{achievement.icon}</div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800 dark:text-white">{achievement.title}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{achievement.description}</p>
                    </div>
                    <div className="ml-auto">
                      <Check size={20} className="text-green-500 dark:text-green-400" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthStatPage;
