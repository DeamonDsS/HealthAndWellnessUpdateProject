import React, { useState, useRef } from 'react';
import { Upload, Camera, Dumbbell, Apple, Send, X, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { CreateDailysubmission, UploadSubmission } from '../../services/dailysubmission';
import { useUserID } from '../pub/decodetoken';
import { GetTodayDailyLogByUserId } from '../../services/dailylogs';
import { CreateNotification } from '../../services/notification';
import { useUserName } from '../pub/decodetoken';


interface HealthSubmissionProps {
  onSubmit?: (data: {
    type: 'exercise' | 'food';
    imageFile: File | null;
    description: string;
  }) => void;
  onClose: () => void;
}


const GetSubmissionTypeName = (type: string): string => {
  switch (type) {
    case 'exercise':
      return 'การออกกำลังกาย';
    case 'food':
      return 'การบันทึกอาหาร';
    default:
      return 'ข้อมูลสุขภาพ';
  }
};

const HealthSubmission: React.FC<HealthSubmissionProps> = ({ onSubmit, onClose }) => {
  const [selectedType, setSelectedType] = useState<'exercise' | 'food' | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  
  const userId = useUserID() ?? "0";
  const SenderName = useUserName();
  const numericId = parseInt(userId);

  const handleTypeSelect = (type: 'exercise' | 'food') => {
    setSelectedType(type);
    // Reset form when switching types
    setImageFile(null);
    setImagePreview(null);
    setDescription('');
    setError(null);
  };

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setError(null);
    } else {
      setError('Please select a valid image file (JPG, PNG, WebP)');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedType || !imageFile || !numericId) {
      setError('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // First, get today's daily log for the user
      const dailyLogResponse = await GetTodayDailyLogByUserId(numericId);
      if (!dailyLogResponse || !dailyLogResponse.data || !dailyLogResponse.data.dailylog_id) {
        setError('No daily log found for today. Please create a daily log first.');
        setIsSubmitting(false);
        return;
      }
        
      const dailyLogId = dailyLogResponse.data.dailylog_id;
      

     // Upload the image first
    const formData = new FormData();
    formData.append('file', imageFile);

    // ใช้ destructuring เพื่อดึง data ออกมา
    const uploadData = await UploadSubmission(userId, formData);
    
    // เปลี่ยนการตรวจสอบจาก .image_url เป็น .url
    if (!uploadData || !uploadData.url) {
        throw new Error('Failed to upload image or get image URL');
    }

    // Create the daily submission
    const submissionPayload = {
        user_id: numericId,
        type: selectedType,
        image_url: uploadData.url, // <-- เข้าถึงได้โดยตรง
        description: description.trim(),
        status_id: 14,
        dailylog_id: dailyLogId,
    };

      const submissionResponse = await CreateDailysubmission(submissionPayload);
      
      
      if (submissionResponse && submissionResponse.status >= 200 && submissionResponse.status < 300) {
        // Success
        setIsSubmitted(true);
        
        // Call the optional onSubmit callback
        onSubmit?.({
          type: selectedType,
          imageFile,
          description
        });

         const notificationContent = {
                  key: "training_request",
                  options: {
                    senderName: SenderName,
                    submissionType: GetSubmissionTypeName(submissionResponse.data.data.type),
                  },
                };
        
      if (numericId != 1) {
          await CreateNotification({
              content: JSON.stringify(notificationContent),
              target_id: submissionResponse.ID,
              user_id: numericId,
              receiver_id: 2,
              target_type_id: 10,
              link: FNUrl + "/admin/dashboard/submission",
            });
          }

        setTimeout(() => {
          onClose(); // <--- เรียกฟังก์ชันนี้
        }, 2000); // รอ 2 วินาทีเพื่อให้ผู้ใช้เห็นข้อความ "Success" ก่อน

        // Reset form after 2 seconds
        setTimeout(() => {
          setSelectedType(null);
          setImageFile(null);
          setImagePreview(null);
          setDescription('');
          setIsSubmitted(false);
          setIsSubmitting(false);
        }, 2000);
        
      } else {
        throw new Error(submissionResponse?.data?.message || 'Failed to create submission');
      }

    } catch (error: any) {
      console.error('Submission error:', error);
      setError(error.message || 'An error occurred while submitting. Please try again.');
      setIsSubmitting(false);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setError(null);
  };

  // Validate user ID
  if (!userId || userId === "0") {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-red-50 rounded-3xl shadow-2xl p-8 text-center">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-12 h-12 text-red-600" />
          </div>
          <h3 className="text-2xl font-bold text-red-900 mb-2">Authentication Required</h3>
          <p className="text-red-600">Please log in to submit your health data.</p>
        </div>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-3xl shadow-2xl p-8 text-center">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Submission Successful!</h3>
          <p className="text-gray-600">Your {selectedType} entry has been submitted for review.</p>
        </div>
      </div>
    );
  }

  return (
    
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white text-center">
          <h2 className="text-3xl font-bold mb-2">บันทึกกิจกรรมประจำวัน</h2> {/* Daily Health Submission */}
          <p className="text-blue-100">Share your exercise or food journey</p>
        </div>

        {/* ✅✅✅ 3. เพิ่มปุ่ม Close ที่ Header ✅✅✅ */}
          {/* <button
            onClick={onClose}
            className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
            aria-label="Close submission form"
          >
            <X className="w-6 h-6 text-black" />
          </button> */}
      
        <div className="p-8">
          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                <p className="text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Type Selection */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">What would you like to share?</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => handleTypeSelect('exercise')}
                disabled={isSubmitting}
                className={`relative p-6 rounded-2xl border-2 transition-all duration-300 group hover:scale-105 ${
                  selectedType === 'exercise'
                    ? 'border-orange-500 bg-orange-50 shadow-lg'
                    : 'border-gray-200 hover:border-orange-300 hover:bg-orange-50'
                } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex flex-col items-center">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-colors ${
                    selectedType === 'exercise' ? 'bg-orange-500' : 'bg-gray-100 group-hover:bg-orange-400'
                  }`}>
                    <Dumbbell className={`w-8 h-8 ${
                      selectedType === 'exercise' ? 'text-white' : 'text-gray-600 group-hover:text-white'
                    }`} />
                  </div>
                  <span className="font-semibold text-gray-800">Exercise</span>
                  <span className="text-sm text-gray-500 mt-1">Workout photos & progress</span>
                </div>
              </button>

              <button
                onClick={() => handleTypeSelect('food')}
                disabled={isSubmitting}
                className={`relative p-6 rounded-2xl border-2 transition-all duration-300 group hover:scale-105 ${
                  selectedType === 'food'
                    ? 'border-green-500 bg-green-50 shadow-lg'
                    : 'border-gray-200 hover:border-green-300 hover:bg-green-50'
                } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex flex-col items-center">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-colors ${
                    selectedType === 'food' ? 'bg-green-500' : 'bg-gray-100 group-hover:bg-green-400'
                  }`}>
                    <Apple className={`w-8 h-8 ${
                      selectedType === 'food' ? 'text-white' : 'text-gray-600 group-hover:text-white'
                    }`} />
                  </div>
                  <span className="font-semibold text-gray-800">Food</span>
                  <span className="text-sm text-gray-500 mt-1">Meals & nutrition tracking</span>
                </div>
              </button>
            </div>
          </div>

          {/* Form */}
          {selectedType && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Image Upload */}
              <div>
                <label className="block text-lg font-semibold text-gray-800 mb-3">
                  Upload Photo *
                </label>
                
                {!imagePreview ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 cursor-pointer group hover:bg-gray-50 ${
                      isDragOver 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-300'
                    } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                    onClick={() => !isSubmitting && fileInputRef.current?.click()}
                  >
                    <div className="flex flex-col items-center">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors ${
                        selectedType === 'exercise' ? 'bg-orange-100' : 'bg-green-100'
                      }`}>
                        {isDragOver ? (
                          <Upload className={`w-8 h-8 ${
                            selectedType === 'exercise' ? 'text-orange-600' : 'text-green-600'
                          }`} />
                        ) : (
                          <Camera className={`w-8 h-8 ${
                            selectedType === 'exercise' ? 'text-orange-600' : 'text-green-600'
                          }`} />
                        )}
                      </div>
                      <h4 className="text-lg font-semibold text-gray-800 mb-2">
                        {isDragOver ? 'Drop your image here' : 'Upload your photo'}
                      </h4>
                      <p className="text-gray-500 mb-4">
                        Drag and drop or click to select
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 text-sm text-gray-400">
                        <span className="bg-gray-100 px-3 py-1 rounded-full">JPG</span>
                        <span className="bg-gray-100 px-3 py-1 rounded-full">PNG</span>
                        <span className="bg-gray-100 px-3 py-1 rounded-full">WebP</span>
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => e.target.files && handleFileSelect(e.target.files[0])}
                      className="hidden"
                      disabled={isSubmitting}
                    />
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-64 object-cover"
                    />
                    {!isSubmitting && (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-3 right-3 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="block text-lg font-semibold text-gray-800 mb-3">
                  Description
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={selectedType === 'exercise' 
                    ? "Describe your workout, sets, reps, or how you felt..." 
                    : "Describe your meal, ingredients, or nutritional goals..."
                  }
                  rows={4}
                  disabled={isSubmitting}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!imageFile || isSubmitting}
                className={`w-full py-4 px-6 rounded-xl font-semibold text-white transition-all duration-300 flex items-center justify-center gap-3 ${
                  imageFile && !isSubmitting
                    ? selectedType === 'exercise'
                      ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 hover:shadow-lg'
                      : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 hover:shadow-lg'
                    : 'bg-gray-300 cursor-not-allowed'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Submit {selectedType === 'exercise' ? 'Exercise' : 'Food'} Entry
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default HealthSubmission;