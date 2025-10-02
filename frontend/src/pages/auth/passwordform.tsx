import { useState } from 'react';
import { ChangePassword } from '../../services/auth'; // Ensure you import your ChangePassword function correctly.

const PasswordForm = ({ onCancel }: { onCancel: () => void }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const userId = localStorage.getItem('user_id') || localStorage.getItem('id');
  // Function to handle password update
  const updatePassword = async (currentPassword: string, newPassword: string, confirmPassword: string) => {
    if (newPassword !== confirmPassword) {
      setNotification('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      // Assuming ChangePassword takes the current password, new password, and a user ID
      const id = userId; // Replace with actual user ID if needed
      const response = await ChangePassword(id, currentPassword, newPassword);

      if (response.success) {
        setNotification('Password updated successfully!');
      } else {
        setNotification('Failed to update password.');
      }
    } catch (error) {
      setNotification('An error occurred while updating password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-semibold text-center mb-6">Change Password</h2>

      {/* Displaying notification */}
      {notification && <div className="bg-yellow-500 text-white p-3 mb-4 rounded-md text-center">{notification}</div>}

      {/* Form to change password */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const currentPassword = (e.target as any).currentPassword.value;
          const newPassword = (e.target as any).newPassword.value;
          const confirmPassword = (e.target as any).confirmPassword.value;

          // Call the update password function with 3 arguments
          updatePassword(currentPassword, newPassword, confirmPassword);
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="currentPassword" className="block text-gray-700 font-medium">Current Password</label>
          <input
            type="password"
            name="currentPassword"
            id="currentPassword"
            required
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="newPassword" className="block text-gray-700 font-medium">New Password</label>
          <input
            type="password"
            name="newPassword"
            id="newPassword"
            required
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-gray-700 font-medium">Confirm New Password</label>
          <input
            type="password"
            name="confirmPassword"
            id="confirmPassword"
            required
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3 text-white font-semibold rounded-md focus:outline-none ${isLoading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {isLoading ? 'Changing...' : 'Change Password'}
          </button>
        </div>
      </form>

      {/* Loading indicator */}
      {isLoading && <p className="text-center text-blue-500 mt-4">Loading...</p>}

      {/* Cancel Button */}
      <button
        onClick={onCancel}
        className="w-full py-3 mt-4 text-white font-semibold bg-red-600 rounded-md hover:bg-red-700 focus:outline-none"
      >
        Cancel
      </button>
    </div>
  );
};

export default PasswordForm;
