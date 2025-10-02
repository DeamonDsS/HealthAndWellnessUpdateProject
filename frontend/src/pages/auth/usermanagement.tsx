import { useState, useEffect } from 'react';
import { GetUsersById } from '../../services/auth';
import { User } from '../../interface/auth';
import Navbar from '../../components/pub/navbar';
import { AlertCircle, Check } from 'lucide-react';
import { FaUserEdit } from "react-icons/fa";
import PasswordForm from './passwordform';
import Uploadprofile from '../../components/auth/uploadprofile';
import { useUserID } from '../../components/pub/decodetoken';


const Profile = () => {
  const userId = useUserID();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [formData, setFormData] = useState<User>({
    ID: 0,
    user_name: '',
    email: '',
    role_id: 0,
    avatar_url: '',
  });

  useEffect(() => {
    const fetchUserData = async () => {
      setIsLoading(true);
    
      if (!userId) {
        // setError('No user ID found. Please login again');
        setIsLoading(false);
        return;
      }
  
      try {
        const response = await GetUsersById(userId);
        if (response && response.data) {
          const userData = response.data;
          setUser(userData);
          setFormData({
            ID: userData.id || userData.ID || 0,
            user_name: userData.user_name || '',
            email: userData.email || '',
            role_id: userData.role_id || 0,
            avatar_url: userData.avatar_url || '',
          });
        } else {
          setError('Invalid response format or no data received');
        }
      } catch {
        setError('An unexpected error occurred');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  if (isLoading) return (
    <>
      <Navbar />
      <div className="flex justify-center items-center p-10 h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    </>
  );

  if (error) return (
    <>
      <Navbar />
      <div className="flex items-center justify-center p-10">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    </>
  );

  if (!user) return (
    <>
      <Navbar />
      <div className="p-10 text-center text-gray-600">No user data found. Please try logging in again.</div>
    </>
  );

  return (
    <>
      <Navbar />
      <div className="max-w-2xl mx-auto p-2 md:p-6">
        <h1 className="text-2xl text-gray-900 font-bold mb-6">บัญชีของคุณ</h1>

        {notification && (
          <div className={`mb-4 p-3 rounded-md ${notification.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            <div className="flex items-center">
              {notification.type === 'success' ?
                <Check size={18} className="mr-2" /> :
                <AlertCircle size={18} className="mr-2" />
              }
              <span>{notification.message}</span>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-3 md:p-6">
          <div className="flex items-center mb-6">

        <Uploadprofile/>
        
            <div className="ml-4 flex-grow">
              <h2 className="text-xl "> {user.user_name || 'No Name'}</h2>
              <p className="text-gray-600"> {user.email || 'No email'}</p>
              {user.role_id && (
                <p className="text-sm text-gray-500">role: {user.Roles?.name || 'N/A'}</p>
              )}
            </div>

            <button
              onClick={() => setIsEditingProfile(true)}
              className="text-blue-500 hover:text-blue-700 p-1"
              aria-label="Edit profile"
              disabled={isEditingProfile || isChangingPassword}
            >
              <FaUserEdit size={18} />
            </button>
          </div>

          {isEditingProfile && (
            <form onSubmit={handleProfileSubmit} className="mt-4">
              <div className="mb-4">
                <label htmlFor="user_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  id="user_name"
                  name="user_name"
                  value={formData.user_name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="flex justify-between">
                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingProfile(false);
                    setFormData(user);
               
                 
                  }}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold px-4 py-2 rounded"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {!isEditingProfile && (
            <button
              onClick={() => setIsChangingPassword(true)}
              className="mt-6 text-sm text-blue-600 hover:underline"
            >
              Change Password
            </button>
          )}

          {isChangingPassword && (
            <PasswordForm
              onCancel={() => setIsChangingPassword(false)}
              userId={userId}
            />
          )}
        </div>
      </div>
    </>
  );
};

export default Profile;
