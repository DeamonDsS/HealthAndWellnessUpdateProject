import React from 'react';
import { Heart } from 'lucide-react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "" }) => {
  return (
    <a href="/" className={`flex items-center space-x-2 group ${className}`}>
      <div className="relative">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 dark:from-emerald-600 dark:to-emerald-800 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
          <Heart className="w-5 h-5 text-white fill-current" />
        </div>
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-400 dark:bg-blue-600 rounded-full animate-pulse"></div>
      </div>
      <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 dark:from-emerald-400 dark:to-blue-400 bg-clip-text text-transparent ">
        Health And Wellness
      </span>
    </a>
  );
};

export default Logo;