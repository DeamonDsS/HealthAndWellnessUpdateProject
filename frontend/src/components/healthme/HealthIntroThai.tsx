import React, { useState } from 'react';
import { Activity, Apple, Zap, Heart, Target, Sparkles } from 'lucide-react';
import HealthStatSubmission from '../healthstats/healthStatSubmission';


const HealthIntroThai: React.FC = () => {
  const [showSubmission, setShowSubmission] = useState(false);

  const benefits = [
    {
      icon: <Heart className="w-8 h-8" />,
      title: "สุขภาพหัวใจและหลอดเลือด",
      description: "เสริมสร้างหัวใจและปรับปรุงการไหลเวียนโลหิต",
      color: "from-red-400 to-pink-500"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "เพิ่มพลังงาน",
      description: "รู้สึกกระปรี้กระเปร่ามากขึ้นตลอดทั้งวัน",
      color: "from-yellow-400 to-orange-500"
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: "การจัดการน้ำหนัก",
      description: "รักษาน้ำหนักและองค์ประกอบของร่างกายให้แข็งแรง",
      color: "from-green-400 to-emerald-500"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "สุขภาพจิตที่ดี",
      description: "ลดความเครียดและเพิ่มความปลอดโปร่งทางจิตใจ",
      color: "from-purple-400 to-indigo-500"
    }
  ];

  
  if (showSubmission) {
    return <HealthStatSubmission onBack={() => setShowSubmission(false)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10">
        {/* Hero Section */}
        <div className="container mx-auto px-6 pt-20 pb-16 text-center">
          <div className="animate-fade-in">
            <div className="flex items-center justify-center mb-6">
              <div className="relative">
                <Activity className="w-16 h-16 text-purple-400 animate-bounce" />
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
              </div>
              <Apple className="w-12 h-12 text-green-400 ml-4 animate-pulse" />
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              พลิกโฉม
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"> สุขภาพของคุณ</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-3xl mx-auto">
              ค้นพบความสมดุลที่สมบูรณ์แบบของการออกกำลังกายและโภชนาการเพื่อปลดล็อกศักยภาพสูงสุดของร่างกาย
            </p>
          </div>
        </div>

        {/* Benefits Grid */}
        <div className="container mx-auto px-6 mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12">
            ทำไมสุขภาพจึงสำคัญ
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="group relative bg-white/10 backdrop-blur-sm rounded-2xl p-6 hover:bg-white/20 transition-all duration-500 transform hover:-translate-y-2 hover:scale-105"
              >
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-r ${benefit.color} mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <div className="text-white">
                    {benefit.icon}
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold text-white mb-3">
                  {benefit.title}
                </h3>
                
                <p className="text-gray-300">
                  {benefit.description}
                </p>
                
                {/* Hover Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Nutrition Stats */}
        {/* <div className="container mx-auto px-6 mb-20">
          <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12">
              สารอาหารที่จำเป็น
            </h2>
            
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                {nutrients.map((nutrient, index) => (
                  <div key={index} className="group">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-white font-semibold">{nutrient.name}</span>
                      <span className="text-gray-300">{nutrient.percentage}%</span>
                    </div>
                    
                    <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full ${nutrient.color} transition-all duration-1000 ease-out transform group-hover:scale-105`}
                        style={{
                          width: `${nutrient.percentage}%`,
                          animation: `slideIn 1s ease-out ${index * 0.2}s both`
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="text-center">
                <div className="relative inline-block">
                  <div className="w-48 h-48 rounded-full bg-gradient-to-r from-green-400 to-blue-500 p-1 animate-spin-slow">
                    <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-4xl font-bold text-white mb-2">100%</div>
                        <div className="text-gray-300">สมดุล</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="absolute -top-4 -right-4 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
                    <Sparkles className="w-4 h-4 text-yellow-900" />
                  </div>
                </div>
                
                <p className="text-gray-300 mt-6 text-lg">
                  โภชนาการที่เหมาะสมช่วยเพิ่มพลังในการออกกำลังกายและเร่งการฟื้นตัว
                </p>
              </div>
            </div>
          </div>
        </div> */}

        {/* Call to Action */}
        <div className="container mx-auto px-6 pb-20 text-center">
          <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-lg rounded-3xl p-12 border border-purple-500/30">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              พร้อมที่จะเริ่มต้นการเดินทางของคุณแล้วหรือยัง?
            </h2>
            
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              ติดตามความคืบหน้า ตั้งเป้าหมาย และค้นพบคำแนะนำส่วนบุคคลตามโปรไฟล์สุขภาพเฉพาะของคุณ
            </p>
            
            <button
              onClick={() => setShowSubmission(true)}
              className="group relative inline-flex items-center px-12 py-4 text-xl font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 rounded-full hover:from-purple-700 hover:to-pink-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-2xl"
            >
              <span className="mr-3">เริ่มต้นเลย</span>
              <Zap className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" />
              
              {/* Button Glow Effect */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 opacity-0 group-hover:opacity-30 blur-xl transition-opacity duration-300"></div>
            </button>
            
            <div className="flex items-center justify-center mt-8 space-x-8 text-gray-400">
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
                <span>เคล็ดลับส่วนบุคคล</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthIntroThai;
