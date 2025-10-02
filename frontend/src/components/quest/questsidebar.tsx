import React, { useState, useEffect, useRef } from 'react';
import { Play, CheckCircle, Clock, Trophy, X, Calendar, Star, Loader2, Pause, AlertCircle } from 'lucide-react';
import { useUserID } from '../pub/decodetoken';
import { GetAllQuest } from '../../services/quest';
import { UpdateLeaderboardByUserId } from '../../services/leaderboard';
import { isNewWeek } from './date/date';
import { useTheme } from '../../ThemeProvider';

interface Quest {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  duration: number; // in seconds
  points: number;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  thumbnail: string;
  is_active: boolean;
}

interface QuestProgress {
  questId: number;
  completed: boolean;
  watchedDuration: number;
  completedAt?: Date;
}

interface QuestsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onPointsEarned: (points: number) => void;
}

const QuestsSidebar: React.FC<QuestsSidebarProps> = ({ isOpen, onClose, onPointsEarned }) => {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [questProgress, setQuestProgress] = useState<QuestProgress[]>([]);
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [videoPlayerType, setVideoPlayerType] = useState<'html5' | 'youtube' | 'fallback'>('html5');
  const { theme } = useTheme();

  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);
  // keys for localStorage
  const STORAGE_KEY = `questProgress_${userId}`;
  const RESET_KEY = `questResetDate_${userId}`;

  // Helper function to detect if URL is YouTube
  const isYouTubeUrl = (url: string): boolean => {
    return url.includes('youtube.com') || url.includes('youtu.be');
  };

  // Helper function to extract YouTube video ID
  const getYouTubeVideoId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  // Helper function to get YouTube embed URL
  const getYouTubeEmbedUrl = (videoId: string): string => {
    return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}`;
  };

  // Helper function to determine the best player type for a URL
  const determinePlayerType = (url: string ): 'html5' | 'youtube' => {
    if (isYouTubeUrl(url)) {
      return 'youtube'; // YouTube URLs work better with iframe
    }
    return 'html5'; // Try HTML5 first for all other URLs
  };

  // Fetch quests from API
  useEffect(() => {
    const fetchQuests = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await GetAllQuest();
        
        // Map API response to Quest interface
        let apiQuests: any[] = [];
        if (Array.isArray(response)) {
          apiQuests = response;
        } else if (response && response.data && Array.isArray(response.data)) {
          apiQuests = response.data;
        } else {
          throw new Error('Invalid quest data format');
        }

        // Transform API data to match Quest interface
        const transformedQuests: Quest[] = apiQuests.map((apiQuest) => ({
          id: apiQuest.ID,
          title: apiQuest.title,
          description: apiQuest.description,
          videoUrl: apiQuest.video_url,
          duration: apiQuest.duration,
          points: apiQuest.quest_points,
          dayOfWeek: apiQuest.day_of_week,
          thumbnail: apiQuest.thumbnail,
          is_active: apiQuest.is_active
        }));

        setQuests(transformedQuests);
      } catch (err) {
        console.error('Error fetching quests:', err);
        setError('Failed to load quests. Please try again.');
        
        // Fallback to default quests if API fails
        const fallbackQuests: Quest[] = [
          {
            id: 1,
            title: "Morning Motivation",
            description: "Start your week with positive energy",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            duration: 596,
            points: 100,
            dayOfWeek: 1, // Monday
            thumbnail: "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 2,
            title: "Healthy Habits",
            description: "Learn about building healthy routines",
            videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            duration: 212,
            points: 120,
            dayOfWeek: 2, // Tuesday
            thumbnail: "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 3,
            title: "Mindfulness Wednesday",
            description: "Practice mindfulness and meditation",
            videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
            duration: 30,
            points: 80,
            dayOfWeek: 3, // Wednesday
            thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 4,
            title: "Fitness Thursday",
            description: "Exercise tips and techniques",
            videoUrl: "https://youtu.be/ScMzIvxBSi4",
            duration: 300,
            points: 110,
            dayOfWeek: 4, // Thursday
            thumbnail: "https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 5,
            title: "Nutrition Friday",
            description: "Learn about healthy eating habits",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
            duration: 60,
            points: 90,
            dayOfWeek: 5, // Friday
            thumbnail: "https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 6,
            title: "Weekend Wellness",
            description: "Relax and recharge for the week ahead",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
            duration: 15,
            points: 150,
            dayOfWeek: 6, // Saturday
            thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          },
          {
            id: 7,
            title: "Sunday Reflection",
            description: "Reflect on your week and plan ahead",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
            duration: 15,
            points: 130,
            dayOfWeek: 0, // Sunday
            thumbnail: "https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=400",
            is_active: true
          }
        ];
        setQuests(fallbackQuests );
      } finally {
        setLoading(false);
      }
    };

    fetchQuests();
  }, []);

  // Manual progress tracking for non-HTML5 videos
  const [manualTimer, setManualTimer] = useState<NodeJS.Timeout | null>(null);
  const [manualStartTime, setManualStartTime] = useState<number | null>(null);
  const [manualWatchedTime, setManualWatchedTime] = useState(0);

  // Initialize video player type and progress when quest is selected
  useEffect(() => {
    if (selectedQuest) {
      const preferredType = determinePlayerType(selectedQuest.videoUrl);
      setVideoPlayerType(preferredType);
      setVideoError(false);
      
      // Get existing progress for this quest
      const existingProgress = questProgress.find(p => p.questId === selectedQuest.id);
      const watchedTime = existingProgress?.watchedDuration || 0;
      setManualWatchedTime(watchedTime);
      setCurrentTime(watchedTime);
    }
  }, [selectedQuest, questProgress]);

  // Manual timer for YouTube and other non-HTML5 videos
  const startManualTimer = () => {
    if (!selectedQuest) return;
    
    setManualStartTime(Date.now());
    setIsVideoPlaying(true);
    
    const timer = setInterval(() => {
      setManualWatchedTime(prev => {
        const newTime = prev + 1;
        setCurrentTime(newTime);
        
        // Update progress in state
        updateVideoProgress(newTime);

        // Check completion
        const completionThreshold = selectedQuest.duration * 0.95;
        if (newTime >= completionThreshold) {
          const progress = questProgress.find(p => p.questId === selectedQuest.id);
          if (!progress?.completed) {
            completeQuest(selectedQuest);
          }
        }

        return newTime;
      });
    }, 1000);
    
    setManualTimer(timer);
  };

  const pauseManualTimer = () => {
    if (manualTimer) {
      clearInterval(manualTimer);
      setManualTimer(null);
    }
    setIsVideoPlaying(false);
  };

  // Clean up manual timer
  useEffect(() => {
    return () => {
      if (manualTimer) {
        clearInterval(manualTimer);
      }
    };
  }, [manualTimer]);

  // Update video progress helper
  const updateVideoProgress = (watchedTime: number) => {
  if (!selectedQuest) return;

  let updated = false;
  const newProgress = questProgress.map(p => {
    if (p.questId === selectedQuest.id) {
      updated = true;
      return { ...p, watchedDuration: Math.max(p.watchedDuration, watchedTime) };
    }
    return p;
  });

  if (!updated) {
    newProgress.push({ questId: selectedQuest.id, completed: false, watchedDuration: watchedTime });
  }

  saveProgress(newProgress);
};

  // Get current day of week
  const getCurrentDayOfWeek = () => new Date().getDay();

  // Get today's quest
  const getTodaysQuest = () => {
    const today = getCurrentDayOfWeek();
    return quests.find(quest => quest.dayOfWeek === today && quest.is_active);
  };

   // Get available quests (today and completed ones)
  const getAvailableQuests = () => {
    const today = getCurrentDayOfWeek();
    return quests.filter(quest => quest.is_active).filter(quest => {
      const progress = questProgress.find(p => p.questId === quest.id);
      return quest.dayOfWeek <= today || progress?.completed;
    });
  };

  // Initialize quest progress from localStorage
  useEffect(() => {
    if (quests.length === 0) return; // Wait for quests to load
    
    const savedProgress = localStorage.getItem(`questProgress_${userId}`);
    if (savedProgress) {
      setQuestProgress(JSON.parse(savedProgress));
    } else {
      // Initialize with empty progress
      const initialProgress = quests.map(quest => ({
        questId: quest.id,
        completed: false,
        watchedDuration: 0
      }));
      setQuestProgress(initialProgress);
    }
  }, [userId, quests]);

  useEffect(() => {
  const updateLeaderboardPoints = async (points: number) => {
    try {
      const numericUserId = parseInt(userId, 10);
      await UpdateLeaderboardByUserId(numericUserId, {
        point: points, // increment by quest points
      });
      // console.log(`Leaderboard updated from Quest: +${points} points`);
    } catch (error) {
      console.error("Failed to update leaderboard:", error);
    }
  };

  // Check if we need to update leaderboard after quest completion
  if (earnedPoints > 0 && showCompletionModal) {
    updateLeaderboardPoints(earnedPoints);
  }
}, [earnedPoints, showCompletionModal, userId]);

  
 // Save progress
  const saveProgress = (progress: QuestProgress[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    localStorage.setItem(RESET_KEY, new Date().toISOString());
    setQuestProgress(progress);
  };

  // Load & reset progress
useEffect(() => {
  if (quests.length === 0) return;

  const lastReset = localStorage.getItem(RESET_KEY);

  if (isNewWeek(lastReset)) {
    // reset
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(RESET_KEY, new Date().toISOString());

    const initialProgress = quests.map(q => ({
      questId: q.id,
      completed: false,
      watchedDuration: 0,
    }));
    setQuestProgress(initialProgress);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialProgress));
  } else {
    // load
    const savedProgress = localStorage.getItem(STORAGE_KEY);
    if (savedProgress) {
      setQuestProgress(JSON.parse(savedProgress));
    } else {
      const initialProgress = quests.map(q => ({
        questId: q.id,
        completed: false,
        watchedDuration: 0,
      }));
      setQuestProgress(initialProgress);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialProgress));
    }
  }
}, [userId, quests]);


  // Handle video time update (for HTML5 video)
  const handleTimeUpdate = () => {
    if (videoRef.current && selectedQuest && videoPlayerType === 'html5') {
      const current = videoRef.current.currentTime;
      setCurrentTime(current);
      updateVideoProgress(current);

      // Check if video is completed (watched 95% or more)
      const completionThreshold = selectedQuest.duration * 0.95;
      if (current >= completionThreshold) {
        const progress = questProgress.find(p => p.questId === selectedQuest.id);
        if (!progress?.completed) {
          completeQuest(selectedQuest);
        }
      }
    }
  };

  // Handle video loading error
  const handleVideoError = () => {
    console.log('HTML5 video failed to load, trying fallback method');
    setVideoError(true);
    
    if (selectedQuest && isYouTubeUrl(selectedQuest.videoUrl)) {
      // For YouTube, switch to iframe
      setVideoPlayerType('youtube');
    } else {
      // For other URLs, keep trying HTML5 but show manual controls
      setVideoPlayerType('fallback');
    }
  };

  // Handle video load success
  const handleVideoLoad = () => {
    setVideoError(false);
    console.log('HTML5 video loaded successfully');
  };


  // Modify the completeQuest function to ensure earnedPoints is set before modal
const completeQuest = (quest: Quest) => {
  const progress = questProgress.find(p => p.questId === quest.id);
  if (progress?.completed) return; // prevent double completion

  const newProgress = questProgress.map(p =>
    p.questId === quest.id
      ? { ...p, completed: true, completedAt: new Date() }
      : p
  );
  saveProgress(newProgress);

  setEarnedPoints(quest.points);
  setShowCompletionModal(true);
  onPointsEarned(quest.points);

  if (videoRef.current && videoPlayerType === 'html5') {
    videoRef.current.pause();
  }
  pauseManualTimer();
  setIsVideoPlaying(false);
};

useEffect(() => {
  const handleBlur = () => pauseManualTimer();
  window.addEventListener("blur", handleBlur);
  return () => window.removeEventListener("blur", handleBlur);
}, []);

  // Get quest status
  const getQuestStatus = (quest: Quest) => {
    const progress = questProgress.find(p => p.questId === quest.id);
    const today = getCurrentDayOfWeek();
    
    if (progress?.completed) return 'completed';
    if (quest.dayOfWeek === today) return 'available';
    if (quest.dayOfWeek < today) return 'missed';
    return 'locked';
  };

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get day name
  const getDayName = (dayOfWeek: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  };

  // Close video modal
  const closeVideoModal = () => {
    setSelectedQuest(null);
    setIsVideoPlaying(false);
    setCurrentTime(0);
    setManualWatchedTime(0);
    setVideoError(false);
    setVideoPlayerType('html5');
    pauseManualTimer();
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const todaysQuest = getTodaysQuest();
  const availableQuests = getAvailableQuests();

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed right-0 top-0 h-full w-80 shadow-xl z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        ${theme === 'dark' ? 'bg-gray-800 text-gray-200' : 'bg-white text-gray-800'}
      `}>
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} bg-gradient-to-r from-purple-500 to-pink-500 text-white`}>
          <div className="flex items-center space-x-2">
            <Trophy className="w-6 h-6" />
            <h2 className="text-lg font-bold">Weekly Quests</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center p-8">
            <div className="flex items-center space-x-3">
              <Loader2 className="w-5 h-5 animate-spin text-purple-500" />
              <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Loading quests...</span>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className={`p-4 m-4 rounded-lg ${theme === 'dark' ? 'bg-red-900 border border-red-700' : 'bg-red-50 border border-red-200'}`}>
            <p className="text-red-500 text-sm">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 text-sm text-red-600 hover:text-red-500 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Content - Only show when not loading */}
        {!loading && quests.length > 0 && (
          <div className="flex flex-col h-full">
            {/* Today's Quest Highlight */}
            {todaysQuest && (
              <div className={`flex-shrink-0 p-4 border-b ${theme === 'dark' ? 'bg-gray-900 border-gray-700' : 'bg-gradient-to-r from-blue-50 to-purple-50 border-gray-200'}`}>
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  <span className="text-sm font-semibold text-blue-500">Today's Quest</span>
                </div>
                <div 
                  className={`rounded-lg p-3 shadow-sm cursor-pointer transition-shadow ${theme === 'dark' ? 'bg-gray-800 hover:shadow-md hover:shadow-purple-500/20' : 'bg-white hover:shadow-md'}`}
                  onClick={() => setSelectedQuest(todaysQuest)}
                >
                  <div className="flex items-center space-x-3">
                    <img 
                      src={todaysQuest.thumbnail} 
                      alt={todaysQuest.title}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className={`font-semibold text-sm ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>{todaysQuest.title}</h3>
                      <div className={`flex items-center space-x-2 text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Clock className="w-3 h-3" />
                        <span>{formatDuration(todaysQuest.duration)}</span>
                        <Star className="w-3 h-3 text-yellow-500" />
                        <span>{todaysQuest.points} pts</span>
                      </div>
                    </div>
                    {getQuestStatus(todaysQuest) === 'completed' && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Quest List */}
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className={`font-semibold mb-3 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>Weekly Progress</h3>
          <div className="space-y-3">
            {quests.map((quest) => {
              const status = getQuestStatus(quest);
              const progress = questProgress.find(p => p.questId === quest.id);
              const watchedPercentage = progress ? (progress.watchedDuration / quest.duration) * 100 : 0;

              return (
                <div
                  key={quest.id}
                  className={`
                    rounded-lg p-3 border transition-all cursor-pointer
                    ${status === 'completed' ? (theme === 'dark' ? 'bg-green-900/50 border-green-700' : 'bg-green-50 border-green-200') : 
                      status === 'available' ? (theme === 'dark' ? 'bg-blue-900/50 border-blue-700 hover:shadow-md hover:shadow-blue-500/20' : 'bg-blue-50 border-blue-200 hover:shadow-md') :
                      status === 'missed' ? (theme === 'dark' ? 'bg-red-900/50 border-red-700' : 'bg-red-50 border-red-200') :
                      (theme === 'dark' ? 'bg-gray-700/50 border-gray-600 opacity-60' : 'bg-gray-50 border-gray-200 opacity-60')}
                  `}
                  onClick={() => status === 'available' || status === 'completed' ? setSelectedQuest(quest) : null}
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <img 
                        src={quest.thumbnail} 
                        alt={quest.title}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      {status === 'completed' && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                          <CheckCircle className="w-3 h-3 text-white" />
                        </div>
                      )}
                      {status === 'locked' && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
                          <Clock className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className={`font-medium text-sm ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>{quest.title}</h4>
                        <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{getDayName(quest.dayOfWeek)}</span>
                      </div>
                      <div className={`flex items-center space-x-2 text-xs mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Star className="w-3 h-3 text-yellow-500" />
                        <span>{quest.points} pts</span>
                        <Clock className="w-3 h-3" />
                        <span>{formatDuration(quest.duration)}</span>
                      </div>
                      {progress && progress.watchedDuration > 0 && status !== 'completed' && (
                        <div className="mt-2">
                          <div className={`w-full rounded-full h-1 ${theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'}`}>
                            <div 
                              className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(watchedPercentage, 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
            
                {/* Weekly Stats */}
        <div className={`p-4 border-t ${theme === 'dark' ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-500">
              {questProgress.filter(p => p.completed && quests.find(q => q.id === p.questId)?.is_active).length}/{quests.filter(q => q.is_active).length}
            </div>
            <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Quests Completed</div>
            <div className="text-xs text-purple-500 font-medium mt-1">
              {questProgress.reduce((total, p) => {
                const quest = quests.find(q => q.id === p.questId);
                return total + (p.completed && quest?.is_active ? quest.points || 0 : 0);
              }, 0)} points earned
            </div>
          </div>
        </div>
      </div>
        )}
      </div>

      {/* Video Modal */}
      {selectedQuest && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-60 flex items-center justify-center p-4">
          <div className={`rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden ${theme === 'dark' ? 'bg-gray-800 text-gray-200' : 'bg-white text-gray-800'}`}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div>
                <h3 className={`font-bold text-lg ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>{selectedQuest.title}</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{selectedQuest.description}</p>
              </div>
              <button
                onClick={closeVideoModal}
                className={`p-2 rounded-full transition-colors ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative">
              {videoPlayerType === 'html5' && !videoError ? (
                <div className="relative">
                  <video
                    ref={videoRef}
                    src={selectedQuest.videoUrl}
                    className="w-full h-64 bg-black"
                    controls
                    onTimeUpdate={handleTimeUpdate}
                    onPlay={() => setIsVideoPlaying(true)}
                    onPause={() => setIsVideoPlaying(false)}
                    onError={handleVideoError}
                    onLoadedData={handleVideoLoad}
                    crossOrigin="anonymous"
                  />
                </div>
              ) : videoPlayerType === 'youtube' ? (
                <div className="relative">
                  <iframe
                    ref={iframeRef}
                    src={getYouTubeEmbedUrl(getYouTubeVideoId(selectedQuest.videoUrl) || '')}
                    className="w-full h-64"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={selectedQuest.title}
                  />
                  {/* Manual controls for YouTube */}
                  <div className="absolute bottom-2 left-2 flex space-x-2">
                    {!isVideoPlaying ? (
                      <button
                        onClick={startManualTimer}
                        className="bg-black bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-90 transition-all flex items-center space-x-1"
                        title="Start tracking (click when you start watching)"
                      >
                        <Play className="w-4 h-4" />
                        <span className="text-xs">Track</span>
                      </button>
                    ) : (
                      <button
                        onClick={pauseManualTimer}
                        className="bg-black bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-90 transition"
                                                title="Pause tracking"
                      >
                        <Pause className="w-4 h-4" />
                        <span className="text-xs">Pause</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                // Fallback player for videos that failed to load in HTML5
                <div className="relative bg-black h-64 flex items-center justify-center">
                  <div className="text-center text-white p-4">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-yellow-400" />
                    <p className="text-sm mb-4">Video cannot be loaded directly</p>
                    <div className="space-y-2">
                      <a 
                        href={selectedQuest.videoUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm transition-colors"
                      >
                        Watch in New Tab
                      </a>
                      <div className="text-center">
                        {!isVideoPlaying ? (
                          <button
                            onClick={startManualTimer}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm transition-colors mx-2"
                          >
                            Start Tracking
                          </button>
                        ) : (
                          <button
                            onClick={pauseManualTimer}
                            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm transition-colors mx-2"
                          >
                            Pause Tracking
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Manual completion button (appears after 90% watched) */}
              {(videoPlayerType !== 'html5' || videoError) && 
               currentTime >= (selectedQuest.duration * 0.9) && 
               getQuestStatus(selectedQuest) !== 'completed' && (
                <div className="absolute top-2 right-2">
                  <button
                    onClick={() => completeQuest(selectedQuest)}
                    className="bg-green-500 text-white px-3 py-1 rounded-full text-sm hover:bg-green-600 transition-all"
                  >
                    Mark Complete
                  </button>
                </div>
              )}
            </div>

            {/* Video Info */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-4">
                  <div className={`flex items-center space-x-1 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    <Clock className="w-4 h-4" />
                    <span>{formatDuration(currentTime)} / {formatDuration(selectedQuest.duration)}</span>
                  </div>
                  <div className="flex items-center space-x-1 text-sm text-purple-500">
                    <Star className="w-4 h-4" />
                    <span>{selectedQuest.points} points</span>
                  </div>
                  <div className={`flex items-center space-x-1 text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    <span>
                      {videoPlayerType === 'youtube' ? 'YouTube' : 
                       videoPlayerType === 'fallback' ? 'External' : 'Direct'}
                    </span>
                  </div>
                </div>
                {getQuestStatus(selectedQuest) === 'completed' && (
                  <div className="flex items-center space-x-1 text-green-500">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Completed!</span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className={`w-full rounded-full h-2 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
                <div 
                  className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(currentTime / selectedQuest.duration) * 100}%` }}
                />
              </div>
              <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                {videoPlayerType === 'html5' 
                  ? `Watch to the end to earn ${selectedQuest.points} points!`
                  : `Click "Start Tracking" when you begin watching to earn ${selectedQuest.points} points!`
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Completion Modal */}
      {showCompletionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-70 flex items-center justify-center p-4">
          <div className={`rounded-xl p-6 max-w-sm w-full text-center ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${theme === 'dark' ? 'bg-green-900/50' : 'bg-green-100'}`}>
              <Trophy className="w-8 h-8 text-green-500" />
          </div>
        <h3 className={`text-xl font-bold mb-2 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Quest Completed!</h3>
        <p className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'} mb-4`}>You earned <span className="font-semibold text-green-500">{earnedPoints}</span> points 🎉</p>
        <button
          onClick={() => setShowCompletionModal(false)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg"
        >
          Continue
        </button>
      </div>
    </div>
  )}
    </>
  );
};

export default QuestsSidebar;

