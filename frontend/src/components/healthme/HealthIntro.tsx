import React, { useState } from 'react';
import { Activity, Apple, Zap, Heart, Target, Sparkles } from 'lucide-react';
import HealthStatSubmission from '../healthstats/healthStatSubmission';

const HealthIntro: React.FC = () => {
  const [showSubmission, setShowSubmission] = useState(false);

  const benefits = [
    {
      icon: <Heart className="w-8 h-8" />,
      title: "Cardiovascular Health",
      description: "Strengthen your heart and improve circulation",
      color: "from-red-400 to-pink-500"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Energy Boost",
      description: "Feel more energized throughout the day",
      color: "from-yellow-400 to-orange-500"
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: "Weight Management",
      description: "Maintain a healthy weight and body composition",
      color: "from-green-400 to-emerald-500"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "Mental Wellness",
      description: "Reduce stress and improve mental clarity",
      color: "from-purple-400 to-indigo-500"
    }
  ];

  if (showSubmission) {
    return <HealthStatSubmission onBack={() => setShowSubmission(false)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 overflow-x-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10">
        {/* Hero Section */}
        <div className="container mx-auto px-4 sm:px-6 pt-16 pb-12 md:pt-20 md:pb-16 text-center">
          <div className="animate-fade-in">
            <div className="flex items-center justify-center mb-6">
              <div className="relative">
                <Activity className="w-12 h-12 md:w-16 md:h-16 text-purple-400 animate-bounce" />
                <div className="absolute -top-1 -right-1 md:-top-2 md:-right-2 w-3 h-3 md:w-4 md:h-4 bg-green-400 rounded-full animate-ping"></div>
              </div>
              <Apple className="w-10 h-10 md:w-12 md:h-12 text-green-400 ml-4 animate-pulse" />
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-white mb-4 md:mb-6 leading-tight">
              Transform Your
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"> Health</span>
            </h1>
            
            <p className="text-lg sm:text-xl md:text-2xl text-gray-300 mb-10 md:mb-12 max-w-3xl mx-auto">
              Discover the perfect balance of exercise and nutrition to unlock your body's full potential
            </p>
          </div>
        </div>

        {/* Benefits Grid */}
        <div className="container mx-auto px-4 sm:px-6 mb-16 md:mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-10 md:mb-12">
            Why Health Matters
          </h2>
          
          {/* Responsive Grid: 1 col on mobile, 2 on tablet, 4 on desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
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
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Call to Action */}
        <div className="container mx-auto px-4 sm:px-6 pb-16 md:pb-20 text-center">
          <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-lg rounded-3xl p-8 md:p-12 border border-purple-500/30">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 md:mb-6">
              Ready to Start Your Journey?
            </h2>
            
            <p className="text-lg md:text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Track your progress, set goals, and discover personalized recommendations.
            </p>
            
            <button
              onClick={() => setShowSubmission(true)}
              className="group relative inline-flex items-center px-8 py-3 md:px-12 md:py-4 text-lg md:text-xl font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 rounded-full hover:from-purple-700 hover:to-pink-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-2xl"
            >
              <span className="mr-3">Get Started Now</span>
              <Zap className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" />
              
              {/* Button Glow Effect */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 opacity-0 group-hover:opacity-30 blur-xl transition-opacity duration-300"></div>
            </button>
            
            {/* Responsive Features List */}
            <div className="flex flex-col sm:flex-row items-center justify-center mt-8 space-y-4 sm:space-y-0 sm:space-x-8 text-gray-400">
              <div className="flex items-center">
                <Heart className="w-5 h-5 text-red-400 mr-2" />
                <span>Health Tracking</span>
              </div>
              <div className="flex items-center">
                <Target className="w-5 h-5 text-green-400 mr-2" />
                <span>Goal Setting</span>
              </div>
              <div className="flex items-center">
                <Sparkles className="w-5 h-5 text-yellow-400 mr-2" />
                <span>Personalized Tips</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthIntro;
