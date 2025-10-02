import { useState, useEffect } from 'react';
import { CreateHealthStats, LeaderboardPayload, FormErrors } from '../../../interface/healthstats';
import { format } from 'date-fns';

export const useHealthForm = (userId: string | null) => {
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

  const [pointData, setPointData] = useState<LeaderboardPayload>({
    point: 0,
    user_id: 0,
    accessory_id: 1,
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Set user ID when available
  useEffect(() => {
    if (userId) {
      const numericId = parseInt(userId);
      if (!isNaN(numericId)) {
        setFormData(prev => ({ ...prev, user_id: numericId }));
        setPointData(prev => ({ ...prev, user_id: numericId }));
      }
    }
  }, [userId]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Required field validation
    if (!formData.age || formData.age < 1 || formData.age > 150) {
      newErrors.age = 'กรุณากรอกอายุที่ถูกต้อง (1-150 ปี)';
    }

    if (!formData.weight || formData.weight < 1 || formData.weight > 500) {
      newErrors.weight = 'กรุณากรอกน้ำหนักที่ถูกต้อง (1-500 กก.)';
    }

    if (!formData.height || formData.height < 50 || formData.height > 300) {
      newErrors.height = 'กรุณากรอกส่วนสูงที่ถูกต้อง (50-300 ซม.)';
    }

    if (formData.gender_id === -1) {
      newErrors.gender_id = 'กรุณาเลือกเพศ';
    }

    // Blood pressure validation
    if (formData.systolic && (formData.systolic < 50 || formData.systolic > 300)) {
      newErrors.systolic = 'ความดันซิสโตลิกควรอยู่ระหว่าง 50-300 mmHg';
    }

    if (formData.diastolic && (formData.diastolic < 30 || formData.diastolic > 200)) {
      newErrors.diastolic = 'ความดันไดแอสโตลิกควรอยู่ระหว่าง 30-200 mmHg';
    }

    // Body fat validation
    if (formData.body_fat && (formData.body_fat < 1 || formData.body_fat > 50)) {
      newErrors.body_fat = 'เปอร์เซ็นต์ไขมันควรอยู่ระหว่าง 1-50%';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const updateFormData = (field: keyof CreateHealthStats, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const calculateBMI = () => {
    if (formData.height && formData.weight) {
      const heightInMeters = formData.height / 100;
      const bmi = parseFloat((formData.weight / (heightInMeters * heightInMeters)).toFixed(2));
      setFormData(prev => ({ ...prev, bmi }));
      return bmi;
    }
    return null;
  };

  return {
    formData,
    pointData,
    errors,
    validateForm,
    updateFormData,
    calculateBMI,
    setErrors
  };
};