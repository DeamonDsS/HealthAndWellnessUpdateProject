import React from 'react';
import { Trophy, Target, Lightbulb } from 'lucide-react';

interface QuizProgressProps {
  currentQuestion: number;
  totalQuestions: number;
  score: number;
  hintsUsed: number;
  maxHints: number;
}

const QuizProgress: React.FC<QuizProgressProps> = ({
  currentQuestion,
  totalQuestions,
  score,
  hintsUsed,
  maxHints
}) => {
  const progressPercentage = (currentQuestion / totalQuestions) * 100;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">Health Quiz</h2>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <Trophy className="w-5 h-5 text-yellow-500 mr-1" />
            <span className="font-semibold text-gray-900">{score}</span>
            <span className="text-sm text-gray-500 ml-1">points</span>
          </div>
          <div className="flex items-center">
            <Lightbulb className="w-5 h-5 text-amber-500 mr-1" />
            <span className="font-semibold text-gray-900">{maxHints - hintsUsed}</span>
            <span className="text-sm text-gray-500 ml-1">hints left</span>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">
            Question {currentQuestion} of {totalQuestions}
          </span>
          <span className="text-sm text-gray-500">
            {Math.round(progressPercentage)}% complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default QuizProgress;