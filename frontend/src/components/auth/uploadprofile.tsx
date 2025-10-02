import React, { useState, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { Uploadprofile as UploadProfileService, UpdateUserSelf, GetUsersById } from '../../services/auth';
import { User } from '../../interface/auth';
import { useUserID } from '../pub/decodetoken';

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

      console.log('Uploading file:', file.name, 'User ID:', userId);

      const res = await UploadProfileService(userId, formData);
      console.log('Upload response:', res);

      if (res?.url) {
        setFileInfo(res);

        const latestUserRes = await GetUsersById(userId);
        if (latestUserRes?.data) {
          const fullUser = latestUserRes.data;

          const updatedUser = {
            ...fullUser,
            avatar_url: res.url,
          };

          console.log('Updating user with new avatar:', updatedUser);
          const updateRes = await UpdateUserSelf(userId, updatedUser);
          console.log('Update response:', updateRes);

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
            // console.log("url",userRes.data.avatar_url)
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    };
    fetchUserData();
  }, [userId]);

  // console.log("user.avatar_url",user.avatar_url)
  return (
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
  );
};

export default Uploadprofile;
