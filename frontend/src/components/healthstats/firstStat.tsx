import React, { useState, useEffect, useMemo } from "react";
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
  Check,
  Calendar,
  Mars,
  Venus,
} from 'lucide-react';
import { GetAllChronicDiseases } from "../../services/chronicdiseases";

interface FirstStatProps {
  onSuccess?: () => void;
}

interface ChronicDiseasePayload {
  ID: number;
  name: string;
}

const FirstStat: React.FC<FirstStatProps> = ({ onSuccess }) => {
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



  // PDPA consent
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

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

    // simple inline validation for some fields
    setErrors(prev => {
      const copy = { ...prev };
      if (name === 'age') {
        if (value === '' || Number(value) <= 0) copy['age'] = 'กรุณากรอกอายุที่ถูกต้อง';
        else delete copy['age'];
      }
      if (name === 'weight') {
        if (value === '' || Number(value) <= 0) copy['weight'] = 'กรุณากรอกน้ำหนักที่ถูกต้อง';
        else delete copy['weight'];
      }
      if (name === 'height') {
        if (value === '' || Number(value) <= 0) copy['height'] = 'กรุณากรอกส่วนสูงที่ถูกต้อง';
        else delete copy['height'];
      }
      return copy;
    });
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

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.user_id || formData.user_id === 0 || isNaN(formData.user_id as any)) {
      newErrors['user_id'] = 'ไม่พบรหัสผู้ใช้ (user_id)';
    }
    if (!formData.age || (formData.age as number) <= 0) newErrors['age'] = 'กรุณากรอกอายุที่ถูกต้อง';
    if (!formData.weight || (formData.weight as number) <= 0) newErrors['weight'] = 'กรุณากรอกน้ำหนักที่ถูกต้อง';
    if (!formData.height || (formData.height as number) <= 0) newErrors['height'] = 'กรุณากรอกส่วนสูงที่ถูกต้อง';
    if (!formData.gender_id || (formData.gender_id as number) <= 0) newErrors['gender_id'] = 'กรุณาเลือกเพศ';

    // optional: blood pressure basic sanity check
    if (formData.systolic && formData.diastolic) {
      if ((formData.systolic as number) < (formData.diastolic as number)) {
        newErrors['bp'] = 'ความดันซิสโตลิกต้องมากกว่าหรือเท่ากับไดแอสโตลิก';
      }
    }

    if (!acceptedPrivacy) {
      newErrors['consent'] = 'ต้องยอมรับการเก็บข้อมูลตามนโยบายความเป็นส่วนตัว (PDPA)';
    }

    setErrors(newErrors);
    return newErrors;
  };

  const isFormValid = useMemo(() => {
    return (
      !!formData.user_id &&
      !!formData.age && (formData.age as number) > 0 &&
      !!formData.weight && (formData.weight as number) > 0 &&
      !!formData.height && (formData.height as number) > 0 &&
      !!formData.gender_id && (formData.gender_id as number) > 0 &&
      acceptedPrivacy
    );
  }, [formData, acceptedPrivacy]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0) {
      setMessage('กรุณาแก้ไขข้อมูลก่อนส่ง');
      return;
    }

    // Calculate BMI locally (avoid mutating state directly)
    let bmi = formData.bmi;
    if (!bmi && formData.height && formData.weight) {
      const h = (formData.height as number) / 100;
      bmi = parseFloat(((formData.weight as number) / (h * h)).toFixed(2));
    }

    try {
      const payload = { ...formData, bmi } as CreateHealthStats;

      // add explicit consent data to payload (cast to any to avoid strict interface mismatch)
      const submissionPayload = {
        ...payload,
        consent_accepted: acceptedPrivacy,
        consent_date: format(new Date(), 'yyyy-MM-dd HH:mm:ss'),
      } as any;
     
      const res = await CreateHealthstats(submissionPayload);
      await CreateLeaderboard(pointData);

      if (res.status === 200 || res.status === 201) {
        setMessage("บันทึกข้อมูลสุขภาพสำเร็จ ✅");
        if (onSuccess) onSuccess();
      } else {
        setMessage("เกิดข้อผิดพลาดในการบันทึกข้อมูล ❌");
      }
    } catch (error) {
      console.error(error);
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

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Personal Information Section */}
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-blue-600" />
              ข้อมูลส่วนตัว
            </h3>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Age Input */}
              <div>
                <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">
                  อายุ
                </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="age"
                    type="number"
                    name="age"
                    value={formData.age ?? ""}
                    onChange={handleChange}
                    placeholder="อายุ (ปี)"
                    className={`w-full pl-12 pr-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 bg-white ${errors['age'] ? 'border-red-400 ring-red-100' : 'border-gray-300 focus:ring-blue-500'}`}
                    required
                  />
                </div>
                {errors['age'] && <p className="text-sm text-red-600 mt-1">{errors['age']}</p>}
              </div>

              {/* Gender Selection (buttons using Mars/Venus icons) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">เพศ</label>
                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, gender_id: 1 }))}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-colors ${
                      formData.gender_id === 1
                        ? "bg-blue-100 border-blue-400 text-blue-700"
                        : "bg-white border-gray-300 text-gray-700 hover:bg-blue-50"
                    }`}
                    aria-pressed={formData.gender_id === 1}
                  >
                    <Mars className="w-5 h-5" /> ชาย
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, gender_id: 2 }))}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-colors ${
                      formData.gender_id === 2
                        ? "bg-pink-100 border-pink-400 text-pink-700"
                        : "bg-white border-gray-300 text-gray-700 hover:bg-pink-50"
                    }`}
                    aria-pressed={formData.gender_id === 2}
                  >
                    <Venus className="w-5 h-5" /> หญิง
                  </button>
                </div>
                {errors['gender_id'] && <p className="text-sm text-red-600 mt-1">{errors['gender_id']}</p>}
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
                  className={`w-full pl-12 pr-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 bg-white ${errors['weight'] ? 'border-red-400 ring-red-100' : 'border-gray-300 focus:ring-green-500'}`}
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
                  className={`w-full pl-12 pr-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all duration-200 bg-white ${errors['height'] ? 'border-red-400 ring-red-100' : 'border-gray-300 focus:ring-green-500'}`}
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

              {/* BMI preview (calculated client-side) */}
              <div className="md:col-span-2">
                <p className="text-sm text-gray-600">BMI (คำนวณอัตโนมัติ): {(() => {
                  if (formData.height && formData.weight) {
                    const h = (formData.height as number) / 100;
                    const bmi = ((formData.weight as number) / (h * h));
                    return bmi ? bmi.toFixed(2) : '-';
                  }
                  return '-';
                })()}</p>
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
            {errors['bp'] && <p className="text-sm text-red-600 mt-2">{errors['bp']}</p>}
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

          {/* PDPA Consent */}
          <div className="bg-gray-50 rounded-2xl p-6">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-1 w-4 h-4"
                aria-describedby="privacy-desc"
              />
              <div>
                <div className="text-sm text-gray-800">ฉันยอมรับให้ระบบเก็บและประมวลผลข้อมูลส่วนบุคคลและข้อมูลเกี่ยวกับร่างกายตามนโยบายความเป็นส่วนตัว (PDPA)</div>
                <a href="/privacy-policy" id="privacy-desc" className="text-sm text-blue-600 underline">อ่านนโยบายความเป็นส่วนตัว</a>
                {errors['consent'] && <p className="text-sm text-red-600 mt-1">{errors['consent']}</p>}
              </div>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isFormValid}
            className={`w-full ${isFormValid ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700' : 'bg-gray-300 cursor-not-allowed'} text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] shadow-lg hover:shadow-xl flex items-center justify-center gap-2`}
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

export default FirstStat;
