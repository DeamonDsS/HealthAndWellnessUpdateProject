import React, { useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'warning';
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
}

export const QuizToast: React.FC<ToastProps> = ({
  message,
  type,
  isVisible,
  onClose,
  duration = 4000
}) => {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  if (!isVisible) return null;

  const config = {
    success: {
      icon: CheckCircle,
      bgColor: 'bg-emerald-500',
      borderColor: 'border-emerald-400'
    },
    error: {
      icon: XCircle,
      bgColor: 'bg-red-500',
      borderColor: 'border-red-400'
    },
    warning: {
      icon: AlertCircle,
      bgColor: 'bg-amber-500',
      borderColor: 'border-amber-400'
    }
  };

  const { icon: Icon, bgColor, borderColor } = config[type];

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className={`${bgColor} ${borderColor} border rounded-lg shadow-lg p-4 min-w-80 transform transition-all duration-300 animate-in slide-in-from-right`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Icon className="w-5 h-5 text-white" />
            <span className="text-white font-medium">{message}</span>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};