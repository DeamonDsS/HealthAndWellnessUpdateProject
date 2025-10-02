import React, { useState } from 'react';
import { ChevronDown, Check, X, Loader2 } from 'lucide-react';
import { ChronicDisease } from '../../interface/healthstats';

interface ChronicDiseaseSelectorProps {
  diseases: ChronicDisease[];
  selectedDiseases: string[];
  onSelectionChange: (diseases: string[]) => void;
  loading?: boolean;
  error?: string;
}

export const ChronicDiseaseSelector: React.FC<ChronicDiseaseSelectorProps> = ({
  diseases,
  selectedDiseases,
  onSelectionChange,
  loading = false,
  error = null
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleDiseaseToggle = (diseaseName: string) => {
    const newSelection = selectedDiseases.includes(diseaseName)
      ? selectedDiseases.filter(d => d !== diseaseName)
      : [...selectedDiseases, diseaseName];
    
    onSelectionChange(newSelection);
  };

  const removeDiseaseTag = (diseaseName: string) => {
    onSelectionChange(selectedDiseases.filter(d => d !== diseaseName));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
        <span className="ml-2 text-gray-600">กำลังโหลดข้อมูล...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Multi-select Dropdown */}
      <div className="relative">
        <div
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`w-full p-3 border rounded-xl bg-white cursor-pointer flex items-center justify-between transition-all duration-200 ${
            isDropdownOpen ? 'border-orange-400 ring-2 ring-orange-200' : 'border-gray-300 hover:border-orange-400'
          }`}
        >
          <span className="text-gray-700">
            {selectedDiseases.length === 0 
              ? "เลือกโรคประจำตัว (ไม่บังคับ)" 
              : `เลือกแล้ว ${selectedDiseases.length} โรค`
            }
          </span>
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
            isDropdownOpen ? 'rotate-180' : ''
          }`} />
        </div>

        {/* Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-60 overflow-y-auto">
            {diseases.length === 0 ? (
              <div className="p-4 text-gray-500 text-center">ไม่พบข้อมูลโรคประจำตัว</div>
            ) : (
              diseases.map((disease) => (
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
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">โรคประจำตัวที่เลือก:</p>
          <div className="flex flex-wrap gap-2">
            {selectedDiseases.map((disease) => (
              <div
                key={disease}
                className="bg-orange-100 text-orange-800 px-3 py-2 rounded-full text-sm flex items-center gap-2 transition-all duration-200 hover:bg-orange-200"
              >
                <span>{disease}</span>
                <button
                  type="button"
                  onClick={() => removeDiseaseTag(disease)}
                  className="hover:bg-orange-300 rounded-full p-1 transition-colors"
                  aria-label={`ลบ ${disease}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};