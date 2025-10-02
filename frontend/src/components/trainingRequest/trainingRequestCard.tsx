// src/components/training/TrainingRequestCard.tsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { FileText } from "lucide-react";
import { useTheme } from "../../ThemeProvider";

const TrainingRequestCard: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  return (
    <div
      onClick={() => navigate("/training-request")}
      className={`cursor-pointer rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-4 flex flex-col justify-center items-center text-center 
                  ${isDarkMode 
                    ? 'bg-gray-700 border-gray-600 hover:bg-gray-600' // <-- ทำให้สว่างขึ้นและมี hover effect
                    : 'bg-white border-gray-200 hover:shadow-xl'}`}
    >
      <FileText className="w-10 h-10 text-purple-500 mb-3" />
      <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-gray-50' : 'text-gray-800'}`}>
        Training Request
      </h2>
      <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
        ส่งคำร้องสำหรับการจัดโครงการ
      </p>
    </div>
  );
};

export default TrainingRequestCard;
