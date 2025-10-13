import React, { useState } from 'react';
import { Activity, Apple, Zap, Heart, Target, Sparkles } from 'lucide-react';
import HealthStatSubmission from '../healthstats/healthStatSubmission';

// สมมติว่าคุณมี custom hook สำหรับจัดการ Dark Mode
const useDarkMode = () => {
  const [isDarkMode, setIsDarkMode] = useState(true); // ตั้งค่าเริ่มต้นเป็น dark mode
  return { value: isDarkMode };
};

const HealthIntro: React.FC = () => {
  const [showSubmission, setShowSubmission] = useState(false);
  const darkMode = useDarkMode(); // ตรวจสอบสถานะ Dark Mode

  const benefits = [
    {
      icon: <Heart className="w-8 h-8" />,
      title: "สุขภาพหัวใจและหลอดเลือด",
      description: "เสริมสร้างหัวใจและปรับปรุงการไหลเวียนโลหิต",
      color: "text-red-500 dark:text-red-400"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "เพิ่มพลังงาน",
      description: "รู้สึกกระปรี้กระเปร่าและมีพลังงานตลอดทั้งวัน",
      color: "text-yellow-500 dark:text-yellow-400"
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: "การจัดการน้ำหนัก",
      description: "รักษาน้ำหนักและองค์ประกอบร่างกายให้แข็งแรง",
      color: "text-green-500 dark:text-green-400"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "สุขภาพจิตที่ดี",
      description: "ลดความเครียดและเพิ่มความปลอดโปร่งทางจิตใจ",
      color: "text-sky-500 dark:text-sky-400"
    }
  ];

  if (showSubmission) {
    return <HealthStatSubmission onBack={() => setShowSubmission(false)} />;
  }

  return (
    // พื้นหลัง: ขาวนวลสำหรับ Light Mode, น้ำเงินเข้มสำหรับ Dark Mode
    <div className="min-h-screen bg-gray-50 dark:bg-[#0D1117] text-gray-800 dark:text-gray-200 transition-colors duration-500">
      <div className="relative z-10">
        {/* ส่วน Hero */}
        <div className="container mx-auto px-4 sm:px-6 pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="animate-fade-in">
            <div className="flex items-center justify-center mb-6">
              <Activity className="w-12 h-12 md:w-16 md:h-16 text-emerald-500 dark:text-emerald-400 animate-bounce" />
              <Apple className="w-10 h-10 md:w-12 md:h-12 text-green-500 dark:text-green-400 ml-4 animate-pulse" />
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-4 md:mb-6 leading-tight text-gray-900 dark:text-white">
              พลิกโฉม
              {/* Gradient สีเขียว-ฟ้า สื่อถึงความสดใส */}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-sky-500 dark:from-emerald-400 dark:to-sky-400"> สุขภาพของคุณ</span>
            </h1>
            
            <p className="text-lg sm:text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-10 md:mb-12 max-w-3xl mx-auto">
              ค้นพบความสมดุลที่สมบูรณ์แบบระหว่างการออกกำลังกายและโภชนาการ เพื่อปลดล็อกศักยภาพสูงสุดของร่างกาย
            </p>
          </div>
        </div>

        {/* ตารางคุณประโยชน์ */}
        <div className="container mx-auto px-4 sm:px-6 mb-16 md:mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 md:mb-12 text-gray-900 dark:text-white">
            ทำไมสุขภาพจึงสำคัญ
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                // การ์ด: มีเงาและเส้นขอบที่ชัดเจนขึ้นเมื่อ hover
                className="group bg-white dark:bg-gray-800/50 rounded-2xl p-6 border border-gray-200 dark:border-gray-700/50 shadow-sm hover:shadow-xl hover:border-emerald-400 dark:hover:border-emerald-500 transition-all duration-300 transform hover:-translate-y-2"
              >
                <div className={`inline-flex p-3 rounded-xl bg-gray-100 dark:bg-gray-900/50 mb-4 group-hover:scale-110 transition-transform duration-300 ${benefit.color}`}>
                  {benefit.icon}
                </div>
                
                <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
                  {benefit.title}
                </h3>
                
                <p className="text-gray-600 dark:text-gray-400">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ส่วน Call to Action */}
        <div className="container mx-auto px-4 sm:px-6 pb-16 md:pb-20 text-center">
          <div className="bg-gradient-to-r from-emerald-50 to-sky-50 dark:from-emerald-900/30 dark:to-sky-900/30 rounded-3xl p-8 md:p-12 border border-gray-200 dark:border-gray-700/50">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 md:mb-6 text-gray-900 dark:text-white">
              พร้อมที่จะเริ่มต้นการเดินทางของคุณแล้วหรือยัง?
            </h2>
            
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
              ติดตามความคืบหน้า ตั้งเป้าหมาย และค้นพบคำแนะนำที่เหมาะกับคุณ
            </p>
            
            <button
              onClick={() => setShowSubmission(true)}
              // ปุ่ม: Gradient สีเขียว-ฟ้าที่โดดเด่น
              className="group relative inline-flex items-center px-8 py-3 md:px-12 md:py-4 text-lg md:text-xl font-bold text-white bg-gradient-to-r from-emerald-500 to-sky-600 rounded-full transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-emerald-500/30 dark:hover:shadow-emerald-400/20"
            >
              <span className="mr-3">เริ่มต้นทันที</span>
              <Zap className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" />
            </button>
            
            <div className="flex flex-col sm:flex-row items-center justify-center mt-8 space-y-4 sm:space-y-0 sm:space-x-8 text-gray-500 dark:text-gray-400">
              <div className="flex items-center">
                <Heart className="w-5 h-5 text-red-400 mr-2" />
                <span>ติดตามสุขภาพ</span>
              </div>
              <div className="flex items-center">
                <Target className="w-5 h-5 text-green-400 mr-2" />
                <span>ตั้งเป้าหมาย</span>
              </div>
              <div className="flex items-center">
                <Sparkles className="w-5 h-5 text-yellow-400 mr-2" />
                <span>เคล็ดลับส่วนตัว</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthIntro;
