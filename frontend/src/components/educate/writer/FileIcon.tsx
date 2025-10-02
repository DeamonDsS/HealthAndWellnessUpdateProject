import React from 'react';

interface FileIconProps {
  fileName: string;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ fileName, className = "w-8 h-8" }) => {
  const extension = fileName.split('.').pop()?.toLowerCase();

  const getFileIcon = () => {
    switch (extension) {
      case 'pdf':
        return (
          <div className={`${className} bg-red-100 rounded flex items-center justify-center`}>
            <span className="text-red-600 text-xs font-semibold">PDF</span>
          </div>
        );
      case 'doc':
      case 'docx':
        return (
          <div className={`${className} bg-blue-100 rounded flex items-center justify-center`}>
            <span className="text-blue-600 text-xs font-semibold">DOC</span>
          </div>
        );
      case 'ppt':
      case 'pptx':
        return (
          <div className={`${className} bg-orange-100 rounded flex items-center justify-center`}>
            <span className="text-orange-600 text-xs font-semibold">PPT</span>
          </div>
        );
      case 'xls':
      case 'xlsx':
        return (
          <div className={`${className} bg-green-100 rounded flex items-center justify-center`}>
            <span className="text-green-600 text-xs font-semibold">XLS</span>
          </div>
        );
      default:
        return (
          <div className={`${className} bg-gray-100 rounded flex items-center justify-center`}>
            <span className="text-gray-600 text-xs font-semibold">FILE</span>
          </div>
        );
    }
  };

  return getFileIcon();
};

export const getFileTypeLabel = (fileName: string): string => {
  const extension = fileName.split('.').pop()?.toUpperCase();
  return extension ? `${extension} File` : 'Unknown File';
};