import React, { useState, useEffect } from 'react';
import { Upload, User } from 'lucide-react';
import { Uploadprofile as UploadProfileService, UpdateUserSelf, GetUsersById } from '../../services/auth';
import { User as UserType } from '../../interface/auth';
import { useUserID } from '../pub/decodetoken';

const UploadprofileButton = () => {
  const userId = useUserID();

  const [FileInfo, setFileInfo] = useState({
    url: '',
    file_name: '',
    media_type: 'avatar',
  });

  const [user, setUser] = useState<UserType>({
    avatar_url: '',
  });

  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setIsUploading(true);

    try {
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

         
          await UpdateUserSelf(userId, updatedUser);
         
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
    <div className="inline-block">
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
        className={`
          inline-flex items-center gap-2 px-4 py-2 
          bg-blue-600 hover:bg-blue-700 text-white font-medium 
          rounded-lg shadow-md transition-colors duration-200 cursor-pointer
          ${isUploading 
            ? 'opacity-50 cursor-not-allowed bg-gray-400 hover:bg-gray-400' 
            : 'hover:shadow-lg'
          }
        `}
      >
        {isUploading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            Uploading...
          </>
        ) : user.avatar_url ? (
          <>
            <User className="w-4 h-4" />
            Update Profile Picture
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            Upload Profile Picture
          </>
        )}
      </label>
    </div>
  );
};

export default UploadprofileButton;