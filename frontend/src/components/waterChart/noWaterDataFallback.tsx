import React from 'react';
import { Droplets, ArrowLeft } from 'lucide-react';
import { useTheme } from '../../ThemeProvider';

interface NoDataFallbackProps {
  onReturn?: () => void;
}

export default function NoDataFallback({ onReturn }: NoDataFallbackProps) {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  return (
    // เพิ่ม relative และ overflow-hidden ที่ container หลัก
    <div className={`relative min-h-screen flex items-center justify-center p-4 transition-colors duration-300 overflow-hidden ${
      isDarkMode 
        ? 'bg-gradient-to-br from-gray-900 to-gray-800'
        : 'bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50'
    }`}>
      {/* Subtle Background Pattern (ย้ายมาไว้ข้างนอกสุดเพื่อให้เป็นพื้นหลังจริงๆ) */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {/* วงกลมมุมขวาบน */}
        <div className={`absolute top-0 right-0 w-96 h-96 -translate-y-1/2 translate-x-1/2 rounded-full transition-colors duration-300 ${
          isDarkMode ? 'bg-cyan-400/10 mix-blend-lighten' : 'bg-blue-100/50 mix-blend-multiply'
        }`}></div>
        {/* วงกลมมุมซ้ายล่าง */}
        <div className={`absolute bottom-0 left-0 w-96 h-96 translate-y-1/2 -translate-x-1/2 rounded-full transition-colors duration-300 ${
          isDarkMode ? 'bg-blue-400/10 mix-blend-lighten' : 'bg-cyan-100/50 mix-blend-multiply'
        }`}></div>
      </div>

      {/* Content */}
      <div className="max-w-md w-full text-center relative z-10">
        {/* Water Drop Icon with Animation */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className={`absolute -inset-2 rounded-full blur-xl animate-pulse ${
              isDarkMode ? 'bg-cyan-500/20' : 'bg-blue-400/30'
            }`}></div>
            <div className={`relative rounded-full p-6 shadow-2xl ${
              isDarkMode 
                ? 'bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/20' 
                : 'bg-gradient-to-br from-blue-400 to-cyan-500'
            }`}>
              <Droplets className="w-12 h-12 text-white" />
            </div>
          </div>
        </div>

        {/* Main Message */}
        <div className="mb-8 space-y-4">
          <h2 className={`text-2xl md:text-3xl font-bold leading-tight ${
            isDarkMode ? 'text-gray-200' : 'text-gray-800'
          }`}>
            ยังไม่มีบันทึกการดื่มน้ำ
          </h2>
          <p className={`text-base md:text-lg leading-relaxed ${
            isDarkMode ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Start tracking your hydration journey and see your progress here.
          </p>
        </div>

        {/* Decorative Elements */}
        <div className="mb-8 flex justify-center space-x-2">
          <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-cyan-600' : 'bg-blue-300'}`}></div>
          <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-cyan-500' : 'bg-cyan-300'}`} style={{ animationDelay: '0.1s' }}></div>
          <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-teal-400' : 'bg-teal-300'}`} style={{ animationDelay: '0.2s' }}></div>
        </div>

        {/* Return Button */}
        <button
          onClick={onReturn}
          className={`group inline-flex items-center justify-center space-x-2 font-medium px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 border ${
            isDarkMode
              ? 'bg-gray-800/50 text-gray-300 border-gray-700 hover:bg-gray-700/70 hover:border-gray-600'
              : 'bg-white/80 text-gray-700 border-gray-200 hover:bg-white'
          }`}
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200" />
          <span>Go Back</span>
        </button>
      </div>
    </div>
  );
}
