// file: components/quizAdmin/QuizHeader.tsx

import React from 'react';
import { Heart, Plus, List, BarChart3 } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

export const QuizHeader: React.FC<HeaderProps> = ({ activeView, onViewChange }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'create', label: 'Create Question', icon: Plus },
    { id: 'manage', label: 'Manage Questions', icon: List }
  ];

  return (
    <header className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-700/50 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="bg-gradient-to-r from-emerald-500 to-blue-600 p-2 rounded-lg shadow-lg flex-shrink-0">
              <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            {/* **--- START FIX ---** */}
            {/* ย้าย h1 และ p มาไว้ใน div เดียวกัน */}
            <div className="flex flex-col">
              <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 dark:from-emerald-400 dark:to-blue-500 bg-clip-text text-transparent leading-tight">
                Health Quiz Admin
              </h1>
              <p className="hidden sm:block text-xs text-gray-500 dark:text-gray-400 leading-tight">
                Question Management System
              </p>
            </div>
            {/* **--- END FIX ---** */}
          </div>
          
          {/* Right Section: Navigation and Theme Toggle */}
          <div className="flex items-center space-x-1 sm:space-x-2">
            {/* Navigation */}
            <nav className="flex items-center space-x-1 sm:space-x-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id)}
                  className={`flex items-center space-x-2 p-2 sm:px-4 sm:py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeView === item.id
                      ? 'bg-emerald-100 text-emerald-700 shadow-md dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-emerald-400'
                  }`}
                  aria-label={item.label}
                >
                  <item.icon className="w-5 h-5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Divider */}
            <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 sm:mx-2"></div>

            {/* Theme Toggle Button */}
            <ThemeToggle /> 
          </div>
        </div>
      </div>
    </header>
  );
};
