import React from 'react';
import { Trophy, RotateCcw, Target, Star } from 'lucide-react';

interface QuizCompleteProps {
  score: number;
  totalQuestions: number;
  hintsUsed: number;
  onRestart: () => void;
}

const QuizComplete: React.FC<QuizCompleteProps> = ({
  score,
  totalQuestions,
  hintsUsed,
  onRestart
}) => {
  const maxPossibleScore = totalQuestions * 20; // Assuming max points per question
  const percentage = Math.round((score / maxPossibleScore) * 100);
  
  const getPerformanceMessage = () => {
    if (percentage >= 90) return { message: "Outstanding!", color: "text-green-600", icon: "🏆" };
    if (percentage >= 80) return { message: "Excellent work!", color: "text-blue-600", icon: "🎉" };
    if (percentage >= 70) return { message: "Good job!", color: "text-yellow-600", icon: "👏" };
    if (percentage >= 60) return { message: "Not bad!", color: "text-orange-600", icon: "👍" };
    return { message: "Keep learning!", color: "text-red-600", icon: "💪" };
  };

  const performance = getPerformanceMessage();

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-8 text-center">
        <Trophy className="w-16 h-16 mx-auto mb-4 text-yellow-300" />
        <h2 className="text-3xl font-bold mb-2">Quiz Complete!</h2>
        <p className="text-blue-100">Great job on completing the health quiz</p>
      </div>

      <div className="p-8">
        <div className="text-center mb-8">
          <div className="text-6xl font-bold text-gray-800 mb-2">{score}</div>
          <div className="text-gray-500 text-lg">Total Points</div>
          
          <div className={`text-2xl font-bold mt-4 ${performance.color}`}>
            {performance.icon} {performance.message}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <Target className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-800">{totalQuestions}</div>
            <div className="text-sm text-gray-600">Questions Answered</div>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <Star className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-800">{percentage}%</div>
            <div className="text-sm text-gray-600">Score Percentage</div>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">💡</div>
            <div className="text-2xl font-bold text-gray-800">{hintsUsed}</div>
            <div className="text-sm text-gray-600">Hints Used</div>
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={onRestart}
            className="inline-flex items-center px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors shadow-lg hover:shadow-xl transform hover:scale-105 duration-200"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Take Another Quiz
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuizComplete;