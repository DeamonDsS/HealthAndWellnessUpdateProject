import React, { useState, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { Uploadprofile as UploadProfileService, UpdateUserSelf, GetUsersById } from '../../services/auth';
import { GetLeaderboardByUserId } from '../../services/leaderboard';
import { User } from '../../interface/auth';
import { useUserID } from '../pub/decodetoken';
import { accessoryEvents } from './accessoryEvents';

const Uploadprofile = () => {
  const userId = useUserID();

  const [, setFileInfo] = useState({
    url: '',
    file_name: '',
    media_type: 'avatar',
  });

  const [user, setUser] = useState<User>({
    avatar_url: '',
  });

  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [userAccessory, setUserAccessory] = useState<string>("👑"); // Default fallback accessory

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setIsUploading(true);

    try {
      // Preview the uploaded image immediately
      const previewURL = URL.createObjectURL(file);
      setPreviewAvatar(previewURL);

      // Prepare FormData
      const formData = new FormData();
      formData.append('file', file);

     

      const res = await UploadProfileService(userId, formData);
      

      if (res?.url) {
        setFileInfo(res);

        const latestUserRes = await GetUsersById(userId);
        if (latestUserRes?.data) {
          const fullUser = latestUserRes.data;

          const updatedUser = {
            ...fullUser,
            avatar_url: res.url,
          };

         
          const updateRes = await UpdateUserSelf(userId, updatedUser);
          

          const refreshedRes = await GetUsersById(userId);
          if (refreshedRes?.data) {
            setUser(refreshedRes.data);
          }
        }
      } else {
        console.error('Upload failed: No URL returned', res);
      }
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  // Fetch user accessory from leaderboard
  useEffect(() => {
    const fetchUserAccessory = async () => {
      if (userId) {
        try {
          const numericUserId = parseInt(userId);
          const res = await GetLeaderboardByUserId(numericUserId);
          
         
          
          // Extract data from response
          const userData = res?.data || res;
          const currentAccessory = userData?.accessory;
          
          
          
          // Set current accessory if available
          if (currentAccessory && currentAccessory.emoji) {
            
            setUserAccessory(currentAccessory.emoji);
          }
        } catch (error) {
          console.error("Failed to get user accessory:", error);
        }
      }
    };

    fetchUserAccessory();

    // Subscribe to real-time accessory changes
    const unsubscribe = accessoryEvents.subscribe((newAccessory) => {
      setUserAccessory(newAccessory);
    });

    // Cleanup subscription on unmount
    return unsubscribe;
  }, [userId]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (userId) {
        try {
          const userRes = await GetUsersById(userId);
          if (userRes?.data) {
            setUser(userRes.data);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    };
    fetchUserData();
  }, [userId]);

  return (
    <div className="relative inline-block">
      <div className="relative w-20 h-20 md:w-20 md:h-20">
        {isUploading ? (
          <div className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-200">
            <span className="text-xs text-gray-500">Uploading...</span>
          </div>
        ) : previewAvatar ? (
          <img
            src={previewAvatar}
            alt="Profile Preview"
            className="w-20 h-20 rounded-full object-cover border border-gray-300"
          />
        ) : user.avatar_url ? (
          <img
            src={user.avatar_url}
            alt="Profile"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover border border-gray-300"
          />
        ) : (
          <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center text-2xl text-gray-500">
            {user.user_name?.charAt(0).toUpperCase() || '?'}
          </div>
        )}

        <input
          type="file"
          id="avatarUpload"
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
          disabled={isUploading}
        />
        <label
          htmlFor="avatarUpload"
          className={`absolute bottom-0 right-0 bg-white border border-gray-300 p-1 rounded-full shadow-md cursor-pointer ${
            isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
          }`}
        >
          <Pencil className="text-gray-700 size-4" />
        </label>
      </div>

      {/* Accessory Display */}
      <div className="absolute -top-2 -right-2 text-2xl drop-shadow-md z-10">
        {userAccessory}
      </div>
    </div>
  );
};

export default Uploadprofile;