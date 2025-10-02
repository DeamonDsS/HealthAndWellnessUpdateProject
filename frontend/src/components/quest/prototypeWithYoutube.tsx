import React, { useState, useEffect, useRef } from 'react';
import { Play, CheckCircle, Clock, Trophy, X, Calendar, Star, Loader2 } from 'lucide-react';
import { useUserID } from '../pub/decodetoken';
import { GetAllQuest } from '../../services/quest';

interface Quest {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  duration: number; // in seconds
  points: number;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  thumbnail: string;
  isActive: boolean;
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
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const userId = useUserID();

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
          isActive: apiQuest.is_active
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
            dayOfWeek: 2, // Monday
            thumbnail: "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 2,
            title: "Healthy Habits",
            description: "Learn about building healthy routines",
            videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            duration: 653,
            points: 120,
            dayOfWeek: 3, // Tuesday
            thumbnail: "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 3,
            title: "Mindfulness Wednesday",
            description: "Practice mindfulness and meditation",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            duration: 15,
            points: 80,
            dayOfWeek: 4, // Wednesday
            thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 4,
            title: "Fitness Thursdayer",
            description: "Exercise tips and techniques",
            videoUrl: "https://youtu.be/ScMzIvxBSi4",
            duration: 15,
            points: 110,
            dayOfWeek: 5, // Thursday
            thumbnail: "https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 5,
            title: "Nutrition Friday",
            description: "Learn about healthy eating habits",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
            duration: 60,
            points: 90,
            dayOfWeek: 6, // Friday
            thumbnail: "https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 6,
            title: "Weekend Wellness",
            description: "Relax and recharge for the week ahead",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
            duration: 15,
            points: 150,
            dayOfWeek: 7, // Saturday
            thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          },
          {
            id: 7,
            title: "Sunday Reflection",
            description: "Reflect on your week and plan ahead",
            videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
            duration: 15,
            points: 130,
            dayOfWeek: 1, // Sunday
            thumbnail: "https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=400",
            isActive: true
          }
        ];
        setQuests(fallbackQuests);
      } finally {
        setLoading(false);
      }
    };

    fetchQuests();
  }, []);

  // YouTube progress simulation - since YouTube iframe doesn't provide reliable progress tracking
  const [youtubeTimer, setYoutubeTimer] = useState<NodeJS.Timeout | null>(null);
  const [youtubeStartTime, setYoutubeStartTime] = useState<number | null>(null);
  const [youtubeWatchedTime, setYoutubeWatchedTime] = useState(0);

  // Start YouTube progress simulation when video is selected
  useEffect(() => {
    if (selectedQuest && isYouTubeUrl(selectedQuest.videoUrl)) {
      // Get existing progress for this quest
      const existingProgress = questProgress.find(p => p.questId === selectedQuest.id);
      setYoutubeWatchedTime(existingProgress?.watchedDuration || 0);
      setCurrentTime(existingProgress?.watchedDuration || 0);
    }
  }, [selectedQuest, questProgress]);

  // YouTube manual progress tracking
  const startYouTubeTimer = () => {
    if (!selectedQuest || !isYouTubeUrl(selectedQuest.videoUrl)) return;
    
    setYoutubeStartTime(Date.now());
    setIsVideoPlaying(true);
    
    const timer = setInterval(() => {
      setYoutubeWatchedTime(prev => {
        const newTime = prev + 1;
        setCurrentTime(newTime);
        
        // Update progress in state
        const newProgress = questProgress.map(p => 
          p.questId === selectedQuest.id 
            ? { ...p, watchedDuration: Math.max(p.watchedDuration, newTime) }
            : p
        );
        saveProgress(newProgress);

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
    
    setYoutubeTimer(timer);
  };

  const pauseYouTubeTimer = () => {
    if (youtubeTimer) {
      clearInterval(youtubeTimer);
      setYoutubeTimer(null);
    }
    setIsVideoPlaying(false);
  };

  // Clean up YouTube timer
  useEffect(() => {
    return () => {
      if (youtubeTimer) {
        clearInterval(youtubeTimer);
      }
    };
  }, [youtubeTimer]);

  // Get current day of week
  const getCurrentDayOfWeek = () => new Date().getDay();

  // Get today's quest
  const getTodaysQuest = () => {
    const today = getCurrentDayOfWeek();
    return quests.find(quest => quest.dayOfWeek === today && quest.isActive);
  };

   // Get available quests (today and completed ones)
  const getAvailableQuests = () => {
    const today = getCurrentDayOfWeek();
    return quests.filter(quest => quest.isActive).filter(quest => {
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

  // Save progress to localStorage
  const saveProgress = (newProgress: QuestProgress[]) => {
    setQuestProgress(newProgress);
    localStorage.setItem(`questProgress_${userId}`, JSON.stringify(newProgress));
  };

  // Handle video time update (for direct video files)
  const handleTimeUpdate = () => {
    if (videoRef.current && selectedQuest && !isYouTubeUrl(selectedQuest.videoUrl)) {
      const current = videoRef.current.currentTime;
      setCurrentTime(current);

      // Update watched duration
      const newProgress = questProgress.map(p => 
        p.questId === selectedQuest.id 
          ? { ...p, watchedDuration: Math.max(p.watchedDuration, current) }
          : p
      );
      saveProgress(newProgress);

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

  // Complete a quest
  const completeQuest = (quest: Quest) => {
    const newProgress = questProgress.map(p => 
      p.questId === quest.id 
        ? { ...p, completed: true, completedAt: new Date() }
        : p
    );
    saveProgress(newProgress);

    // Award points
    setEarnedPoints(quest.points);
    setShowCompletionModal(true);
    onPointsEarned(quest.points);

    // Pause video
    if (videoRef.current && !isYouTubeUrl(quest.videoUrl)) {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    }
  };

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
        fixed right-0 top-0 h-full w-80 bg-white shadow-xl z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-purple-500 to-pink-500 text-white">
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
              <span className="text-gray-600">Loading quests...</span>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="p-4 m-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 text-sm text-red-700 hover:text-red-800 underline"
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
              <div className="flex-shrink-0 p-4 bg-gradient-to-r from-blue-50 to-purple-50 border-b border-gray-200">
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-600">Today's Quest</span>
                </div>
                <div 
                  className="bg-white rounded-lg p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedQuest(todaysQuest)}
                >
                  <div className="flex items-center space-x-3">
                    <img 
                      src={todaysQuest.thumbnail} 
                      alt={todaysQuest.title}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 text-sm">{todaysQuest.title}</h3>
                      <div className="flex items-center space-x-2 text-xs text-gray-600">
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
          <h3 className="font-semibold text-gray-800 mb-3">Weekly Progress</h3>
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
                    ${status === 'completed' ? 'bg-green-50 border-green-200' : 
                      status === 'available' ? 'bg-blue-50 border-blue-200 hover:shadow-md' :
                      status === 'missed' ? 'bg-red-50 border-red-200' :
                      'bg-gray-50 border-gray-200 opacity-60'}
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
                        <h4 className="font-medium text-sm text-gray-800">{quest.title}</h4>
                        <span className="text-xs text-gray-500">{getDayName(quest.dayOfWeek)}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-xs text-gray-600 mt-1">
                        <Star className="w-3 h-3 text-yellow-500" />
                        <span>{quest.points} pts</span>
                        <Clock className="w-3 h-3" />
                        <span>{formatDuration(quest.duration)}</span>
                      </div>
                      {progress && progress.watchedDuration > 0 && status !== 'completed' && (
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 rounded-full h-1">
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
            <div className="flex-shrink-0 p-4 border-t border-gray-200 bg-gray-50">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {questProgress.filter(p => p.completed).length}/{quests.length}
                </div>
                <div className="text-sm text-gray-600">Quests Completed</div>
                <div className="text-xs text-purple-600 font-medium mt-1">
                  {questProgress.reduce((total, p) => total + (p.completed ? quests.find(q => q.id === p.questId)?.points || 0 : 0), 0)} points earned
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Modal */}
      {selectedQuest && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div>
                <h3 className="font-bold text-lg text-gray-800">{selectedQuest.title}</h3>
                <p className="text-sm text-gray-600">{selectedQuest.description}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedQuest(null);
                  setIsVideoPlaying(false);
                  setCurrentTime(0);
                  setYoutubeWatchedTime(0);
                  pauseYouTubeTimer();
                  if (videoRef.current) {
                    videoRef.current.pause();
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative">
              {isYouTubeUrl(selectedQuest.videoUrl) ? (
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
                  {/* Manual controls overlay for YouTube */}
                  <div className="absolute bottom-2 left-2 flex space-x-2">
                    {!isVideoPlaying ? (
                      <button
                        onClick={startYouTubeTimer}
                        className="bg-black bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-90 transition-all"
                        title="Start tracking (click when you start watching)"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={pauseYouTubeTimer}
                        className="bg-black bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-90 transition-all"
                        title="Pause tracking"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  
                  {/* Manual completion button for YouTube (appears after 90% watched) */}
                  {youtubeWatchedTime >= (selectedQuest.duration * 0.9) && 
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
              ) : (
                <video
                  ref={videoRef}
                  src={selectedQuest.videoUrl}
                  className="w-full h-64 bg-black"
                  controls
                  onTimeUpdate={handleTimeUpdate}
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                />
              )}
            </div>

            {/* Video Info */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1 text-sm text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span>{formatDuration(currentTime)} / {formatDuration(selectedQuest.duration)}</span>
                  </div>
                  <div className="flex items-center space-x-1 text-sm text-purple-600">
                    <Star className="w-4 h-4" />
                    <span>{selectedQuest.points} points</span>
                  </div>
                  {isYouTubeUrl(selectedQuest.videoUrl) && (
                    <div className="flex items-center space-x-1 text-xs text-red-600">
                      <span>YouTube</span>
                    </div>
                  )}
                </div>
                {getQuestStatus(selectedQuest) === 'completed' && (
                  <div className="flex items-center space-x-1 text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Completed!</span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(currentTime / selectedQuest.duration) * 100}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {isYouTubeUrl(selectedQuest.videoUrl) 
                  ? `Click play button to start tracking. Watch to earn ${selectedQuest.points} points!`
                  : `Watch to the end to earn ${selectedQuest.points} points!`
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Completion Modal */}
      {showCompletionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-70 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Quest Completed!</h3>
            <p className="text-gray-600 mb-4">
              Congratulations! You've earned <span className="font-bold text-purple-600">{earnedPoints} points</span>
            </p>
            <button
              onClick={() => {
                setShowCompletionModal(false);
                setSelectedQuest(null);
              }}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default QuestsSidebar;