// src/components/auth/ChangePasswordModal.tsx

import React, { useState, useEffect } from 'react';
import { Lock, X } from 'lucide-react';
import { ChangePassword, processLogout } from '../../services/auth'; // ตรวจสอบ path ให้ถูกต้อง
import { useUserID } from '../pub/decodetoken'; // ตรวจสอบ path ให้ถูกต้อง
import { useNavigate } from 'react-router-dom';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const userId = useUserID() ?? "0";
  const navigate = useNavigate();

  const [passwordState, setPasswordState] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ล้าง state เมื่อ modal ถูกปิด
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setPasswordState({ oldPassword: '', newPassword: '', confirmPassword: '' });
        setMessage(null);
        setIsLoading(false);
      }, 300); // หน่วงเวลาให้ animation ของ modal จบก่อน
    }
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordState(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (passwordState.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    setIsLoading(true);

    try {
      const response = await ChangePassword(
        userId,
        passwordState.oldPassword,
        passwordState.newPassword
      );

      if (response && response.status === 200) {
        setMessage({ type: 'success', text: response.data.message || 'Password changed successfully!' });
        // หน่วงเวลาเล็กน้อยก่อนปิด modal เพื่อให้ผู้ใช้เห็นข้อความ
        
        setTimeout(() => {
          processLogout(userId, navigate); // <-- เรียกใช้ฟังก์ชันใหม่
        }, 2500);
      } else {
        const errorMessage = response?.data?.error || 'An unknown error occurred.';
        setMessage({ type: 'error', text: errorMessage });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to connect to the server.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 transition-opacity">
      <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md m-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={24} />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <Lock className="w-6 h-6 text-gray-700" />
          <h2 className="text-2xl font-bold text-gray-800">Change Password</h2>
        </div>

        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm font-medium border ${
            message.type === 'success'
              ? 'bg-green-100 text-green-800 border-green-200'
              : 'bg-red-100 text-red-800 border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input type="password" name="oldPassword" value={passwordState.oldPassword} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input type="password" name="newPassword" value={passwordState.newPassword} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input type="password" name="confirmPassword" value={passwordState.confirmPassword} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required />
          </div>
          <div className="pt-2">
            <button type="submit" disabled={isLoading} className={`w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-200 shadow-md ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
