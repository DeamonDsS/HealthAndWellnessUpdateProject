import React, { useState } from 'react';
import HealthSidebarOld from '../../components/healthme/HealthSidebarOld';
import MainContent from '../../components/healthme/MainContent';
import QuestsSidebar from '../../components/quest/questsidebar';

const HealthMainPage = () => {
  const [activeItem, setActiveItem] = useState('daily-tasks');
  const [isQuestsSidebarOpen, setIsQuestsSidebarOpen] = useState(false);
  const [userPoints, setUserPoints] = useState(0);

  const handleItemClick = (item: string) => {
    setActiveItem(item);
  };

  const handlePointsEarned = (points: number) => {
    setUserPoints(prev => prev + points);
    // Here you could also update the leaderboard via API
    console.log(`User earned ${points} points! Total: ${userPoints + points}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <HealthSidebarOld activeItem={activeItem} onItemClick={handleItemClick} />
      <MainContent activeItem={activeItem} />
      <QuestsSidebar 
        isOpen={isQuestsSidebarOpen}
        onClose={() => setIsQuestsSidebarOpen(false)}
        onPointsEarned={handlePointsEarned}
      />
    </div>
  );
}

export default HealthMainPage;