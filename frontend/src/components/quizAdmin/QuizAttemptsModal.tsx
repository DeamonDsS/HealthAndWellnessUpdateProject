// file: components/quizAdmin/QuizAttemptsModal.tsx

import React from 'react';
import { X, User, Calendar, Trophy } from 'lucide-react';
import { QuizSession } from '../../interface/quiz'; // ตรวจสอบ Path ให้ถูกต้อง

interface QuizAttemptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: QuizSession[];
  quizTopic: string;
  loading: boolean;
}

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
};

export const QuizAttemptsModal: React.FC<QuizAttemptsModalProps> = ({
  isOpen,
  onClose,
  sessions,
  quizTopic,
  loading,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Participants for:</h2>
            <p className="text-blue-600 dark:text-blue-400">{quizTopic}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="text-center py-8">Loading participants...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No one has completed this quiz yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {sessions.map(session => (
                <li key={session.ID} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md border dark:border-gray-600">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-full mr-3">
                        <User className="w-5 h-5 text-blue-600 dark:text-blue-300" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 dark:text-gray-200">{session.User?.user_name || 'Unknown User'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{session.User?.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                       <div className="flex items-center text-yellow-600 dark:text-yellow-400">
                          <Trophy className="w-4 h-4 mr-1" />
                          <span className="font-bold">{session.score} pts</span>
                       </div>
                       <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          {formatDate(session.ended_at)}
                       </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
