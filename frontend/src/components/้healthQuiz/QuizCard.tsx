import React from 'react';
import { Question } from '../../interface/quiz';
import { Brain, Lightbulb } from 'lucide-react';

interface QuizCardProps {
  question: Question;
  selectedAnswer: number | null;
  showFeedback: boolean;
  showHint: boolean;
  onAnswerSelect: (answerIndex: number) => void;
  onHintToggle: () => void;
  canUseHint: boolean;
}

const QuizCard: React.FC<QuizCardProps> = ({
  question,
  selectedAnswer,
  showFeedback,
  showHint,
  onAnswerSelect,
  onHintToggle,
  canUseHint
}) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy': return 'bg-green-100 text-green-800 border-green-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Hard': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getOptionStyles = (index: number) => {
    if (!showFeedback) {
      return selectedAnswer === index 
        ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-200' 
        : 'bg-white border-gray-200 hover:border-blue-300 hover:bg-blue-50';
    }
    
    if (index === question.correctAnswer) {
      return 'bg-green-50 border-green-300 text-green-800';
    }
    
    if (selectedAnswer === index && index !== question.correctAnswer) {
      return 'bg-red-50 border-red-300 text-red-800';
    }
    
    return 'bg-gray-50 border-gray-200 text-gray-600';
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
      {/* Question Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getDifficultyColor(question.difficulty)}`}>
            <Brain className="w-3 h-3 mr-1" />
            {question.difficulty}
          </span>
          <span className="text-sm font-medium text-blue-600">
            +{question.points} points
          </span>
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 leading-relaxed">
          {question.question}
        </h3>
        
        {/* Hint Section */}
        {canUseHint && (
          <div className="mt-4">
            <button
              onClick={onHintToggle}
              className="inline-flex items-center px-3 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
            >
              <Lightbulb className="w-4 h-4 mr-2" />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            
            {showHint && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800">
                  💡 {question.hint}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Answer Options */}
      <div className="p-6">
        <div className="space-y-3">
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => !showFeedback && onAnswerSelect(index)}
              disabled={showFeedback}
              className={`w-full p-4 text-left rounded-lg border-2 transition-all duration-200 ${getOptionStyles(index)} ${
                !showFeedback ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
              }`}
            >
              <div className="flex items-center">
                <span className="flex-shrink-0 w-6 h-6 rounded-full border-2 border-current flex items-center justify-center text-xs font-bold mr-3">
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="font-medium">{option}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Feedback Section */}
        {showFeedback && (
          <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <div className="flex items-start">
              <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3 ${
                selectedAnswer === question.correctAnswer ? 'bg-green-500' : 'bg-red-500'
              }`}>
                {selectedAnswer === question.correctAnswer ? '✓' : '✗'}
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">
                  {selectedAnswer === question.correctAnswer ? 'Correct!' : 'Incorrect'}
                </h4>
                <p className="text-sm text-gray-700">
                  {question.explanation}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizCard;