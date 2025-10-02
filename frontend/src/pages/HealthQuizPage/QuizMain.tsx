import React from 'react';
import { Play, History } from 'lucide-react';
import { useQuizState } from '../../components/quizData/hook/useQuizState';
import QuizHeader from '../../components/้healthQuiz/ิversion2/QuizHeader';
import QuizProgressBar from '../../components/้healthQuiz/ิversion2/QuizProgressBar';
import QuestionCard from '../../components/้healthQuiz/ิversion2/QuestionCard';
import FeedbackModal from '../../components/้healthQuiz/ิversion2/FeedbackModal';
import QuizResults from '../../components/้healthQuiz/ิversion2/QuizResults';
import QuizHistory from '../../components/้healthQuiz/ิversion2/QuizHistory';

const HealthQuiz: React.FC = () => {
  const { quizState, startNewQuiz, selectChoice, submitAnswer, nextQuestion, getPointsForDifficulty, allSessions } = useQuizState();
  const [showHistory, setShowHistory] = React.useState(false);

  // Show session history
  if (showHistory) {
    return (
      <QuizHistory
        sessions={allSessions}
        onBack={() => setShowHistory(false)}
      />
    );
  }

  // Welcome screen
  if (!quizState.currentSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-lg mx-auto text-center">
            <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-12">
              <div className="bg-blue-600 rounded-full p-4 w-20 h-20 mx-auto mb-6">
                <Play className="w-12 h-12 text-white" />
              </div>
              
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                HealthQuiz
              </h1>
              
              <p className="text-gray-600 text-lg mb-8 leading-relaxed">
                Test your health knowledge with our interactive quiz. Answer 5 questions and earn points based on difficulty!
              </p>
              
              <div className="grid grid-cols-3 gap-4 mb-8 text-center">
                <div className="bg-green-600 rounded-lg p-3">
                  <div className="text-white font-bold">Easy</div>
                  <div className="text-yellow-100 text-sm font-bold">10 pts</div>
                </div>
                <div className="bg-yellow-600 rounded-lg p-3">
                  <div className="text-white font-bold">Medium</div>
                  <div className="text-yellow-100 font-bold text-sm">20 pts</div>
                </div>
                <div className="bg-red-600 rounded-lg p-3">
                  <div className="text-white font-bold">Hard</div>
                  <div className="text-red-100 text-sm font-bold">30 pts</div>
                </div>
              </div>
              
              <div className="space-y-4">
                <button
                  onClick={startNewQuiz}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg text-lg transition-colors duration-200 transform hover:scale-105"
                >
                  Start Quiz
                </button>
                
                <button
                  onClick={() => setShowHistory(true)}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
                >
                  <History className="w-5 h-5 mr-2" />
                  View Quiz History
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Quiz completed
  if (quizState.isQuizComplete && quizState.currentSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <QuizHeader 
          score={quizState.currentSession.score}
          questionsAnswered={quizState.attempts.length}
          totalQuestions={quizState.currentSession.total_questions}
        />
        <div className="container mx-auto px-4 py-8">
          <QuizResults
            score={quizState.currentSession.score}
            totalQuestions={quizState.currentSession.total_questions}
            correctCount={quizState.currentSession.correct_count}
            onRestart={startNewQuiz}
            onViewHistory={() => setShowHistory(true)}
          />
        </div>
      </div>
    );
  }

  // Active quiz
  const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
  const canSubmit = quizState.selectedChoiceId !== null && !quizState.showFeedback;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <QuizHeader 
        score={quizState.currentSession?.score || 0}
        questionsAnswered={quizState.attempts.length}
        totalQuestions={quizState.questions.length}
      />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <QuizProgressBar 
              current={quizState.currentQuestionIndex + 1}
              total={quizState.questions.length}
            />
          </div>

          <QuestionCard
            question={currentQuestion}
            selectedChoiceId={quizState.selectedChoiceId}
            onChoiceSelect={selectChoice}
            disabled={quizState.showFeedback}
          />

          <div className="mt-8 flex justify-center">
            <button
              onClick={submitAnswer}
              disabled={!canSubmit}
              className={`
                px-8 py-3 rounded-lg font-semibold text-lg transition-all duration-200
                ${canSubmit 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white transform hover:scale-105' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }
              `}
            >
              Submit Answer
            </button>
          </div>
        </div>
      </div>

      {quizState.showFeedback && quizState.selectedChoiceId && (
        <FeedbackModal
          isCorrect={currentQuestion.choices.find(c => c.ID === quizState.selectedChoiceId)?.is_correct || false}
          question={currentQuestion}
          selectedChoice={currentQuestion.choices.find(c => c.ID === quizState.selectedChoiceId)!}
          correctChoice={currentQuestion.choices.find(c => c.is_correct)!}
          onNext={nextQuestion}
          pointsEarned={
            currentQuestion.choices.find(c => c.ID === quizState.selectedChoiceId)?.is_correct
              ? getPointsForDifficulty(currentQuestion.difficulty)
              : 0
          }
        />
      )}
    </div>
  );
};

export default HealthQuiz;