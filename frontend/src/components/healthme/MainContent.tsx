import React, {useState, useEffect} from 'react';
import ProfilePage2 from '../../pages/LProfile/indexMain';
import WaterIntakeChartTest from '../waterChart/waterintakechart';
import DailyTask from '../../pages/dailyTask';
import LeaderboardPage from './LeaderboardPage';
import QuestsSidebar from '../quest/questsidebar';
import SettingsPage from './SettingPage';
import HealthActivity from '../HealthActivity';
import HealthQuiz from '../../pages/HealthQuizPage/HealthQuiz';
import SubmissionList from './HealthSubmissionList';
import { useUserID } from '../../components/pub/decodetoken';
import { GetLeaderboardByUserId } from '../../services/leaderboard';
import { useNavigate } from 'react-router-dom';
import ChronicDiseaseComponent from '../Chronicdisease/ChronicDiseaseComponent';
interface MainContentProps {
  activeItem: string;
}

const MainContent: React.FC<MainContentProps> = ({ activeItem }) => {
  const [isQuestsSidebarOpen, setIsQuestsSidebarOpen] = useState(false);
  const [userPoints, setUserPoints] = useState(0);
  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);
  const navigate = useNavigate();
   // 🎯 Reward user when they reach goal
  useEffect(() => {
  const GetLeaderboardPoints = async () => {
    try {
      const res = await GetLeaderboardByUserId(numericUserId);
      const oldPoint = res?.data?.point ?? 0;
      setUserPoints(oldPoint);
     
    } catch (error) {
      console.error("Failed to get leaderboard:", error);
    }
  };

  if (numericUserId) {
    GetLeaderboardPoints();
  }
  }, [numericUserId]);

  useEffect(() => {
 
  }, [userPoints]);

  const getContentTitle = () => {
    switch (activeItem) {
      case 'daily-tasks':
        return 'Daily Tasks';
      case 'leaderboard':
        return 'Leaderboard';
      case 'profile':
        return 'Profile';
      case 'settings':
        return 'Settings';
      default:
        return 'Dashboard';
    }
  };

  const getContentDescription = () => {
    switch (activeItem) {
      case 'daily-tasks':
        return 'Manage your daily tasks and track your progress.';
      case 'leaderboard':
        return 'See how you rank among other users.';
      case 'profile':
        return 'View and edit your profile information.';
      case 'settings':
        return 'Configure your application preferences.';
      default:
        return 'Welcome to your dashboard.';
    }
  };

  const handlePointsEarned = (points: number) => {
    console.log(`User earned ${points} points! Total: ${userPoints + points}`);
  };

  if (activeItem === 'quiz') {
    return (
      <div className="flex-1">
        <div className="p-6">
          {/* <ChronicDiseaseComponent /> */}
          <HealthQuiz />
        </div>
      </div>
    );
  }

  if (activeItem === 'daily-tasks') {
    return (
      <div className="flex-1">
        <div className="p-0">
          <DailyTask 
          onOpenQuests={() => setIsQuestsSidebarOpen(true)}
          userPoints={userPoints}
          />
          <QuestsSidebar 
          isOpen={isQuestsSidebarOpen}
          onClose={() => setIsQuestsSidebarOpen(false)}
          onPointsEarned={handlePointsEarned}
          />
        </div>
      </div>
    );
  }

  if (activeItem === 'profile') {
    return (
      <div className="flex-1">
        <div className="p-6">
          <ProfilePage2 />
        </div>
      </div>
    );
  }

  if (activeItem === 'leaderboard') {
    return (
      <div className="flex-1">
        <div className="p-6">
          <LeaderboardPage />
        </div>
      </div>
    );
  }

   if (activeItem === 'submissions') {
    return (
      <div className="flex-1">
        <div className="p-6">
          <SubmissionList />
        </div>
      </div>
    );
  }

  if (activeItem === 'settings') {
    return (
      <div className="flex-1">
        <div className="p-6">
          <SettingsPage />
        </div>
      </div>
    );
  }

  if (activeItem === 'return') {
    return navigate("/articles");
  }



  return (
    <div className="flex-1">
      {/* Main Content Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 ml-12 lg:ml-0">
            {getContentTitle()}
          </h1>
          <p className="text-gray-600 mt-1 ml-12 lg:ml-0">
            {getContentDescription()}
          </p>
        </div>
      </div>
      

      {/* Main Content Body */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="text-center">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {getContentTitle()} Content
              </h2>
              <p className="text-gray-600 mb-6">
                This is where your {activeItem.replace('-', ' ')} content would be displayed.
              </p>
              <div className="bg-blue-50 rounded-lg p-6">
                <p className="text-blue-800 font-medium">
                  Selected: {getContentTitle()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainContent;