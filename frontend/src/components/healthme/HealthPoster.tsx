import React, { useState } from 'react';
import { useTheme } from '../../ThemeProvider';
import { 
  Heart, 
  Brain, 
  Dumbbell, 
  Apple, 
  Droplets, 
  Moon, 
  Sun, 
  ChevronLeft, 
  ChevronRight,
  Activity,
  Zap,
  Leaf
} from 'lucide-react';

interface HealthTip {
  id: number;
  category: 'fitness' | 'mental' | 'nutrition' | 'general';
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  darkGradient: string;
}

const healthTips: HealthTip[] = [
  {
    id: 1,
    category: 'fitness',
    title: '30 Minutes Daily',
    description: 'Just 30 minutes of moderate exercise daily can reduce the risk of heart disease by 35%',
    icon: <Dumbbell className="w-8 h-8" />,
    gradient: 'from-blue-400 to-purple-500',
    darkGradient: 'from-blue-500 to-purple-600'
  },
  {
    id: 2,
    category: 'mental',
    title: 'Mindful Breathing',
    description: 'Deep breathing for 5 minutes can reduce stress hormones by up to 23%',
    icon: <Brain className="w-8 h-8" />,
    gradient: 'from-green-400 to-teal-500',
    darkGradient: 'from-green-500 to-teal-600'
  },
  {
    id: 3,
    category: 'nutrition',
    title: 'Rainbow Plate',
    description: 'Eating 5 different colored fruits/vegetables daily provides 25+ essential nutrients',
    icon: <Apple className="w-8 h-8" />,
    gradient: 'from-orange-400 to-red-500',
    darkGradient: 'from-orange-500 to-red-600'
  },
  {
    id: 4,
    category: 'general',
    title: 'Hydration Power',
    description: 'Drinking 8 glasses of water daily improves brain function by 15%',
    icon: <Droplets className="w-8 h-8" />,
    gradient: 'from-cyan-400 to-blue-500',
    darkGradient: 'from-cyan-500 to-blue-600'
  },
  {
    id: 5,
    category: 'mental',
    title: 'Sleep Quality',
    description: '7-9 hours of quality sleep boosts immune system and mental clarity',
    icon: <Moon className="w-8 h-8" />,
    gradient: 'from-purple-400 to-pink-500',
    darkGradient: 'from-purple-500 to-pink-600'
  },
  {
    id: 6,
    category: 'fitness',
    title: 'Active Recovery',
    description: 'Light stretching on rest days improves flexibility and reduces injury risk by 40%',
    icon: <Activity className="w-8 h-8" />,
    gradient: 'from-teal-400 to-green-500',
    darkGradient: 'from-teal-500 to-green-600'
  }
];

const HealthPoster: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [currentTip, setCurrentTip] = useState(0);

  const nextTip = () => {
    setCurrentTip((prev) => (prev + 1) % healthTips.length);
  };

  const prevTip = () => {
    setCurrentTip((prev) => (prev - 1 + healthTips.length) % healthTips.length);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'fitness': return <Dumbbell className="w-4 h-4" />;
      case 'mental': return <Brain className="w-4 h-4" />;
      case 'nutrition': return <Leaf className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  const tip = healthTips[currentTip];

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
        : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
    }`}>
      {/* Header */}
      <div className="flex justify-between items-center p-4 md:p-6">
        <div className="flex items-center space-x-2">
          <Heart className={`w-8 h-8 ${theme === 'dark' ? 'text-red-400' : 'text-red-500'}`} />
          <h1 className={`text-2xl md:text-3xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            Wellness Tips
          </h1>
        </div>
        
        <button
          onClick={toggleTheme}
          className={`p-3 rounded-full transition-all duration-300 hover:scale-110 ${
            theme === 'dark' 
              ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600' 
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          {theme === 'dark' ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center px-4 py-8 md:py-16">
        {/* Main Tip Card */}
        <div className={`relative w-full max-w-md md:max-w-lg lg:max-w-xl transform transition-all duration-500 hover:scale-105`}>
          <div className={`bg-gradient-to-br ${
            theme === 'dark' ? tip.darkGradient : tip.gradient
          } p-8 md:p-12 rounded-3xl shadow-2xl text-white relative overflow-hidden`}>
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-4 right-4 w-32 h-32 rounded-full bg-white"></div>
              <div className="absolute bottom-4 left-4 w-20 h-20 rounded-full bg-white"></div>
            </div>
            
            {/* Content */}
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  {getCategoryIcon(tip.category)}
                  <span className="text-sm font-medium uppercase tracking-wider opacity-90">
                    {tip.category}
                  </span>
                </div>
                <div className="p-2 bg-white/20 rounded-full backdrop-blur-sm">
                  {tip.icon}
                </div>
              </div>
              
              <h2 className="text-2xl md:text-3xl font-bold mb-4">
                {tip.title}
              </h2>
              
              <p className="text-lg md:text-xl leading-relaxed opacity-95">
                {tip.description}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center space-x-6 mt-8">
          <button
            onClick={prevTip}
            className={`p-3 rounded-full transition-all duration-300 hover:scale-110 ${
              theme === 'dark' 
                ? 'bg-gray-700 text-white hover:bg-gray-600' 
                : 'bg-white text-gray-700 hover:bg-gray-100 shadow-md'
            }`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          
          {/* Progress Indicators */}
          <div className="flex space-x-2">
            {healthTips.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTip(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  index === currentTip
                    ? theme === 'dark' ? 'bg-blue-400' : 'bg-blue-500'
                    : theme === 'dark' ? 'bg-gray-600 hover:bg-gray-500' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
          
          <button
            onClick={nextTip}
            className={`p-3 rounded-full transition-all duration-300 hover:scale-110 ${
              theme === 'dark' 
                ? 'bg-gray-700 text-white hover:bg-gray-600' 
                : 'bg-white text-gray-700 hover:bg-gray-100 shadow-md'
            }`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          {['fitness', 'mental', 'nutrition', 'general'].map((category) => (
            <div
              key={category}
              className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                tip.category === category
                  ? theme === 'dark' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-blue-500 text-white'
                  : theme === 'dark'
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-white text-gray-600 hover:bg-gray-100 shadow-sm'
              }`}
            >
              {getCategoryIcon(category)}
              <span className="capitalize">{category}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HealthPoster;