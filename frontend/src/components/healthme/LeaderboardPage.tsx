import React, { useEffect, useState } from 'react';
import { Crown, Trophy, Medal, Star, Flame, Zap } from 'lucide-react';
import { GetLeaderboardByRank } from '../../services/leaderboard';
import { GetAccessoryById } from '../../services/accessory';
import './LeaderboardPage.css';
import Navbar from '../pub/navbar';
import { useTheme } from '../../ThemeProvider';
import { useTranslation } from 'react-i18next';

// --- Interfaces and Mock Data (คงเดิม) ---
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
    { id: 1, name: "Emma Wilson", profilePicture: "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400", points: 2850, rank: 1, accessory: "👑" },
    { id: 2, name: "Alex Chen", profilePicture: "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400", points: 2720, rank: 2, accessory: "🎩" },
    { id: 3, name: "Sarah Johnson", profilePicture: "https://images.pexels.com/photos/1130626/pexels-photo-1130626.jpeg?auto=compress&cs=tinysrgb&w=400", points: 2650, rank: 3, accessory: "🌸" },
    { id: 4, name: "Mike Rodriguez", profilePicture: "https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=400", points: 2480, rank: 4, accessory: "🕶️" },
    { id: 5, name: "Lisa Park", profilePicture: "https://images.pexels.com/photos/1036623/pexels-photo-1036623.jpeg?auto=compress&cs=tinysrgb&w=400", points: 2350, rank: 5, accessory: "🎀" },
];

// --- AnimatedNumber Component (คงเดิม ) ---
const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [currentValue, setCurrentValue] = useState(0);
  const duration = 1500;

  useEffect(() => {
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCurrentValue(Math.floor(progress * value));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [value]);

  return <span>{currentValue.toLocaleString()}</span>;
};

// --- Animation Components (คงเดิม) ---
const FloatingParticle: React.FC<{ delay: number; duration: number }> = ({ delay, duration }) => {
  const particles = ['✨', '⭐', '💫', '🌟', '💥'];
  const particle = particles[Math.floor(Math.random() * particles.length)];
  return (<div className="absolute text-2xl pointer-events-none opacity-70" style={{ left: `${Math.random() * 100}%`, animationDelay: `${delay}s`, animationDuration: `${duration}s`, }}><div className="animate-bounce"><div className="animate-pulse">{particle}</div></div></div>);
};

const Confetti: React.FC = () => {
  return (<div className="absolute inset-0 pointer-events-none overflow-hidden">{[...Array(20)].map((_, i) => (<div key={i} className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-bounce" style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s`, animationDuration: `${2 + Math.random() * 2}s`, }} />))}</div>);
};


const LeaderboardPage: React.FC = () => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { t } = useTranslation("leaderboard_page")

  const [LeaderboardData, setLeaderboardData] = useState<LeaderboardUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());
  const [accessoryCache, setAccessoryCache] = useState<Map<number, AccessoryData>>(new Map());
  const [showCelebration, setShowCelebration] = useState(false);

  const handleImageError = (userId: number) => { setImageErrors(prev => new Set(prev).add(userId)); };
  const getInitials = (name: string | undefined) => { if (!name) return '?'; return name.split(' ').map(word => word.charAt(0)).join('').substring(0, 2).toUpperCase(); };

  // --- UPDATED: ProfilePicture Component ---
  const ProfilePicture: React.FC<{ user: LeaderboardUser; size: 'sm' | 'md' | 'lg' | 'xl'; borderColor?: string; showAccessoryAnimation?: boolean; }> = ({ user, size, borderColor = 'border-white', showAccessoryAnimation = false }) => {
    const sizeClasses = { sm: 'w-14 h-14', md: 'w-16 h-16', lg: 'w-20 h-20', xl: 'w-24 h-24' };
    const textSizeClasses = { sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl' };
    const hasError = imageErrors.has(user.id);
    const finalBorderColor = isDarkMode && borderColor === 'border-white' ? 'dark:border-gray-800' : borderColor;

    const profileImageContainerClasses = `relative ${user.rank === 1 ? 'glowing-effect' : ''}`;

    // NEW: Add 'glowing-effect' class if rank is 1
    // const containerClasses = `relative group ${user.rank === 1 ? 'glowing-effect' : ''}`;

     return (
      // The main container is just a 'relative group' now
      <div className="relative group">
        {/* This new inner container will hold the profile image and its glow */}
        <div className={profileImageContainerClasses}>
          {!hasError && user.profilePicture ? (
            <img src={user.profilePicture} alt={`${user.name} profile`} referrerPolicy="no-referrer" className={`${sizeClasses[size]} rounded-full object-cover border-4 ${finalBorderColor} shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`} onError={() => handleImageError(user.id)} onLoad={() => { setImageErrors(prev => { const newSet = new Set(prev); newSet.delete(user.id); return newSet; }); }} />
          ) : (
            <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-emerald-400 via-blue-500 to-purple-600 border-4 ${finalBorderColor} shadow-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}>
              <span className={`${textSizeClasses[size]} font-bold text-white`}>{getInitials(user.name)}</span>
            </div>
          )}
        </div>
        
        {/* Accessory is now outside the glowing container, but inside the main relative container */}
        <div className={`absolute ${size === 'xl' ? '-top-4 -right-4 text-4xl' : size === 'lg' ? '-top-3 -right-3 text-3xl' : '-top-1 -right-1 text-xl'} ${showAccessoryAnimation ? 'animate-bounce' : ''}`}>
          <div className="drop-shadow-lg filter">{user.accessory}</div>
        </div>

        {/* Hover effect remains the same */}
        <div className={`absolute inset-0 rounded-full bg-gradient-to-r from-yellow-400 to-pink-500 opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-lg ${sizeClasses[size]}`}></div>
      </div>
    );
  };
  
  const fetchAccessoryData = async (accessoryId: number): Promise<string> => {
    if (accessoryCache.has(accessoryId)) { return accessoryCache.get(accessoryId)!.emoji; }
    try {
      const response = await GetAccessoryById(accessoryId);
      const accessoryData: AccessoryData = response.data;
      setAccessoryCache(prev => new Map(prev.set(accessoryId, accessoryData)));
      return accessoryData.emoji;
    } catch (error) { console.error(`Error fetching accessory ${accessoryId}:`, error); return "🎖️"; }
  };

  const getAccessoryEmoji = (icon: string | number): string => {
    if (typeof icon === 'number') { return "🎖️"; }
    switch (icon) {
      case "Icon1": return "👑"; case "Icon2": return "🎩"; case "Icon3": return "🌸"; case "Icon4": return "🕶️"; case "Icon5": return "⚡"; default: return "🎖️";
    }
  };

  useEffect(() => {
    const fetchRankInLeaderboard = async () => {
      setIsLoading(true);
      try {
        const res = await GetLeaderboardByRank();
        const leaderboardRaw = res.data;

        if (!leaderboardRaw || leaderboardRaw.length === 0) {
          setLeaderboardData(leaderboardData);
        } else {
          const formattedUsers: LeaderboardUser[] = leaderboardRaw.map((entry: any) => ({
            id: entry.id, name: entry.user.user_name || "Anonymous", profilePicture: entry.user.avatar_url || "", points: entry.point, rank: entry.rank, accessory: getAccessoryEmoji(entry.accessory?.icon || entry.accessory?.ID), accessoryId: entry.accessory?.ID
          }));

          const usersWithAccessories = await Promise.all(
            formattedUsers.map(async (user) => {
              if (user.accessoryId && typeof user.accessoryId === 'number') {
                try {
                  const accessoryEmoji = await fetchAccessoryData(user.accessoryId);
                  return { ...user, accessory: accessoryEmoji };
                } catch (error) { console.error(`Failed to fetch accessory for user ${user.id}:`, error); return user; }
              }
              return user;
            })
          );
          setLeaderboardData(usersWithAccessories);
          setImageErrors(new Set());
        }
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
        setLeaderboardData(leaderboardData);
      } finally {
        setTimeout(() => {
          setIsLoading(false);
          setShowCelebration(true);
          setTimeout(() => setShowCelebration(false), 4000);
        }, 1500);
      }
    };
    fetchRankInLeaderboard();
  }, []);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-yellow-200" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-200" />;
    if (rank === 3) return <Trophy className="w-6 h-6 text-orange-200" />;
    return <Star className="w-5 h-5 text-blue-300" />;
  };

  const getRankBadgeColor = (rank: number) => {
    const styles = {
      light: {
        1: "bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 text-white shadow-lg shadow-yellow-300/50",
        2: "bg-gradient-to-r from-gray-300 via-gray-400 to-gray-500 text-white shadow-lg shadow-gray-300/50",
        3: "bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 text-white shadow-lg shadow-orange-300/50",
        default: "bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 text-white shadow-lg"
      },
      dark: {
        1: "bg-gradient-to-r from-yellow-500 via-yellow-600 to-yellow-700 text-white shadow-lg shadow-yellow-500/30",
        2: "bg-gradient-to-r from-gray-500 via-gray-600 to-gray-700 text-white shadow-lg shadow-gray-500/30",
        3: "bg-gradient-to-r from-orange-500 via-orange-600 to-orange-700 text-white shadow-lg shadow-orange-500/30",
        default: "bg-gray-700 text-gray-200 shadow-lg"
      }
    };
    const mode = isDarkMode ? 'dark' : 'light';
    return styles[mode][rank as 1|2|3] || styles[mode].default;
  };

  const getCardStyle = (rank: number) => {
    const baseStyle = "transition-all duration-500 hover:scale-[1.03] hover:shadow-2xl transform-gpu relative overflow-hidden shine-effect";
    const styles = {
      light: {
        1: `${baseStyle} bg-gradient-to-br from-yellow-50 via-yellow-100 to-amber-100 border-2 border-yellow-300 shadow-xl shadow-yellow-200/50`,
        2: `${baseStyle} bg-gradient-to-br from-gray-50 via-gray-100 to-slate-100 border-2 border-gray-300 shadow-xl shadow-gray-200/50`,
        3: `${baseStyle} bg-gradient-to-br from-orange-50 via-orange-100 to-amber-100 border-2 border-orange-300 shadow-xl shadow-orange-200/50`,
        default: `${baseStyle} bg-white/70 border border-gray-200 shadow-lg hover:shadow-purple-200/30`
      },
      dark: {
        1: `${baseStyle} bg-gray-800/80 backdrop-blur-sm border-2 border-yellow-500/50 shadow-xl shadow-yellow-500/10`,
        2: `${baseStyle} bg-gray-800/80 backdrop-blur-sm border-2 border-gray-500/50 shadow-xl shadow-gray-500/10`,
        3: `${baseStyle} bg-gray-800/80 backdrop-blur-sm border-2 border-orange-500/50 shadow-xl shadow-orange-500/10`,
        default: `${baseStyle} bg-gray-800/70 backdrop-blur-sm border border-gray-700 shadow-lg hover:shadow-purple-500/10`
      }
    };
    const mode = isDarkMode ? 'dark' : 'light';
    return styles[mode][rank as 1|2|3] || styles[mode].default;
  };

  const LoadingAnimation = () => (
    <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-slate-50'}`}>
      <div className="text-center">
        <div className="relative mb-8">
          <div className="w-32 h-32 mx-auto bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 rounded-full flex items-center justify-center animate-spin-slow"><Trophy className="w-16 h-16 text-white animate-pulse" /></div>
          <div className="absolute inset-0 w-32 h-32 mx-auto bg-gradient-to-r from-yellow-400 to-pink-500 rounded-full animate-ping opacity-20"></div>
        </div>
        <h2 className={`text-3xl font-bold mb-4 animate-pulse ${isDarkMode ? 'text-gray-300' : 'bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent'}`}>{t("loading_text")}</h2>
      </div>
    </div>
  );

  if (isLoading) {
    return <LoadingAnimation />;
  }

  // The rest of the component remains the same
  return (
    <div className="overflow-y-auto relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300 animated-gradient">
      <Navbar />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (<FloatingParticle key={i} delay={i * 0.5} duration={3 + Math.random() * 2} />))}
      </div>
      {showCelebration && <Confetti />}

      <div className="max-w-4xl mx-auto p-6 relative z-10">
        <div className="text-center mb-12 animate-fade-in" style={{ animationDuration: '1s' }}>
          <div className="flex items-center justify-center mb-6">
            <div className="animate-bounce mr-4"><Flame className="w-10 h-10 text-orange-500" /></div>
            <h1 className="text-5xl font-black bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500 dark:from-emerald-400 dark:via-blue-400 dark:to-purple-400 bg-clip-text text-transparent">{ t("title") }</h1>
            <div className="animate-bounce ml-4"><Zap className="w-10 h-10 text-yellow-400" /></div>
          </div>
          <p className="text-xl text-gray-600 dark:text-gray-400 font-medium">{t("subtitle")}</p>
        </div>

        {LeaderboardData.length >= 3 && (
          <div className="mb-12 relative">
            <div className="flex justify-center items-end space-x-4 md:space-x-8 mb-8">
              {/* 2nd Place */}
              <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.4s', animationDuration: '0.8s' }}>
                <ProfilePicture user={LeaderboardData[1]} size="lg" borderColor="border-gray-300 dark:border-gray-600" showAccessoryAnimation={true} />
                <div className="text-center mt-3">
                  <p className="font-bold text-gray-800 dark:text-gray-200 text-lg">{LeaderboardData[1].name}</p>
                  <p className="text-gray-600 dark:text-gray-400 font-semibold"><AnimatedNumber value={LeaderboardData[1].points} /> pts</p>
                </div>
                <div className="w-24 h-20 bg-gray-200 dark:bg-gray-700 rounded-t-xl mt-3 shadow-lg relative overflow-hidden"><div className="podium-glow podium-glow-silver"></div></div>
              </div>
              {/* 1st Place */}
              <div className="flex flex-col items-center animate-slide-up relative" style={{ animationDelay: '0.2s', animationDuration: '0.8s' }}>
                <ProfilePicture user={LeaderboardData[0]} size="xl" borderColor="border-yellow-400 dark:border-yellow-500" showAccessoryAnimation={true} />
                <div className="text-center mt-3">
                  <p className="font-black text-gray-800 dark:text-gray-100 text-xl">{LeaderboardData[0].name}</p>
                  <p className="text-gray-600 dark:text-gray-300 font-bold text-lg"><AnimatedNumber value={LeaderboardData[0].points} /> pts</p>
                </div>
                <div className="w-28 h-24 bg-yellow-300 dark:bg-yellow-600 rounded-t-xl mt-3 shadow-xl relative overflow-hidden"><div className="podium-glow podium-glow-gold"></div></div>
              </div>
              {/* 3rd Place */}
              <div className="flex flex-col items-center animate-slide-up" style={{ animationDelay: '0.6s', animationDuration: '0.8s' }}>
                <ProfilePicture user={LeaderboardData[2]} size="lg" borderColor="border-orange-400 dark:border-orange-500" showAccessoryAnimation={true} />
                <div className="text-center mt-3">
                  <p className="font-bold text-gray-800 dark:text-gray-200 text-lg">{LeaderboardData[2].name}</p>
                  <p className="text-gray-600 dark:text-gray-400 font-semibold"><AnimatedNumber value={LeaderboardData[2].points} /> pts</p>
                </div>
                <div className="w-24 h-16 bg-orange-300 dark:bg-orange-700 rounded-t-xl mt-3 shadow-lg relative overflow-hidden"><div className="podium-glow podium-glow-bronze"></div></div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {LeaderboardData.map((user, index) => (
            <div key={user.id} className={`${getCardStyle(user.rank)} rounded-2xl p-4 md:p-6 animate-slide-up group`} style={{ animationDelay: `${0.8 + index * 0.1}s`, animationDuration: '0.6s' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 md:space-x-6">
                  <div className={`${getRankBadgeColor(user.rank)} w-12 h-12 md:w-16 md:h-16 rounded-2xl flex items-center justify-center font-bold text-xl md:text-2xl transform transition-all duration-300 group-hover:scale-110 group-hover:rotate-[-5deg]`}>
                    {user.rank <= 3 ? getRankIcon(user.rank) : user.rank}
                  </div>
                  <ProfilePicture user={user} size="md" borderColor="border-white" showAccessoryAnimation={user.rank <= 3} />
                  <div>
                    <h3 className={`font-bold text-lg md:text-xl group-hover:text-blue-500 transition-colors duration-200 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>{user.name}</h3>
                    <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Rank #{user.rank}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl md:text-3xl font-black bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500 dark:from-emerald-400 dark:via-blue-400 dark:to-purple-400 bg-clip-text text-transparent group-hover:scale-110 transition-transform duration-200">
                    <AnimatedNumber value={user.points} />
                  </div>
                  <div className={`text-sm font-semibold ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>points</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={`text-center mt-12 p-8 rounded-2xl shadow-lg relative overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-gradient-to-r from-emerald-100 via-blue-100 to-purple-100'}`}>
          <div className="relative z-10">
            <div className="flex justify-center mb-4"><div className="animate-bounce text-6xl">🚀</div></div>
            <p className="text-2xl font-bold bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 dark:from-emerald-400 dark:via-blue-400 dark:to-purple-400 bg-clip-text text-transparent mb-2">{t("cta_title")}</p>
            <p className={`text-lg font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{t("cta_subtitle")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
