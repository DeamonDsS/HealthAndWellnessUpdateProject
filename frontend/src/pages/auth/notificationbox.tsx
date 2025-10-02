import { AlertCircle, Check } from 'lucide-react';

const NotificationBox = ({ notification }: { notification: { message: string; type: 'success' | 'error' } }) => {
  return (
    <div className={`mb-4 p-3 rounded-md ${notification.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
      <div className="flex items-center">
        {notification.type === 'success' ? <Check size={18} className="mr-2" /> : <AlertCircle size={18} className="mr-2" />}
        <span>{notification.message}</span>
      </div>
    </div>
  );
};

export default NotificationBox;
