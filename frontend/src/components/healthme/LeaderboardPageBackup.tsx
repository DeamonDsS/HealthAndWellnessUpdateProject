import React, { useEffect, useState } from 'react';
import { Crown, Trophy, Medal, Star, Sparkles, Zap, Flame } from 'lucide-react';
import { GetLeaderboardByRank } from '../../services/leaderboard';
import { GetAccessoryById } from '../../services/accessory';
import './LeaderboardPage.css'
import Navbar from '../pub/navbar';

interface LeaderboardUser {
  id: number;
  name: string;
  profilePicture: string;
  points: number;
  rank: number;
  accessory: string;
  accessoryId?: number;
}

interface AccessoryData {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: null | string;
  emoji: string;
  name: string;
  description: string;
  required_points: number;
  category: string;
}

const leaderboardData: LeaderboardUser[] = [
  //mock data not important
  {
    id: 1,
    name: "Emma Wilson",
    profilePicture: "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2850,
    rank: 1,
    accessory: "👑"
  },
  {
    id: 2,
    name: "Alex Chen",
    profilePicture: "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2720,
    rank: 2,
    accessory: "🎩"
  },
  {
    id: 3,
    name: "Sarah Johnson",
    profilePicture: "https://images.pexels.com/photos/1130626/pexels-photo-1130626.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2650,
    rank: 3,
    accessory: "🌸"
  },
  {
    id: 4,
    name: "Mike Rodriguez",
    profilePicture: "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2480,
    rank: 4,
    accessory: "🕶️"
  },
  {
    id: 5,
    name: "Lisa Park",
    profilePicture: "https://images.pexels.com/photos/1036623/pexels-photo-1036623.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2350,
    rank: 5,
    accessory: "🎀"
  },
  {
    id: 6,
    name: "David Kim",
    profilePicture: "https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2200,
    rank: 6,
    accessory: "🎯"
  },
  {
    id: 7,
    name: "Anna Martinez",
    profilePicture: "https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 2100,
    rank: 7,
    accessory: "🦋"
  },
  {
    id: 8,
    name: "Tom Anderson",
    profilePicture: "https://images.pexels.com/photos/1040880/pexels-photo-1040880.jpeg?auto=compress&cs=tinysrgb&w=400",
    points: 1950,
    rank: 8,
    accessory: "⚡"
  }
];

// Floating particle component
const FloatingParticle: React.FC<{ delay: number; duration: number }> = ({ delay, duration }) => {
  const particles = ['✨', '⭐', '💫', '🌟', '💥'];
  const particle = particles[Math.floor(Math.random() * particles.length)];
  
  return (
    <div 
      className="absolute text-2xl pointer-events-none opacity-70"
      style={{
        left: `${Math.random() * 100}%`,
        animationDelay: `${delay}s`,
        animationDuration: `${duration}s`,
      }}
    >
      <div className="animate-bounce">
        <div className="animate-pulse">{particle}</div>
      </div>
    </div>
  );
};

// Celebration confetti component
const Confetti: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-bounce"
          style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 2}s`,
            animationDuration: `${2 + Math.random() * 2}s`,
          }}
        />
      ))}
    </div>
  );
};

const LeaderboardPageBackup: React.FC = () => {
  const [LeaderboardData, setLeaderboardData] = useState(leaderboardData);
  const [isLoading, setIsLoading] = useState(true);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());
  const [accessoryCache, setAccessoryCache] = useState<Map<number, AccessoryData>>(new Map());
  const [showCelebration, setShowCelebration] = useState(false);

  const handleImageError = (userId: number) => {
    setImageErrors(prev => new Set(prev).add(userId));
  };
    
  const getInitials = (name: string | undefined) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  // Enhanced Profile Picture Component with animations
  const ProfilePicture: React.FC<{
    user: LeaderboardUser;
    size: 'sm' | 'md' | 'lg' | 'xl';
    borderColor?: string;
    showAccessoryAnimation?: boolean;
  }> = ({ user, size, borderColor = 'border-white', showAccessoryAnimation = false }) => {
    const sizeClasses = {
      sm: 'w-14 h-14',
      md: 'w-16 h-16',
      lg: 'w-20 h-20',
      xl: 'w-24 h-24'
    };

    const textSizeClasses = {
      sm: 'text-sm',
      md: 'text-base',
      lg: 'text-lg',
      xl: 'text-xl'
    };

    const hasError = imageErrors.has(user.id);
    
    return (
      <div className="relative group">
        {!hasError && user.profilePicture ? (
          <img
            src={user.profilePicture}
            alt={`${user.name} profile`}
            referrerPolicy="no-referrer"
            className={`${sizeClasses[size]} rounded-full object-cover border-4 ${borderColor} shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}
            onError={() => handleImageError(user.id)}
            onLoad={() => {
              setImageErrors(prev => {
                const newSet = new Set(prev);
                newSet.delete(user.id);
                return newSet;
              });
            }}
          />
        ) : (
          <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-emerald-400 via-blue-500 to-purple-600 border-4 ${borderColor} shadow-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}>
            <span className={`${textSizeClasses[size]} font-bold text-white`}>
              {getInitials(user.name)}
            </span>
          </div>
        )}
        {/* Animated accessory */}
        <div className={`absolute ${size === 'xl' ? '-top-4 -right-4 text-4xl' : size === 'lg' ? '-top-3 -right-3 text-3xl' : '-top-1 -right-1 text-xl'} ${showAccessoryAnimation ? 'animate-bounce' : ''}`}>
          <div className="drop-shadow-lg filter">{user.accessory}</div>
        </div>
        
        {/* Hover glow effect */}
        <div className={`absolute inset-0 rounded-full bg-gradient-to-r from-yellow-400 to-pink-500 opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-lg ${sizeClasses[size]}`}></div>
      </div>
    );
  };
  
  useEffect(() => {
    const fetchRankInLeaderboard = async () => {
      setIsLoading(true);
      try {
        const res = await GetLeaderboardByRank();
        const leaderboardRaw = res.data;

        if (leaderboardRaw.length === 0) {
          setLeaderboardData(leaderboardData); // Use mock data for demo
        } else {
          const formattedUsers: LeaderboardUser[] = leaderboardRaw.map((entry: any) => ({
            id: entry.id,
            name: entry.user.user_name || "Anonymous",
            profilePicture: entry.user.avatar_url || "",
            points: entry.point,
            rank: entry.rank,
            accessory: getAccessoryEmoji(entry.accessory?.icon || entry.accessory?.ID),
            accessoryId: entry.accessory?.ID
          }));

          const usersWithAccessories = await Promise.all(
            formattedUsers.map(async (user) => {
              if (user.accessoryId) {
                try {
                  const accessoryEmoji = await fetchAccessoryData(user.accessoryId);
                  return { ...user, accessory: accessoryEmoji };
                } catch (error) {
                  console.error(`Failed to fetch accessory for user ${user.id}:`, error);
                  return user;
                }
              }
              return user;
            })
          );

          setLeaderboardData(usersWithAccessories);
          setImageErrors(new Set());
        }
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
        setLeaderboardData(leaderboardData); // Use mock data for demo
      } finally {
        setTimeout(() => {
          setIsLoading(false);
          setShowCelebration(true);
          setTimeout(() => setShowCelebration(false), 3000);
        }, 1500);
      }
    };

    fetchRankInLeaderboard();
  }, []);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-300 animate-pulse" />;
      case 2:
        return <Trophy className="w-6 h-6 text-gray-300 animate-pulse" />;
      case 3:
        return <Medal className="w-6 h-6 text-orange-300 animate-pulse" />;
      default:
        return <Star className="w-5 h-5 text-blue-300" />;
    }
  };

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 text-white shadow-lg shadow-yellow-300/50";
      case 2:
        return "bg-gradient-to-r from-gray-300 via-gray-400 to-gray-500 text-white shadow-lg shadow-gray-300/50";
      case 3:
        return "bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 text-white shadow-lg shadow-orange-300/50";
      default:
        return "bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 text-white shadow-lg";
    }
  };

  const getCardStyle = (rank: number, index: number) => {
    const baseStyle = "transition-all duration-500 hover:scale-105 hover:shadow-2xl transform-gpu";
    const animationDelay = `animation-delay-${index * 100}ms`;
    
    switch (rank) {
      case 1:
        return `${baseStyle} bg-gradient-to-br from-yellow-50 via-yellow-100 to-amber-100 border-3 border-yellow-300 shadow-xl shadow-yellow-200/50 relative overflow-hidden`;
      case 2:
        return `${baseStyle} bg-gradient-to-br from-gray-50 via-gray-100 to-slate-100 border-3 border-gray-300 shadow-xl shadow-gray-200/50`;
      case 3:
        return `${baseStyle} bg-gradient-to-br from-orange-50 via-orange-100 to-amber-100 border-3 border-orange-300 shadow-xl shadow-orange-200/50`;
      default:
        return `${baseStyle} bg-gradient-to-br from-white via-blue-50 to-purple-50 border-2 border-blue-200 shadow-lg hover:shadow-purple-200/30`;
    }
  };

  const fetchAccessoryData = async (accessoryId: number): Promise<string> => {
    if (accessoryCache.has(accessoryId)) {
      return accessoryCache.get(accessoryId)!.emoji;
    }

    try {
      const response = await GetAccessoryById(accessoryId);
      const accessoryData: AccessoryData = response.data;
      
      setAccessoryCache(prev => new Map(prev.set(accessoryId, accessoryData)));
      
      return accessoryData.emoji;
    } catch (error) {
      console.error(`Error fetching accessory ${accessoryId}:`, error);
      return "🎖️";
    }
  };

  const getAccessoryEmoji = (icon: string | number): string => {
    if (typeof icon === 'number') {
      return "🎖️";
    }
    
    switch (icon) {
      case "Icon1": return "👑";
      case "Icon2": return "🎩";
      case "Icon3": return "🌸";
      case "Icon4": return "🕶️";
      case "Icon5": return "⚡";
      default: return "🎖️";
    }
  };

  // Animated loading component
  const LoadingAnimation = () => (
    <div className="max-w-4xl mx-auto p-6 min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="relative mb-8">
          <div className="w-32 h-32 mx-auto bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 rounded-full flex items-center justify-center animate-spin-slow">
            <Trophy className="w-16 h-16 text-white animate-pulse" />
          </div>
          <div className="absolute inset-0 w-32 h-32 mx-auto bg-gradient-to-r from-yellow-400 to-pink-500 rounded-full animate-ping opacity-20"></div>
        </div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent mb-4 animate-pulse">
          Loading Leaderboard...
        </h2>
        <div className="flex justify-center space-x-2">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="w-4 h-4 bg-gradient-to-r from-emerald-500 to-blue-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.2}s` }}
            ></div>
          ))}
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return <LoadingAnimation />;
  }

  return (
    <div className="overflow-y-hidden relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <Navbar />
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 relative overflow-hidden">
      {/* Animated background elements */}
      {/* <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (
          <FloatingParticle key={i} delay={i * 0.5} duration={3 + Math.random() * 2} />
        ))}
      </div> */}

      {/* {showCelebration && <Confetti />} */}

      <div className="max-w-4xl mx-auto p-6 relative z-10">
        {/* Enhanced Header */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex items-center justify-center mb-6">
            <div className="animate-bounce mr-4">
              <Flame className="w-10 h-10 text-orange-500" />
            </div>
            <h1 className="text-5xl font-black bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent">
              ตารางคะแนน Leaderboard
            </h1>
            <div className="animate-bounce ml-4">
              <Zap className="w-10 h-10 text-yellow-500" />
            </div>
          </div>
          <p className="text-xl text-gray-600 font-medium">
            🌟 See how you rank among our amazing community! 🌟
          </p>
          <div className="mt-4 flex justify-center">
            <div className="bg-gradient-to-r from-emerald-500 to-blue-500 h-1 w-32 rounded-full animate-pulse"></div>
          </div>
        </div>

        {/* Enhanced Top 3 Podium */}
        {LeaderboardData.length >= 3 ? (
          <div className="mb-12 relative">
            <div className="flex justify-center items-end space-x-8 mb-8">
              {/* 2nd Place */}
              <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
                <div className="mb-4 relative">
                  <ProfilePicture 
                    user={LeaderboardData[1]} 
                    size="lg" 
                    borderColor="border-gray-300"
                    showAccessoryAnimation={true}
                  />
                  <div className="absolute -inset-4 bg-gradient-to-r from-gray-300 to-gray-500 rounded-full opacity-20 animate-pulse"></div>
                </div>
                <div className="bg-gradient-to-r from-gray-300 to-gray-500 text-white px-4 py-2 rounded-full text-lg font-bold shadow-lg transform hover:scale-110 transition-transform duration-200">
                  🥈 2nd
                </div>
                <div className="text-center mt-3">
                  <p className="font-bold text-gray-800 text-lg">{LeaderboardData[1].name}</p>
                  <p className="text-gray-600 font-semibold">{LeaderboardData[1].points.toLocaleString()} pts</p>
                </div>
                <div className="w-24 h-20 bg-gradient-to-t from-gray-400 via-gray-300 to-gray-200 rounded-t-xl mt-3 shadow-lg relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-transparent to-white/20"></div>
                </div>
              </div>

              {/* 1st Place - Winner! */}
              <div className="flex flex-col items-center animate-slide-up relative" style={{ animationDelay: '0s' }}>
                <div className="mb-4 relative">
                  <ProfilePicture 
                    user={LeaderboardData[0]} 
                    size="xl" 
                    borderColor="border-yellow-400"
                    showAccessoryAnimation={true}
                  />
                  <div className="absolute -inset-6 bg-gradient-to-r from-yellow-300 to-yellow-500 rounded-full opacity-30 animate-ping"></div>
                  <div className="absolute -inset-4 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full opacity-20 animate-pulse"></div>
                </div>
                <div className="bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 text-white px-6 py-3 rounded-full text-xl font-bold shadow-xl transform hover:scale-110 transition-transform duration-200 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"></div>
                  👑 1st
                </div>
                <div className="text-center mt-3">
                  <p className="font-black text-gray-800 text-xl">{LeaderboardData[0].name}</p>
                  <p className="text-gray-600 font-bold text-lg">{LeaderboardData[0].points.toLocaleString()} pts</p>
                </div>
                <div className="w-28 h-24 bg-gradient-to-t from-yellow-500 via-yellow-400 to-yellow-300 rounded-t-xl mt-3 shadow-xl relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-transparent to-white/30"></div>
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2">
                    <Sparkles className="w-6 h-6 text-yellow-200 animate-spin" />
                  </div>
                </div>
              </div>

              {/* 3rd Place */}
              <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.4s' }}>
                <div className="mb-4 relative">
                  <ProfilePicture 
                    user={LeaderboardData[2]} 
                    size="lg" 
                    borderColor="border-orange-400"
                    showAccessoryAnimation={true}
                  />
                  <div className="absolute -inset-4 bg-gradient-to-r from-orange-300 to-orange-500 rounded-full opacity-20 animate-pulse"></div>
                </div>
                <div className="bg-gradient-to-r from-orange-400 to-orange-600 text-white px-4 py-2 rounded-full text-lg font-bold shadow-lg transform hover:scale-110 transition-transform duration-200">
                  🥉 3rd
                </div>
                <div className="text-center mt-3">
                  <p className="font-bold text-gray-800 text-lg">{LeaderboardData[2].name}</p>
                  <p className="text-gray-600 font-semibold">{LeaderboardData[2].points.toLocaleString()} pts</p>
                </div>
                <div className="w-24 h-16 bg-gradient-to-t from-orange-500 via-orange-400 to-orange-300 rounded-t-xl mt-3 shadow-lg relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-transparent to-white/20"></div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 mb-8 text-xl">Not enough data for Top 3 🎯</div>
        )}

        {/* Enhanced Full Leaderboard */}
        {LeaderboardData.length > 0 ? (
          <div className="space-y-4">
            {LeaderboardData.map((user, index) => (
              <div
                key={user.id}
                className={`${getCardStyle(user.rank, index)} rounded-2xl p-6 animate-slide-up relative overflow-hidden group`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Special effects for top 3 */}
                {user.rank === 1 && (
                  <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/10 via-transparent to-yellow-400/10 animate-pulse"></div>
                )}
                
                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center space-x-6">
                    {/* Enhanced Rank Badge */}
                    <div className={`${getRankBadgeColor(user.rank)} w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl transform transition-all duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                      {user.rank <= 3 ? getRankIcon(user.rank) : user.rank}
                    </div>

                    {/* Enhanced Profile Picture */}
                    <ProfilePicture 
                      user={user} 
                      size="md" 
                      borderColor="border-white"
                      showAccessoryAnimation={user.rank <= 3}
                    />

                    {/* Enhanced User Info */}
                    <div>
                      <h3 className="font-bold text-gray-800 text-xl group-hover:text-blue-600 transition-colors duration-200">
                        {user.name}
                      </h3>
                      <p className="text-gray-600 font-medium">Rank #{user.rank}</p>
                      {user.rank <= 3 && (
                        <div className="flex items-center mt-1">
                          <Star className="w-4 h-4 text-yellow-500 mr-1" />
                          <span className="text-sm text-yellow-600 font-semibold">Top Performer!</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Enhanced Points Display */}
                  <div className="text-right">
                    <div className="text-3xl font-black bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent group-hover:scale-110 transition-transform duration-200">
                      {user.points.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-500 font-semibold">points</div>
                    {user.rank <= 3 && (
                      <div className="mt-1">
                        <Sparkles className="w-5 h-5 text-yellow-500 mx-auto animate-pulse" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Hover overlay effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 mt-6 text-xl">
            No leaderboard data available. 📊
          </div>
        )}

        {/* Enhanced Bottom Message */}
        <div className="text-center mt-12 p-8 bg-gradient-to-r from-emerald-100 via-blue-100 to-purple-100 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-200/20 via-blue-200/20 to-purple-200/20 animate-pulse"></div>
          <div className="relative z-10">
            <div className="flex justify-center mb-4">
              <div className="animate-bounce">
                <div className="text-6xl">🚀</div>
              </div>
            </div>
            <p className="text-2xl font-bold bg-gradient-to-r from-emerald-700 via-blue-700 to-purple-700 bg-clip-text text-transparent mb-2">
              Keep going! Complete more tasks to climb the leaderboard!
            </p>
            <p className="text-lg text-gray-600 font-medium">
              Every point counts towards your journey to the top! 💪✨
            </p>
          </div>
        </div>
      </div>

      {/* Custom CSS for additional animations */}
    </div>
  </div>
  );
};

export default LeaderboardPageBackup;