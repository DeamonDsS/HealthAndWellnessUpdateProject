import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  Crown,
  Sparkles,
  Check,
  Lock,
  Pencil,
  Sun, // Added for theme selection
  Moon, // Added for theme selection
} from 'lucide-react';
import { useUserID } from '../pub/decodetoken';
import { GetAllAccessory } from '../../services/accessory';
import { GetLeaderboardByUserId, UpdateMyAccessory } from '../../services/leaderboard';
import { accessoryEvents } from '../auth/accessoryEvents';
import UploadprofileAccessory from '../auth/uploadprofile_accessory';
import Navbar from '../pub/navbar';
import { User as UserPayload } from '../../interface/auth';
import { UpdateUserSelf } from '../../services/auth';
import ChangePasswordModal from '../auth/ChangePasswordModal';


interface Accessory {
  id: number;
  emoji: string;
  name: string;
  description: string;
  unlocked: boolean;
  requiredPoints: number;
  category: 'crown' | 'hat' | 'flower' | 'cool' | 'cute' | 'special';
}

interface UserSettings {
  selectedAccessory: string;
  displayName: string;
  profilePicture: string;
  theme: 'light' | 'dark';
  notifications: boolean;
}

// Fallback accessories in case API fails
const fallbackAccessories: Accessory[] = [
  // Crown Category
  { id: 1, emoji: "👑", name: "Golden Crown", description: "For the ultimate champion", unlocked: true, requiredPoints: 0, category: 'crown' },
  { id: 2, emoji: "💎", name: "Diamond Crown", description: "Rare and precious", unlocked: false, requiredPoints: 1000, category: 'crown' },

  // Hat Category
  { id: 3, emoji: "🎩", name: "Top Hat", description: "Classic and elegant", unlocked: true, requiredPoints: 0, category: 'hat' },
  { id: 4, emoji: "🧢", name: "Baseball Cap", description: "Casual and sporty", unlocked: true, requiredPoints: 0, category: 'hat' },
  { id: 5, emoji: "🎓", name: "Graduation Cap", description: "For the scholars", unlocked: false, requiredPoints: 500, category: 'hat' },

  // Flower Category
  { id: 6, emoji: "🌸", name: "Cherry Blossom", description: "Beautiful and delicate", unlocked: true, requiredPoints: 0, category: 'flower' },
  { id: 7, emoji: "🌹", name: "Red Rose", description: "Symbol of passion", unlocked: false, requiredPoints: 300, category: 'flower' },
  { id: 8, emoji: "🌻", name: "Sunflower", description: "Bright and cheerful", unlocked: false, requiredPoints: 400, category: 'flower' },

  // Cool Category
  { id: 9, emoji: "🕶️", name: "Cool Sunglasses", description: "Stay cool and stylish", unlocked: true, requiredPoints: 0, category: 'cool' },
  { id: 10, emoji: "⚡", name: "Lightning Bolt", description: "Electric personality", unlocked: false, requiredPoints: 600, category: 'cool' },
  { id: 11, emoji: "🎯", name: "Target", description: "Always on target", unlocked: false, requiredPoints: 700, category: 'cool' },

  // Cute Category
  { id: 12, emoji: "🎀", name: "Pink Bow", description: "Sweet and adorable", unlocked: true, requiredPoints: 0, category: 'cute' },
  { id: 13, emoji: "🦋", name: "Butterfly", description: "Graceful transformation", unlocked: false, requiredPoints: 350, category: 'cute' },
  { id: 14, emoji: "🌟", name: "Shining Star", description: "You're a star!", unlocked: false, requiredPoints: 800, category: 'cute' },

  // Special Category
  { id: 15, emoji: "🔥", name: "Fire", description: "You're on fire!", unlocked: false, requiredPoints: 1500, category: 'special' },
  { id: 16, emoji: "✨", name: "Magic Sparkles", description: "Magical and mystical", unlocked: false, requiredPoints: 2000, category: 'special' },
];

const SettingsPage: React.FC = () => {
  const [userSettings, setUserSettings] = useState<UserSettings>(() => {
    // Initialize theme from local storage or default to 'light'
    const storedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    return {
      selectedAccessory: "👑",
      displayName: "Loading...",
      profilePicture: "",
      theme: storedTheme || 'light',
      notifications: true
    }
  });

  const [accessories, setAccessories] = useState<Accessory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('crown');
  const [userPoints, setUserPoints] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoadingAccessories, setIsLoadingAccessories] = useState(true);
  const [isLoadingUserData, setIsLoadingUserData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for Modal and Name Editing
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempDisplayName, setTempDisplayName] = useState("Loading...");
  const [authProvider, setAuthProvider] = useState<string>('local');

  // Get user ID
  const userId = useUserID() ?? "0";
  const numericUserId = parseInt(userId);

  // --- Theme Toggler Effect ---
  useEffect(() => {
    const root = window.document.documentElement;
    localStorage.setItem('theme', userSettings.theme);
    if (userSettings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userSettings.theme]);
  // ------------------------------

  useEffect(() => {
    const fetchUserData = async () => {
      if (!numericUserId) return;
      setIsLoadingUserData(true);
      try {
        const res = await GetLeaderboardByUserId(numericUserId);
        const userData = res?.data || res;
        const userObject = userData?.user;
        const fetchedName = userObject?.user_name;

        // Apply fetched data
        setUserPoints(userData?.point ?? 0);
        setUserSettings(prev => ({
          ...prev,
          displayName: fetchedName ?? "User",
          selectedAccessory: userData?.accessory?.emoji ?? prev.selectedAccessory,
          profilePicture: userObject?.avatar_url ?? "",
        }));

        setTempDisplayName(fetchedName ?? "User");
        setAuthProvider(userObject?.auth_provider || 'local');

      } catch (err) {
        setError("Failed to load user data.");
        console.error(err);
      } finally {
        setIsLoadingUserData(false);
      }
    };
    fetchUserData();
  }, [numericUserId]);

  // Fetch accessories from API
  useEffect(() => {
    const fetchAccessories = async () => {
      try {
        setIsLoadingAccessories(true);
        setError(null);

        const response = await GetAllAccessory();

        let accessoriesData = response;
        if (response && typeof response === 'object' && response.data) {
          accessoriesData = response.data;
        }
        if (response && typeof response === 'object' && response.accessories) {
          accessoriesData = response.accessories;
        }

        if (!Array.isArray(accessoriesData)) {
          console.error('Expected array but got:', typeof accessoriesData, accessoriesData);
          throw new Error('API response is not an array');
        }

        const transformedAccessories: Accessory[] = accessoriesData.map((item: any) => ({
          id: item.ID || item.id,
          emoji: item.emoji || "🎯",
          name: item.name,
          description: item.description || "",
          unlocked: item.unlocked || false,
          requiredPoints: item.required_points || item.requiredPoints || 0,
          category: item.category || 'special'
        }));

        // Mark accessories as unlocked based on user points
        const accessoriesWithUnlockStatus = transformedAccessories.map(accessory => ({
          ...accessory,
          unlocked: accessory.unlocked || userPoints >= accessory.requiredPoints
        }));

        setAccessories(accessoriesWithUnlockStatus);

      } catch (err) {
        console.error('Failed to fetch accessories:', err);
        setError('Failed to load accessories. Using fallback data.');

        // Fallback to hardcoded accessories if API fails
        const accessoriesWithUnlockStatus = fallbackAccessories.map(accessory => ({
          ...accessory,
          unlocked: accessory.unlocked || userPoints >= accessory.requiredPoints
        }));
        setAccessories(accessoriesWithUnlockStatus);
      } finally {
        setIsLoadingAccessories(false);
      }
    };

    // Only fetch accessories after we have user points
    if (!isLoadingUserData) {
      fetchAccessories();
    }
  }, [userPoints, isLoadingUserData]);

  // Function to save display name
  const handleSaveName = async () => {
    if (tempDisplayName === userSettings.displayName) {
      setIsEditingName(false);
      return;
    }

    setIsLoading(true);

    const userPayload: UserPayload = {
      user_name: tempDisplayName,
      role_id: 0
    };

    try {
      await UpdateUserSelf(String(numericUserId), userPayload);

      setUserSettings(prev => ({ ...prev, displayName: tempDisplayName }));
      setMessage('Display name updated successfully! ✅');
      setIsEditingName(false);

    } catch (error) {
      console.error('Failed to update display name:', error);
      setMessage('Failed to save display name. Please try again. ❌');
      setTempDisplayName(userSettings.displayName);
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  // Save all settings (Accessory and Name)
  const saveSettings = async () => {
    setIsLoading(true);
    setMessage(null);

    // 1. Save Name
    if (isEditingName) {
      await handleSaveName();
    }

    // 2. Save Accessory
    const selectedAccessoryObj = accessories.find(acc => acc.emoji === userSettings.selectedAccessory);

    if (!selectedAccessoryObj) {
      setMessage('Selected accessory not found. Please select an accessory first. ❌');
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    try {
      const res: any = await UpdateMyAccessory(selectedAccessoryObj.id);
        if (res?.status !== 200) {
          setMessage(res?.status === 403
            ? 'แต้มไม่พอสำหรับ accessory นี้ 🔒'
            : 'Failed to save accessory. Please try again. ❌');
          return; // finally ด้านล่างยังทำงานตามปกติ
        }
        setMessage('Settings saved successfully!');

    } catch (error) {
      setMessage('Failed to save accessory. Please try again. ❌');
      console.error('Save settings error:', error);
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };


  const selectAccessory = (accessory: Accessory) => {
    if (!accessory.unlocked && userPoints < accessory.requiredPoints) {
      setMessage(`You need ${accessory.requiredPoints - userPoints} more points to unlock this accessory! 🔒`);
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    // Update local state
    setUserSettings(prev => ({ ...prev, selectedAccessory: accessory.emoji }));

    // Emit event for real-time updates to other components
    accessoryEvents.emit(accessory.emoji);
  };

  const categories = [
    { id: 'crown', name: 'Crowns', icon: Crown, color: 'from-yellow-400 to-yellow-600' },
    { id: 'hat', name: 'Hats', icon: Settings, color: 'from-blue-400 to-blue-600' },
    { id: 'flower', name: 'Flowers', icon: Sparkles, color: 'from-pink-400 to-pink-600' },
    { id: 'cool', name: 'Cool', icon: Settings, color: 'from-purple-400 to-purple-600' },
    { id: 'cute', name: 'Cute', icon: Sparkles, color: 'from-green-400 to-green-600' },
    { id: 'special', name: 'Special', icon: Crown, color: 'from-red-400 to-red-600' },
  ];

  const filteredAccessories = accessories.filter(acc => acc.category === selectedCategory);

  // Loading screen
  if (isLoadingAccessories || isLoadingUserData) {
    return (
      <div className="max-w-6xl mx-auto p-6 min-h-screen">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              {isLoadingUserData ? "Loading user data..." : "Loading accessories..."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-y-hidden relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 dark:text-white">บัญชีของคุณ</h1>
              <p className="text-gray-600 dark:text-gray-400">Customize your profile and preferences</p>
            </div>
          </div>

          <button
            onClick={saveSettings}
            disabled={isLoading}
            className={`flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl ${
              isLoading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 rounded-lg font-medium bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-800 dark:text-yellow-100 dark:border-yellow-700">
            {error}
          </div>
        )}

        {/* Message Display */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg font-medium ${
            message.includes('successfully') || message.includes('✅')
              ? 'bg-green-100 text-green-800 border border-green-200 dark:bg-green-800 dark:text-green-100 dark:border-green-700'
              : message.includes('🔒')
              ? 'bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-800 dark:text-yellow-100 dark:border-yellow-700'
              : 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-800 dark:text-red-100 dark:border-red-700'
          }`}>
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Preview */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sticky top-6 transition-colors duration-300">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Profile Preview</h2>

              <div className="text-center">
                <div className="relative inline-block mb-4">
                  <UploadprofileAccessory />
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{userSettings.displayName}</h3>
                <div className="bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900 dark:to-pink-900 rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-300" />
                    <span className="text-purple-600 dark:text-purple-300 font-semibold">{userPoints} Points</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Display Name</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={tempDisplayName}
                        onChange={(e) => setTempDisplayName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 dark:disabled:bg-gray-700 dark:bg-gray-900 dark:text-white"
                        disabled={!isEditingName}
                      />
                      {isEditingName ? (
                        <button onClick={handleSaveName} className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                          <Check className="w-5 h-5" />
                        </button>
                      ) : (
                        <button onClick={() => setIsEditingName(true)} className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                          <Pencil className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Change Password / Google Auth Info */}
                  {authProvider === 'local' ? (
                    <button
                      onClick={() => setIsPasswordModalOpen(true)}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium mb-4"
                    >
                      Change Password
                    </button>
                  ) : (
                    <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png" alt="Google" className="w-4 h-4" />
                      <span>Logged in with Google</span>
                    </div>
                  )}

                </div>
              </div>
            </div>
          </div>

          {/* Accessory Selection */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">Choose Your Accessory</h2>
                <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                  <Sparkles className="w-4 h-4" />
                  <span>Current: {userSettings.selectedAccessory}</span>
                </div>
              </div>

              {/* Category Tabs */}
              <div className="flex flex-wrap gap-2 mb-6">
                {categories.map((category) => {
                  const IconComponent = category.icon;
                  return (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                        selectedCategory === category.id
                          ? `bg-gradient-to-r ${category.color} text-white shadow-lg`
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      <IconComponent className="w-4 h-4" />
                      <span>{category.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Accessories Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {filteredAccessories.map((accessory) => {
                  const isSelected = userSettings.selectedAccessory === accessory.emoji;
                  const canUnlock = userPoints >= accessory.requiredPoints;
                  const isUnlocked = accessory.unlocked || canUnlock;

                  return (
                    <div
                      key={accessory.id}
                      onClick={() => isUnlocked && selectAccessory(accessory)}
                      className={`
                        relative p-4 rounded-xl border-2 transition-all duration-200 
                        ${isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'}
                        ${isSelected
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900 shadow-lg scale-105'
                          : isUnlocked
                          ? 'border-gray-200 bg-white dark:bg-gray-900 hover:border-blue-300 hover:shadow-md hover:scale-102 dark:border-gray-700'
                          : 'border-gray-200 bg-gray-50 dark:bg-gray-700 opacity-60'
                        }
                      `}
                    >
                      {/* Lock Overlay for Locked Items */}
                      {!isUnlocked && (
                        <div className="absolute inset-0 bg-black bg-opacity-20 rounded-xl flex items-center justify-center">
                          <div className="bg-white rounded-full p-2 shadow-lg dark:bg-gray-600">
                            <Lock className="w-4 h-4 text-gray-600 dark:text-white" />
                          </div>
                        </div>
                      )}

                      {/* Selected Indicator */}
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}

                      <div className="text-center">
                        <div className="text-4xl mb-2">{accessory.emoji}</div>
                        <h3 className="font-semibold text-gray-800 dark:text-white text-sm mb-1">{accessory.name}</h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">{accessory.description}</p>

                        {!accessory.unlocked && (
                          <div className="flex items-center justify-center space-x-1">
                            <Sparkles className="w-3 h-3 text-yellow-500" />
                            <span className={`text-xs font-medium ${
                              canUnlock ? 'text-green-600' : 'text-red-600 dark:text-red-400'
                            }`}>
                              {accessory.requiredPoints} pts
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Empty state */}
              {filteredAccessories.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No accessories found in this category
                </div>
              )}

              {/* Category Info */}
              <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <h3 className="font-semibold text-gray-800 dark:text-white mb-2">
                  {categories.find(c => c.id === selectedCategory)?.name} Collection
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {selectedCategory === 'crown' && "Royal accessories for true champions"}
                  {selectedCategory === 'hat' && "Classic headwear for every occasion"}
                  {selectedCategory === 'flower' && "Beautiful floral accessories"}
                  {selectedCategory === 'cool' && "Stylish accessories for the trendy"}
                  {selectedCategory === 'cute' && "Adorable accessories to show your sweet side"}
                  {selectedCategory === 'special' && "Rare and exclusive accessories for top performers"}
                </p>

                <div className="flex items-center justify-between mt-3">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Unlocked: {filteredAccessories.filter(a => a.unlocked || userPoints >= a.requiredPoints).length}/{filteredAccessories.length}
                  </div>
                  <div className="text-sm text-purple-600 dark:text-purple-300 font-medium">
                    Your Points: {userPoints}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Settings */}
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-colors duration-300">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Additional Settings</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white mb-3">Appearance</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Theme</span>
                  {/* Styled Theme Switch */}
                  <div className="inline-flex rounded-lg border border-gray-300 dark:border-gray-600 p-0.5 bg-gray-100 dark:bg-gray-900">
                    <button
                      onClick={() => setUserSettings(prev => ({ ...prev, theme: 'light' }))}
                      className={`flex items-center px-3 py-1 text-sm rounded-md transition-colors duration-200 ${
                        userSettings.theme === 'light'
                          ? 'bg-white text-blue-600 shadow dark:bg-gray-700 dark:text-blue-400'
                          : 'text-gray-600 dark:text-gray-400 hover:text-blue-500'
                      }`}
                    >
                      <Sun className="w-4 h-4 mr-1" /> Light
                    </button>
                    <button
                      onClick={() => setUserSettings(prev => ({ ...prev, theme: 'dark' }))}
                      className={`flex items-center px-3 py-1 text-sm rounded-md transition-colors duration-200 ${
                        userSettings.theme === 'dark'
                          ? 'bg-gray-900 text-yellow-400 shadow dark:bg-gray-700'
                          : 'text-gray-600 dark:text-gray-400 hover:text-yellow-500'
                      }`}
                    >
                      <Moon className="w-4 h-4 mr-1" /> Dark
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white mb-3">Points Progress</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Current Points</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400">{userPoints}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Next Unlock</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {Math.min(...accessories.filter(a => !a.unlocked && userPoints < a.requiredPoints).map(a => a.requiredPoints)) || 'All Unlocked!'} pts
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min((userPoints / 2000) * 100, 100)}%`
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
};

export default SettingsPage;