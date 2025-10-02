import React, { useState } from 'react';
import { 
  CheckSquare, 
  Trophy, 
  User, 
  Settings, 
  Menu, 
  X,
  ChartArea,
  Activity,
  Book,
  ArrowLeft,
} from 'lucide-react';

interface SidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
}

const HealthSidebarOld: React.FC<SidebarProps> = ({ activeItem = 'daily-tasks', onItemClick }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigationItems = [
    // { id: 'quests', label: 'Quests', icon: CheckSquare },
    { id: 'daily-tasks', label: 'Tasks & Quest', icon: CheckSquare },
    { id: 'quiz', label: 'ควิซประจำวัน', icon: Book },
    // { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    // { id: 'chart', label: 'Tracker', icon: ChartArea },
    // { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'submissions', label: 'กิจกรรมของฉัน', icon: Activity },
    { id: 'profile', label: 'ข้อมูลสุขภาพ', icon: User },
    // { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'return', label: 'Return', icon: ArrowLeft},


  ];

  const handleItemClick = (itemId: string) => {
    onItemClick?.(itemId);
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={toggleMobileMenu}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 transition-colors duration-200"
      >
        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed lg:relative inset-y-0 left-0 z-40
        w-64 bg-white shadow-lg lg:shadow-none
        transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-800">Daily Quizs & Quests</h1>
        </div>

        {/* Navigation */}
        <nav className="p-4">
          <ul className="space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeItem === item.id;
              
              return (
                <li key={item.id}>
                  <button
                    onClick={() => handleItemClick(item.id)}
                    className={`
                      w-full flex items-center px-4 py-3 rounded-lg text-left
                      transition-all duration-200 ease-in-out
                      ${isActive 
                        ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' 
                        : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600'
                      }
                    `}
                  >
                    <Icon 
                      size={20} 
                      className={`mr-3 transition-colors duration-200 ${
                        isActive ? 'text-blue-600' : 'text-gray-500'
                      }`} 
                    />
                    <span className="font-medium">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Sidebar Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
          <div className="text-xs text-gray-500 text-center">
            v1.0.0
          </div>
        </div>
      </div>
    </>
  );
};
export default HealthSidebarOld;