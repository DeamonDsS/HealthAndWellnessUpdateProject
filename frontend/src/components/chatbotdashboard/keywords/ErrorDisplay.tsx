// components/ErrorDisplay.tsx

import React from 'react';
import { WifiOff, AlertTriangle, AlertCircle, RefreshCw } from 'lucide-react';
import { ErrorDisplayProps } from '../../../interface/chatbot/IKeyword';
import { useTranslation } from 'react-i18next';

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onRetry }) => {
  const { t } = useTranslation("keywordDashboard");

  const errorDetails = {
    network: {
      icon: WifiOff,
      title: t('error_title_network', 'Connection Problem'),
      color: 'text-red-500',
    },
    auth: {
      icon: AlertTriangle,
      title: t('error_title_auth', 'Authentication Error'),
      color: 'text-orange-500',
    },
    server: {
      icon: AlertCircle,
      title: t('error_title_server', 'Server Error'),
      color: 'text-red-500',
    },
    unknown: {
      icon: AlertCircle,
      title: t('error_title_unknown', 'Something went wrong'),
      color: 'text-red-500',
    },
  };

  const currentError = errorDetails[error.type] || errorDetails.unknown;
  const IconComponent = currentError.icon;

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-4 sm:p-8">
      <div className="text-center max-w-md">
        <div className="mb-4 sm:mb-6">
          <IconComponent className={`w-12 h-12 sm:w-16 sm:h-16 ${currentError.color} mx-auto`} />
        </div>
        
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
          {currentError.title}
        </h3>
        
        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-6">
          {error.message}
        </p>
        
        {error.retry && onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-md mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            {t('retry_button', 'Try Again')}
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorDisplay;
