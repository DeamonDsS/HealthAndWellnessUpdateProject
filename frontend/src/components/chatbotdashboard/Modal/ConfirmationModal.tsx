// src/components/chatbotdashboard/Modal/ConfirmationModal.tsx

import React, { useState } from "react";

const LoadingSpinner = ({ className = "w-4 h-4" }: { className?: string }) => (
  <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-white ${className}`} />
);

// Text truncation utility
const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + "...";
};

// Enhanced text display component
const TruncatedText = ({ 
  text, 
  maxLength = 150, 
  className = "" 
}: { 
  text: string; 
  maxLength?: number; 
  className?: string; 
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const needsTruncation = text.length > maxLength;

  if (!needsTruncation) {
    return <span className={className}>{text}</span>;
  }

  return (
    <div className={className}>
      <span>
        {isExpanded ? text : truncateText(text, maxLength)}
      </span>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="ml-2 text-blue-600 dark:text-blue-400 hover:underline text-sm font-medium focus:outline-none"
      >
        {isExpanded ? "Show less" : "Show more"}
      </button>
    </div>
  );
};

export const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  children,
  confirmText = "Confirm",
  confirmButtonClass = "bg-blue-600 hover:bg-blue-700",
  isLoading = false,
  maxTitleLength = 60,
  maxContentLength = 200,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: React.ReactNode;
  confirmText?: string;
  confirmButtonClass?: string;
  isLoading?: boolean;
  maxTitleLength?: number;
  maxContentLength?: number;
}) => {
  if (!isOpen) return null;

  // Handle title truncation
  const truncatedTitle = title.length > maxTitleLength 
    ? truncateText(title, maxTitleLength)
    : title;

  // Handle content rendering with truncation
  const renderContent = () => {
    if (typeof children === 'string') {
      return (
        <TruncatedText 
          text={children} 
          maxLength={maxContentLength}
          className="text-sm text-gray-600 dark:text-gray-300"
        />
      );
    }

    // For React nodes, wrap in a container with max height and scroll
    return (
      <div className="text-sm text-gray-600 dark:text-gray-300 max-h-64 overflow-y-auto">
        {children}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md border border-gray-200 dark:border-gray-700 max-h-[90vh] flex flex-col">
        <div className="p-6 flex-shrink-0">
          <h3 
            className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-tight"
            title={title.length > maxTitleLength ? title : undefined}
          >
            {truncatedTitle}
          </h3>
          <div className="mt-3 flex-grow overflow-hidden">
            {renderContent()}
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-end gap-3 flex-shrink-0 rounded-xl">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-medium text-white rounded-md flex items-center gap-2 disabled:opacity-50 transition-colors min-w-[80px] justify-center ${confirmButtonClass}`}
          >
            {isLoading && <LoadingSpinner />}
            <span className={isLoading ? "opacity-0" : "opacity-100"}>
              {confirmText.length > 15 ? truncateText(confirmText, 15) : confirmText}
            </span>
          </button>
        </div>
      </div>

      <style>{`
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out;
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};