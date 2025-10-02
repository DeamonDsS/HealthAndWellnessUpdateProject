import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, User, Scale, Ruler, Calendar, Target, Save, Heart, Activity, Stethoscope, ChevronDown, X, Check, Mars, Venus } from 'lucide-react';
import { CreateHealthStats } from "../../interface/healthstats";
import { CreateHealthstats as CreateHealthstatsService } from '../../services/healthstats'; // Renamed to avoid conflict
import { CreateHealthstatsLog } from '../../services/healthstatslog';
import { CreateLeaderboard } from "../../services/leaderboard";
import { CreateLeaderboard as LeaderboardPayload } from "../../interface/leaderboard";
import { useUserID } from "../pub/decodetoken";
import { GetAllChronicDiseases } from "../../services/chronicdiseases";
import { format } from "date-fns";
import { useNavigate } from 'react-router-dom';
import { checkAndCreateDailyLog } from '../../services/dailylogs';

interface ChronicDiseasePayload {
  ID: number;
  name: string;
}

interface HealthSubmissionProps {
  onBack: () => void;
  onSuccess?: () => void;
}

const HealthStatSubmission: React.FC<HealthSubmissionProps> = ({ onBack, onSuccess }) => {
  const userId = useUserID();
  const numericUserId = Number(userId);
  const [message, setMessage] = useState<string | null>(null);
  const [chronicDiseases, setChronicDiseases] = useState<ChronicDiseasePayload[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedDiseases, setSelectedDiseases] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(1);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const totalSteps = 4;

  const [pointData, setPointData] = useState<LeaderboardPayload>({
    point: 0,
    user_id: 0,
    accessory_id: 1,
  });

   const [formData, setFormData] = useState<Partial<CreateHealthStats>>({ // Use Partial for better handling of undefined
      age: undefined,
      weight: undefined,
      height: undefined,
      body_fat: undefined,
      systolic: undefined,
      diastolic: undefined,
      date_recorded: format(new Date(), "dd-MM-yyyy"),
      user_id: 0,
      gender_id: undefined,
      chronic_diseases: [],
    });
    
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // --- Validation Logic ---
  const validateField = (name: string, value: any, currentFormData: typeof formData): string => {
    const numValue = Number(value);
    switch (name) {
      case 'age':
        if (!value) return 'กรุณากรอกอายุ';
        if (!Number.isInteger(numValue) || numValue <= 0) return 'อายุต้องเป็นเลขจำนวนเต็มบวก';
        if (numValue > 120) return 'อายุไม่ควรเกิน 120 ปี';
        return '';
      case 'weight':
        if (!value) return 'กรุณากรอกน้ำหนัก';
        if (numValue <= 0) return 'น้ำหนักต้องเป็นค่าบวก';
        return '';
      case 'height':
        if (!value) return 'กรุณากรอกส่วนสูง';
        if (numValue <= 0) return 'ส่วนสูงต้องเป็นค่าบวก';
        return '';
      case 'body_fat':
        if (value && !Number.isInteger(numValue)) return 'เปอร์เซ็นต์ไขมันต้องเป็นเลขจำนวนเต็ม';
        if (value && (numValue < 0 || numValue > 100)) return 'เปอร์เซ็นต์ไขมันต้องอยู่ระหว่าง 0-100';
        return '';
      case 'systolic':
        if (value && numValue <= 0) return 'ค่าความดันต้องเป็นค่าบวก';
        // ✅ FIX: Only validate if both values exist
        if (value && currentFormData.diastolic && numValue < Number(currentFormData.diastolic)) return 'ค่าบนต้องไม่น้อยกว่าค่าล่าง';
        return '';
      case 'diastolic':
        if (value && numValue <= 0) return 'ค่าความดันต้องเป็นค่าบวก';
        // ✅ FIX: Only validate if both values exist
        if (value && currentFormData.systolic && numValue > Number(currentFormData.systolic)) return 'ค่าล่างต้องไม่มากกว่าค่าบน';
        return '';
      case 'gender_id':
        if (!value) return 'กรุณาเลือกเพศ';
        return '';
      default:
        return '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    let processedValue: string | number | undefined = value;
    if (name === 'body_fat' || name === 'age' || name === 'systolic' || name === 'diastolic') {
        processedValue = value ? parseInt(value, 10) : undefined;
        if (isNaN(processedValue as number)) processedValue = undefined;
    } else if (name === 'weight' || name === 'height') {
        processedValue = value ? parseFloat(value) : undefined;
        if (isNaN(processedValue as number)) processedValue = undefined;
    } else {
        processedValue = value === "" ? undefined : value;
    }

    const newFormData = { ...formData, [name]: processedValue };
    setFormData(newFormData);

    // Inline validation using the new form data state
    setErrors(prev => {
        const newErrors = { ...prev };
        newErrors[name] = validateField(name, processedValue, newFormData);

        // ✅ FIX: Cross-validate blood pressure fields to clear errors
        if (name === 'systolic') {
            newErrors['diastolic'] = validateField('diastolic', newFormData.diastolic, newFormData);
        } else if (name === 'diastolic') {
            newErrors['systolic'] = validateField('systolic', newFormData.systolic, newFormData);
        }
        return newErrors;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const fieldsToValidate: (keyof CreateHealthStats)[] = ['age', 'weight', 'height', 'gender_id'];
    
    fieldsToValidate.forEach(field => {
        const error = validateField(field, formData[field], formData);
        if (error) newErrors[field] = error;
    });

    if (!acceptedPrivacy) {
        newErrors['consent'] = 'ต้องยอมรับนโยบายความเป็นส่วนตัว';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isFormValid = useMemo(() => {
    const hasNoErrors = Object.values(errors).every(error => !error);
    const requiredFieldsMet = !!formData.age && !!formData.weight && !!formData.height && !!formData.gender_id && acceptedPrivacy;
    return hasNoErrors && requiredFieldsMet;
  }, [formData, errors, acceptedPrivacy]);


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

  useEffect(() => {
    if (userId) {
      const numericId = parseInt(userId);
      if (!isNaN(numericId)) {
        setFormData(prev => ({ ...prev, user_id: numericId }));
        setPointData(prev => ({ ...prev, user_id: numericId }));
      }
    }
  }, [userId]);

  useEffect(() => {
    setFormData(prev => ({ ...prev, chronic_diseases: selectedDiseases }));
  }, [selectedDiseases]);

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
    setMessage(null);
  
    if (!validateForm()) {
      setMessage('กรุณากรอกข้อมูลให้ถูกต้อง');
      return;
    }
  
    let bmi: number | undefined = formData.bmi;
    if (formData.height && formData.weight) {
      const h = formData.height / 100;
      bmi = parseFloat((formData.weight / (h * h)).toFixed(2));
    }
  
    try {
      setLoading(true);
  
      // ✅ FIX: Create a clean payload, removing undefined/null values except for those allowed
      const cleanPayload: any = {
        ...formData,
        bmi,
        consent_accepted: acceptedPrivacy,
        consent_date: format(new Date(), 'yyyy-MM-dd HH:mm:ss'),
      };

      // Ensure optional fields that are empty are not sent as null
      Object.keys(cleanPayload).forEach(key => {
        if (cleanPayload[key] === undefined || cleanPayload[key] === null) {
          if (key !== 'body_fat' && key !== 'systolic' && key !== 'diastolic') { // these can be null in DB
             delete cleanPayload[key];
          }
        }
      });
  
      const res = await CreateHealthstatsService(cleanPayload as CreateHealthStats);
      
      if (res.status === 200 || res.status === 201) {
        const newHealthStat = res.data.data;
        
        const logPayload = {
          healthstats_id: newHealthStat.ID,
          age: newHealthStat.age,
          bmi: newHealthStat.bmi,
          weight: newHealthStat.weight,
          height: newHealthStat.height,
          body_fat: newHealthStat.body_fat,
          systolic: newHealthStat.systolic,
          diastolic: newHealthStat.diastolic,
          user_id: newHealthStat.user_id,
          gender_id: newHealthStat.gender_id,
          date_recorded: format(new Date(), "dd-MM-yyyy"),
        };
  
        await CreateHealthstatsLog(logPayload);
        await CreateLeaderboard(pointData);
        await checkAndCreateDailyLog(numericUserId);
        
        setMessage("บันทึกข้อมูลสุขภาพสำเร็จ ✅");
  
        setTimeout(() => {
          navigate("/health/task&quest");
        }, 1200);
  
        if (onSuccess) onSuccess();
      } else {
        const errorData = res.data?.error || 'ไม่สามารถบันทึกข้อมูลได้';
        setMessage(`เกิดข้อผิดพลาด: ${errorData} ❌`);
        setLoading(false);
      }
    } catch (error: any) {
      console.error("❌ An error occurred during submission:", error);
      const errorMessage = error.response?.data?.error || "เกิดข้อผิดพลาดในการเชื่อมต่อ";
      setMessage(`เกิดข้อผิดพลาด: ${errorMessage} ❌`);
      setLoading(false);
    }
  };

  // ... (The rest of the component JSX remains the same)
  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <User className="w-7 h-7 mr-3 text-purple-400" />
              ข้อมูลส่วนตัว
            </h3>
            
            <div className="space-y-6">
              <div>
                <label htmlFor="age" className="block text-gray-300 font-semibold mb-2">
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
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['age'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                    required
                  />
                </div>
                {errors['age'] && <p className="text-sm text-red-400 mt-1">{errors['age']}</p>}
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-2">เพศ</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                        setFormData(prev => ({ ...prev, gender_id: 1 }));
                        setErrors(prev => ({...prev, gender_id: ''}));
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all duration-300 ${
                      formData.gender_id === 1
                        ? "bg-blue-500/20 border-blue-400 text-blue-300"
                        : "bg-white/10 border-gray-600 text-gray-300 hover:bg-blue-500/10 hover:border-blue-500"
                    }`}
                  >
                    <Mars className="w-5 h-5" /> ชาย
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                        setFormData(prev => ({ ...prev, gender_id: 2 }));
                        setErrors(prev => ({...prev, gender_id: ''}));
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all duration-300 ${
                      formData.gender_id === 2
                        ? "bg-pink-500/20 border-pink-400 text-pink-300"
                        : "bg-white/10 border-gray-600 text-gray-300 hover:bg-pink-500/10 hover:border-pink-500"
                    }`}
                  >
                    <Venus className="w-5 h-5" /> หญิง
                  </button>
                </div>
                {errors['gender_id'] && <p className="text-sm text-red-400 mt-1">{errors['gender_id']}</p>}
              </div>
            </div>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <Scale className="w-7 h-7 mr-3 text-purple-400" />
              ข้อมูลทางกาย
            </h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-300 font-semibold mb-2">น้ำหนัก (กก.)</label>
                <div className="relative">
                  <Scale className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="weight"
                    step="0.1"
                    value={formData.weight ?? ""}
                    onChange={handleChange}
                    placeholder="น้ำหนัก (กก.)"
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['weight'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                    required
                  />
                </div>
                {errors['weight'] && <p className="text-sm text-red-400 mt-1">{errors['weight']}</p>}
              </div>
              
              <div>
                <label className="block text-gray-300 font-semibold mb-2">ส่วนสูง (ซม.)</label>
                <div className="relative">
                  <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="height"
                    value={formData.height ?? ""}
                    onChange={handleChange}
                    placeholder="ส่วนสูง (ซม.)"
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['height'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                    required
                  />
                </div>
                {errors['height'] && <p className="text-sm text-red-400 mt-1">{errors['height']}</p>}
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-2">เปอร์เซ็นต์ไขมัน (%)</label>
                <div className="relative">
                  <Activity className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="body_fat"
                    value={formData.body_fat ?? ""}
                    onChange={handleChange}
                    placeholder="เปอร์เซ็นต์ไขมัน (เลขจำนวนเต็ม)"
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['body_fat'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                  />
                </div>
                {errors['body_fat'] && <p className="text-sm text-red-400 mt-1">{errors['body_fat']}</p>}
              </div>

              <div className="flex items-center">
                <div className="p-4 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-xl border border-green-500/30 w-full">
                  <p className="text-gray-300 text-sm">BMI (คำนวณอัตโนมัติ):</p>
                  <p className="text-white text-xl font-bold">
                    {(() => {
                      if (formData.height && formData.weight && !errors.height && !errors.weight) {
                        const h = (formData.height as number) / 100;
                        const bmi = ((formData.weight as number) / (h * h));
                        return bmi ? bmi.toFixed(2) : '-';
                      }
                      return '-';
                    })()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <Stethoscope className="w-7 h-7 mr-3 text-purple-400" />
              สัญญาณชีพ
            </h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-300 font-semibold mb-2">ความดันซิสโตลิก (mmHg)</label>
                <div className="relative">
                  <Heart className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="systolic"
                    value={formData.systolic ?? ""}
                    onChange={handleChange}
                    placeholder="ค่าบน (เช่น 120)"
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['systolic'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                  />
                </div>
                {errors['systolic'] && <p className="text-sm text-red-400 mt-1">{errors['systolic']}</p>}
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-2">ความดันไดแอสโตลิก (mmHg)</label>
                <div className="relative">
                  <Heart className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="diastolic"
                    value={formData.diastolic ?? ""}
                    onChange={handleChange}
                    placeholder="ค่าล่าง (เช่น 80)"
                    className={`w-full pl-12 pr-4 py-3 bg-white/10 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-300 ${
                      errors['diastolic'] ? 'border-red-400 focus:ring-red-400/30' : 'border-gray-600 focus:border-purple-400 focus:ring-purple-400/30'
                    }`}
                  />
                </div>
                {errors['diastolic'] && <p className="text-sm text-red-400 mt-1">{errors['diastolic']}</p>}
              </div>
            </div>

            <div className="mt-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl border border-blue-500/30">
              <p className="text-gray-300 text-sm">
                💡 ข้อมูลความดันโลหิต (ไม่บังคับ) จะช่วยให้เราประเมินสุขภาพหัวใจและหลอดเลือดของคุณได้ดีขึ้น
              </p>
            </div>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <Target className="w-7 h-7 mr-3 text-purple-400" />
              โรคประจำตัวและความยินยอม
            </h3>
            
            <div>
              <label className="block text-gray-300 font-semibold mb-2">โรคประจำตัว (ไม่บังคับ)</label>
              
              <div className="relative">
                <div
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full p-3 bg-white/10 border border-gray-600 rounded-xl text-white cursor-pointer flex items-center justify-between transition-all duration-300 hover:border-purple-400"
                >
                  <span>
                    {selectedDiseases.length === 0
                      ? "เลือกโรคประจำตัว (ถ้ามี)"
                      : `เลือกแล้ว ${selectedDiseases.length} โรค`
                    }
                  </span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </div>

                {isDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-gray-600 rounded-xl shadow-lg z-10 max-h-60 overflow-y-auto">
                    {chronicDiseases.length === 0 ? (
                      <div className="p-4 text-gray-400 text-center">ไม่พบข้อมูลโรคประจำตัว</div>
                    ) : (
                      chronicDiseases.map((disease) => (
                        <div
                          key={disease.ID}
                          onClick={() => handleDiseaseToggle(disease.name)}
                          className="flex items-center justify-between p-3 hover:bg-purple-500/20 cursor-pointer transition-colors border-b border-gray-700 last:border-b-0 text-white"
                        >
                          <span>{disease.name}</span>
                          {selectedDiseases.includes(disease.name) && (
                            <Check className="w-5 h-5 text-purple-400" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {selectedDiseases.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {selectedDiseases.map((disease) => (
                    <div
                      key={disease}
                      className="bg-purple-500/20 text-purple-300 px-3 py-1 rounded-full text-sm flex items-center gap-2 border border-purple-500/30"
                    >
                      <span>{disease}</span>
                      <button
                        type="button"
                        onClick={() => removeDiseaseTag(disease)}
                        className="hover:bg-purple-500/30 rounded-full p-1 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`p-4 rounded-xl border transition-all ${errors['consent'] ? 'bg-red-500/20 border-red-500/30' : 'bg-green-500/20 border-green-500/30'}`}>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => {
                      setAcceptedPrivacy(e.target.checked);
                      setErrors(prev => ({...prev, consent: ''}));
                  }}
                  className="mt-1 w-4 h-4 text-purple-600 bg-transparent border-gray-400 rounded focus:ring-purple-500"
                />
                <div>
                  <div className="text-sm text-gray-300">
                    ฉันยอมรับให้ระบบเก็บและประมวลผลข้อมูลส่วนบุคคลและข้อมูลเกี่ยวกับร่างกายตามนโยบายความเป็นส่วนตัว (PDPA)
                  </div>
                  <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-sm text-purple-400 underline hover:text-purple-300">
                    อ่านนโยบายความเป็นส่วนตัว
                  </a>
                  {errors['consent'] && <p className="text-sm text-red-400 mt-1">{errors['consent']}</p>}
                </div>
              </label>
            </div>

            <div className="p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl border border-blue-500/30">
              <p className="text-gray-300 text-sm">
                🔒 ข้อมูลสุขภาพของคุณจะถูกเก็บรักษาอย่างปลอดภัยและใช้เพื่อให้คำแนะนำที่เหมาะสมกับคุณเท่านั้น
              </p>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="flex items-center px-4 py-2 text-gray-300 hover:text-white transition-colors duration-300"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            กลับไปหน้าแรก
          </button>
          
          <div className="text-gray-400">
            ขั้นตอนที่ {currentStep} จาก {totalSteps}
          </div>
        </div>

        <div className="mb-12">
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 md:p-12 border border-gray-600/30">
            <form onSubmit={handleSubmit}>
              {renderStep()}
              
              <div className="flex justify-between items-center mt-12">
                <button
                  type="button"
                  onClick={prevStep}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${                   currentStep === 1
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gray-700 text-white hover:bg-gray-600'
                  }`}
                  disabled={currentStep === 1}
                >
                  ย้อนกลับ
                </button>
                
                {currentStep === totalSteps ? (
                  <button
                    type="submit"
                    disabled={!isFormValid}
                    className={`flex items-center px-8 py-3 font-semibold rounded-xl transform hover:scale-105 transition-all duration-300 shadow-lg ${
                      isFormValid
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
                        : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Save className="w-5 h-5 mr-2" />
                    บันทึกข้อมูลสุขภาพ
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transform hover:scale-105 transition-all duration-300 shadow-lg"
                  >
                    ขั้นตอนถัดไป
                  </button>
                )}
              </div>

              {message && (
                <div className={`mt-6 p-4 rounded-xl text-center font-medium ${
                  message.includes('สำเร็จ')
                    ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                    : 'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {message}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
            {loading && (
              <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-purple-500 border-solid"></div>
                <p className="mt-4 text-white text-lg font-semibold">กำลังโหลด...</p>
              </div>
            )}
    </div>
  );
};

export default HealthStatSubmission;

