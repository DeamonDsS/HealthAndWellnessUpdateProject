import React from 'react';
import { FileIcon, getFileTypeLabel } from './FileIcon';

interface ExistingFile {
  ID: number;
  file_name?: string;
  file_url: string;
}

interface ExistingFilesProps {
  files: ExistingFile[];
  onRemove: (fileId: number) => void;
}

interface NewFilesProps {
  files: File[];
  onRemove: (index: number) => void;
}

export const ExistingFilesList: React.FC<ExistingFilesProps> = ({ files, onRemove }) => {
  if (!files || files.length === 0) return null;

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">
        Existing Files
      </label>
      <div className="mt-2 space-y-2">
        {files.map((file) => {
          const fileName = file.file_name || file.file_url.split("/").pop() || "";
          
          return (
            <div
              key={file.ID}
              className="flex items-center justify-between p-3 border border-gray-200 rounded-md bg-gray-50"
            >
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <FileIcon fileName={fileName} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {fileName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {getFileTypeLabel(fileName)}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <a
                  href={file.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Preview
                </a>
                <button
                  type="button"
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                  onClick={() => onRemove(file.ID)}
                >
                  Mark for Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const NewFilesList: React.FC<NewFilesProps> = ({ files, onRemove }) => {
  if (!files || files.length === 0) return null;

  return (
    <div className="mt-3 space-y-2">
      {files.map((file, index) => (
        <div
          key={index}
          className="flex items-center justify-between p-3 border border-gray-200 rounded-md bg-blue-50"
        >
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <FileIcon fileName={file.name} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {file.name}
              </p>
              <p className="text-xs text-gray-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB • {getFileTypeLabel(file.name)}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-blue-600 font-medium">New File</span>
            <button
              type="button"
              className="text-red-600 hover:text-red-800 text-sm font-medium"
              onClick={() => onRemove(index)}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};