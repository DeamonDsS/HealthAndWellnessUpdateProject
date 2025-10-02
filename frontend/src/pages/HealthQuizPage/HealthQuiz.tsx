import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useQuizState } from '../../components/quizData/hook/useQuizState';
import QuizHeader from '../../components/้healthQuiz/ิversion2/QuizHeader';
import QuizProgressBar from '../../components/้healthQuiz/ิversion2/QuizProgressBar';
import QuestionCard from '../../components/้healthQuiz/ิversion2/QuestionCard';
import FeedbackModal from '../../components/้healthQuiz/ิversion2/FeedbackModal';
import QuizResults from '../../components/้healthQuiz/ิversion2/QuizResults';
import QuizHistory from '../../components/้healthQuiz/ิversion2/QuizHistory';
import { QuizListItem } from '../../interface/quiz'; // 1. Import ที่จำเป็น

// 2. กำหนด Props Interface สำหรับ Component
interface HealthQuizProps {
  quizToPlay: QuizListItem;
  onBack: () => void;
}

const HealthQuiz: React.FC<HealthQuizProps> = ({ quizToPlay, onBack }) => {
  const {
    quizState,
    startNewQuiz,
    selectChoice,
    submitAnswer,
    nextQuestion,
    getPointsForDifficulty,
    allSessions,
    loading, 
    error,
    refetchSessions,
  } = useQuizState();

  const [showHistory, setShowHistory] = React.useState(false);

  useEffect(() => {
    
    if (quizToPlay) {
      startNewQuiz(quizToPlay);
    }
  }, [quizToPlay, startNewQuiz]); 

  
  if (loading) {
    return (
      // ปรับ UI Loading สำหรับ Dark mode
      <div className="flex items-center justify-center min-h-screen bg-blue-50 dark:bg-gray-900">
        <p className="text-lg text-blue-700 dark:text-blue-400">Loading Quiz...</p>
      </div>
    );
  }

  if (error && !quizState.currentSession) {
    return (
      // ปรับ UI Error สำหรับ Dark mode
      <div className="flex flex-col items-center justify-center min-h-screen text-center bg-red-50 dark:bg-red-950 p-4">
        <p className="text-xl font-semibold text-red-600 dark:text-red-400 mb-6">{error}</p>
        <button
          onClick={onBack}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg flex items-center dark:bg-blue-700 dark:hover:bg-blue-600"
        >
          <ArrowLeft className="mr-2 w-5 h-5" />
          Back to Quiz List
        </button>
      </div>
    );
  }

  // ถ้ายังไม่มี session (อาจจะกำลังโหลด) ให้แสดง loading
  if (!quizState.currentSession) {
    return (
      // ปรับ UI Preparing สำหรับ Dark mode
      <div className="flex items-center justify-center min-h-screen bg-blue-50 dark:bg-gray-900">
        <p className="text-lg text-blue-700 dark:text-blue-400">Preparing your quiz...</p>
      </div>
    );
  }

  // --- ส่วนแสดงผลหลักของ Component ---

  // แสดงประวัติ (QuizHistory จะต้องจัดการ Dark mode ภายในตัวเอง)
  if (showHistory) {
    return <QuizHistory sessions={allSessions} onRefetch={refetchSessions} onBack={() => setShowHistory(false)} />;
  }

  // แสดงผลลัพธ์เมื่อควิซจบ
  if (quizState.isQuizComplete) {
    return (
      // ปรับพื้นหลังสำหรับ Dark mode
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <QuizResults
            score={quizState.currentSession.score}
            totalQuestions={quizState.currentSession.total_questions}
            correctCount={quizState.currentSession.correct_count}
            // 5. แก้ไขการเรียก onRestart ให้ถูกต้อง
            onRestart={() => startNewQuiz(quizToPlay)} 
            onViewHistory={() => setShowHistory(true)}
            onBackToList={onBack}
          />
        </div>
      </div>
    );
  }

  // --- แสดงควิซที่กำลังเล่นอยู่ ---
  const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
  const canSubmit = quizState.selectedChoiceId !== null && !quizState.showFeedback;

  // ตรวจสอบเพื่อป้องกัน error หาก currentQuestion เป็น undefined
  if (!currentQuestion) {
    return (
      // ปรับ UI Error สำหรับ Dark mode
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900 text-red-600 dark:text-red-400">
        <p>Error: Question not found. Please restart.</p>
      </div>
    );
  }

  return (
    // ปรับพื้นหลังสำหรับ Dark mode
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <QuizHeader
        score={quizState.currentSession.score}
        questionsAnswered={quizState.attempts.length}
        totalQuestions={quizState.questions.length}
        onBack={onBack} // ส่ง onBack ไปยัง Header (Header ถูกปรับแล้ว)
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
            {/* ปรับปุ่ม Submit สำหรับ Dark mode */}
            <button
              onClick={submitAnswer}
              disabled={!canSubmit}
              className={`px-8 py-3 rounded-lg font-semibold text-lg transition-all duration-200 ${
                canSubmit
                  ? 'bg-blue-600 hover:bg-blue-700 text-white transform hover:scale-105 dark:bg-blue-700 dark:hover:bg-blue-600'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400'
              }`}
            >
              Submit Answer
            </button>
          </div>
        </div>
      </div>

      {quizState.showFeedback && quizState.selectedChoiceId && (
        <FeedbackModal // (FeedbackModal ถูกปรับแล้ว)
          isCorrect={currentQuestion.choices.find(c => c.ID === quizState.selectedChoiceId)?.is_correct || false}
          question={currentQuestion}
          selectedChoice={currentQuestion.choices.find(c => c.ID === quizState.selectedChoiceId)!}
          correctChoice={currentQuestion.choices.find(c => c.is_correct)}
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