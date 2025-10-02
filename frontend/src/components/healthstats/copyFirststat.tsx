import React, { useState, useEffect } from "react";
import { CreateHealthStats } from "../../interface/healthstats";
import { CreateHealthstats } from "../../services/healthstats";
import { CreateLeaderboard } from "../../services/leaderboard";
import { CreateLeaderboard as LeaderboardPayload } from "../../interface/leaderboard";
import { useUserID } from "../pub/decodetoken";
import { format } from "date-fns";
import { 
  User, 
  Heart, 
  Scale, 
  Ruler, 
  Activity, 
  Stethoscope,
  ChevronDown,
  X,
  Plus,
  Check
} from 'lucide-react';
import { GetAllChronicDiseases } from "../../services/chronicdiseases";

interface FirstStatProps {
  onSuccess?: () => void;
}

interface ChronicDiseasePayload {
  ID: number;
  name: string;
}

const FirstStat2: React.FC<FirstStatProps> = ({ onSuccess }) => {
  const userId = useUserID();
  const [message, setMessage] = useState<string | null>(null);
  const [chronicDiseases, setChronicDiseases] = useState<ChronicDiseasePayload[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedDiseases, setSelectedDiseases] = useState<string[]>([]);
  
  const [pointData, setPointData] = useState<LeaderboardPayload>({
    point: 0,
    user_id: 0,
    accessory_id: 1,
  });

  const [formData, setFormData] = useState<CreateHealthStats>({
    age: undefined,
    bmi: undefined,
    weight: undefined,
    height: undefined,
    body_fat: undefined,
    systolic: undefined,
    diastolic: undefined,
    date_recorded: format(new Date(), "dd-MM-yyyy"),
    user_id: 0,
    gender_id: -1,
    chronic_diseases: [],
  });

  // Fetch chronic diseases on component mount
  useEffect(() => {
    const fetchChronicDiseases = async () => {
      try {
        const response = await GetAllChronicDiseases();
        if (response.status === 200) {
          setChronicDiseases(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch chronic diseases:", error);
      }
    };
    
    fetchChronicDiseases();
  }, []);

  // Set user ID when available
  useEffect(() => {
    if (userId) {
      const numericId = parseInt(userId);
      if (!isNaN(numericId)) {
        setFormData(prev => ({ ...prev, user_id: numericId }));
        setPointData(prev => ({ ...prev, user_id: numericId }));
      
      } else {
        console.warn("⚠️ user_id is not a valid number");
      }
    }
  }, [userId]);

  // Update form data when chronic diseases change
  useEffect(() => {
    setFormData(prev => ({ ...prev, chronic_diseases: selectedDiseases }));
  }, [selectedDiseases]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const parsed = value === "" ? undefined : name === "gender_id" ? parseInt(value) : parseFloat(value);
    setFormData(prev => ({ ...prev, [name]: parsed }));
  };

  const handleDiseaseToggle = (diseaseName: string) => {
    setSelectedDiseases(prev => 
      prev.includes(diseaseName) 
        ? prev.filter(d => d !== diseaseName)
        : [...prev, diseaseName]
    );
  };

  const removeDiseaseTag = (diseaseName: string) => {
    setSelectedDiseases(prev => prev.filter(d => d !== diseaseName));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.user_id || formData.user_id === 0 || isNaN(formData.user_id)) {
      setMessage("❌ ไม่พบรหัสผู้ใช้ (user_id)");
      return;
    }

    // Calculate BMI if not provided
    if (!formData.bmi && formData.height && formData.weight) {
      const h = formData.height / 100;
      formData.bmi = parseFloat((formData.weight / (h * h)).toFixed(2));
    }

    try {
      const res = await CreateHealthstats(formData);
      const leaderboard = await CreateLeaderboard(pointData);
      
      if (res.status === 200 || res.status === 201) {
        setMessage("บันทึกข้อมูลสุขภาพสำเร็จ ✅");
        if (onSuccess) onSuccess();
      } else {
        setMessage("เกิดข้อผิดพลาดในการบันทึกข้อมูล ❌");
      }
    } catch (error) {
      setMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ ❌");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-2xl border border-gray-100">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Heart className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
            ยินดีต้อนรับ!
          </h2>
          <p className="text-gray-600 text-lg">กรอกข้อมูลสุขภาพเพื่อเริ่มต้นการใช้งาน</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information Section */}
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-blue-600" />
              ข้อมูลส่วนตัว
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              {/* Age Input */}
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="age"
                  value={formData.age ?? ""}
                  onChange={handleChange}
                  placeholder="อายุ (ปี)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white"
                  required
                />
              </div>

              {/* Gender Selection */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">เพศ</label>
                <div className="flex space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer bg-white px-4 py-2 rounded-xl border border-gray-300 hover:bg-blue-50 transition-colors">
                    <input
                      type="radio"
                      name="gender_id"
                      value={1}
                      onChange={handleChange}
                      checked={formData.gender_id === 1}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-gray-700">ชาย</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer bg-white px-4 py-2 rounded-xl border border-gray-300 hover:bg-pink-50 transition-colors">
                    <input
                      type="radio"
                      name="gender_id"
                      value={2}
                      onChange={handleChange}
                      checked={formData.gender_id === 2}
                      className="w-4 h-4 text-pink-600 border-gray-300 focus:ring-pink-500"
                    />
                    <span className="text-gray-700">หญิง</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Physical Measurements Section */}
          <div className="bg-green-50 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Scale className="w-5 h-5 mr-2 text-green-600" />
              ข้อมูลทางกาย
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              {/* Weight Input */}
              <div className="relative">
                <Scale className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="weight"
                  step="0.1"
                  value={formData.weight ?? ""}
                  onChange={handleChange}
                  placeholder="น้ำหนัก (กก.)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white"
                  required
                />
              </div>

              {/* Height Input */}
              <div className="relative">
                <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="height"
                  value={formData.height ?? ""}
                  onChange={handleChange}
                  placeholder="ส่วนสูง (ซม.)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white"
                  required
                />
              </div>

              {/* Body Fat Input */}
              <div className="relative">
                <Activity className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="body_fat"
                  step="0.1"
                  value={formData.body_fat ?? ""}
                  onChange={handleChange}
                  placeholder="เปอร์เซ็นต์ไขมัน (%)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Vital Signs Section */}
          <div className="bg-red-50 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Stethoscope className="w-5 h-5 mr-2 text-red-600" />
              สัญญาณชีพ
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              {/* Systolic Blood Pressure */}
              <div className="relative">
                <Heart className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="systolic"
                  value={formData.systolic ?? ""}
                  onChange={handleChange}
                  placeholder="ความดันซิสโตลิก (mmHg)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                />
              </div>

              {/* Diastolic Blood Pressure */}
              <div className="relative">
                <Heart className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  name="diastolic"
                  value={formData.diastolic ?? ""}
                  onChange={handleChange}
                  placeholder="ความดันไดแอสโตลิก (mmHg)"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Chronic Diseases Section */}
          <div className="bg-orange-50 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Stethoscope className="w-5 h-5 mr-2 text-orange-600" />
              โรคประจำตัว
            </h3>
            
            {/* Multi-select Dropdown */}
            <div className="relative">
              <div
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full p-3 border border-gray-300 rounded-xl bg-white cursor-pointer flex items-center justify-between transition-all duration-200 hover:border-orange-400"
              >
                <span className="text-gray-700">
                  {selectedDiseases.length === 0 
                    ? "เลือกโรคประจำตัว (ไม่บังคับ)" 
                    : `เลือกแล้ว ${selectedDiseases.length} โรค`
                  }
                </span>
                <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </div>

              {/* Dropdown Menu */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-60 overflow-y-auto">
                  {chronicDiseases.length === 0 ? (
                    <div className="p-4 text-gray-500 text-center">ไม่พบข้อมูลโรคประจำตัว</div>
                  ) : (
                    chronicDiseases.map((disease) => (
                      <div
                        key={disease.ID}
                        onClick={() => handleDiseaseToggle(disease.name)}
                        className="flex items-center justify-between p-3 hover:bg-orange-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0"
                      >
                        <span className="text-gray-700">{disease.name}</span>
                        {selectedDiseases.includes(disease.name) && (
                          <Check className="w-5 h-5 text-orange-600" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Selected Disease Tags */}
            {selectedDiseases.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {selectedDiseases.map((disease) => (
                  <div
                    key={disease}
                    className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                  >
                    <span>{disease}</span>
                    <button
                      type="button"
                      onClick={() => removeDiseaseTag(disease)}
                      className="hover:bg-orange-200 rounded-full p-1 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            บันทึกข้อมูลสุขภาพ
          </button>

          {/* Message Display */}
          {message && (
            <div className={`p-4 rounded-xl text-center font-medium ${
              message.includes('สำเร็จ') 
                ? 'bg-green-100 text-green-800 border border-green-200' 
                : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default FirstStat2;