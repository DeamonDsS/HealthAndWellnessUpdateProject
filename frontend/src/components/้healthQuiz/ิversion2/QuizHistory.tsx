// file: components/้healthQuiz/ิversion2/QuizHistory.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Trophy, Target, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { QuizSession } from '../../../interface/quiz';

interface SessionHistoryProps {
  sessions: QuizSession[];
  onRefetch: () => void;
  onBack: () => void;
}

const QuizHistory: React.FC<SessionHistoryProps> = ({ sessions, onBack, onRefetch }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [sessionsPerPage] = useState(3);
  const completedSessions = useMemo(() => {
    return sessions
      .filter(session => session.ended_at)
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
  }, [sessions]);

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPerformanceColor = (percentage: number) => {
    // Add dark mode text colors
    if (percentage >= 80) return 'text-green-600 dark:text-green-400';
    if (percentage >= 60) return 'text-blue-600 dark:text-blue-400';
    if (percentage >= 40) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getPerformanceBg = (percentage: number) => {
    // Add dark mode background and border colors
    if (percentage >= 80) return 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800';
    if (percentage >= 60) return 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800';
    if (percentage >= 40) return 'bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800';
    return 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800';
  };

  const totalSessions = completedSessions.length;
  const totalScore = completedSessions.reduce((sum, session) => sum + session.score, 0);
  const averageScore = totalSessions > 0 ? Math.round(totalScore / totalSessions) : 0;
  const bestScore = totalSessions > 0 ? Math.max(...completedSessions.map(s => s.score)) : 0;

  const indexOfLastSession = currentPage * sessionsPerPage;
  const indexOfFirstSession = indexOfLastSession - sessionsPerPage;
  const currentSessions = completedSessions.slice(indexOfFirstSession, indexOfLastSession);
  const totalPages = Math.ceil(completedSessions.length / sessionsPerPage);

  const paginate = (pageNumber: number) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };
  
  useEffect(() => {
    console.log("QuizHistory is visible, refetching sessions...");
    onRefetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Array ว่าง หมายถึงให้ทำงานแค่ครั้งเดียวเมื่อ Component mount

  return (
    // Updated: main container with dark mode gradients
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-black">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Updated: header with dark mode background and text */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8">
            <div className="flex items-center justify-between mb-6">
              <button 
                onClick={onBack} 
                className="flex items-center text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-500 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Quiz
              </button>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">ประวัติการทำควิซ</h1>
            </div>
            {/* Updated: stats cards with dark mode colors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-blue-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                <Trophy className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-900 dark:text-blue-200">{totalSessions}</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">Total Quizzes</div>
              </div>
              <div className="bg-green-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                <Target className="w-8 h-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-900 dark:text-green-200">{bestScore}</div>
                <div className="text-sm text-green-700 dark:text-green-300">Best Score</div>
              </div>
              <div className="bg-purple-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-purple-900 dark:text-purple-200">{averageScore}</div>
                <div className="text-sm text-purple-700 dark:text-purple-300">Average Score</div>
              </div>
            </div>
          </div>

          {/* Sessions List */}
          <div className="space-y-4">
            {sessions.length === 0 ? (
              // Updated: empty state card with dark mode colors
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
                <Trophy className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-400 mb-2">No Completed Quizzes</h3>
                <p className="text-gray-500 dark:text-gray-500">Take your first quiz to see your results here!</p>
              </div>
            ) : (
              currentSessions.map((session, index) => {
                const percentage = session.total_questions > 0
                  ? Math.round((session.correct_count / session.total_questions) * 100)
                  : 0;
                
                const overallIndex = indexOfFirstSession + index;

                return (
                  // Updated: session card with dark mode background
                  <div
                    key={session.ID}
                    className={`bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-l-4 ${getPerformanceBg(percentage)}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <span className="text-lg font-semibold text-gray-900 dark:text-white mr-3">
                            Quiz #{totalSessions - overallIndex}
                          </span>
                          <span className={`text-sm font-medium ${getPerformanceColor(percentage)}`}>
                            {percentage}% Accuracy
                          </span>
                        </div>
                        <div className="flex items-center text-gray-600 dark:text-gray-400 text-sm mb-2">
                          <Calendar className="w-4 h-4 mr-2" />
                          {formatDate(session.started_at)}
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-gray-600 dark:text-gray-400">
                            Score: <span className="font-semibold text-blue-600 dark:text-blue-400">{session.score}</span>
                          </span>
                          <span className="text-gray-600 dark:text-gray-400">
                            Correct: <span className="font-semibold">{session.correct_count}/{session.total_questions}</span>
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 sm:mt-0 sm:ml-6">
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900 dark:text-white">{session.score}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-500">points</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center items-center space-x-2">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 1}
                // Updated: pagination buttons with dark mode
                className="p-2 rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 disabled:opacity-50 dark:disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
              <span className="text-gray-700 dark:text-gray-300 font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === totalPages}
                // Updated: pagination buttons with dark mode
                className="p-2 rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 disabled:opacity-50 dark:disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <ChevronRight className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizHistory;