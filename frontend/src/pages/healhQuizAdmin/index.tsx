import React, { useState } from 'react';
import { QuizHeader as Header } from '../../components/quizAdmin/QuizHeader';
import { QuizDashboard as Dashboard } from '../../components/quizAdmin/QuizDashboard';
import { QuestionForm } from '../../components/quizAdmin/QuestionForm';
import { QuestionList } from '../../components/quizAdmin/QuestionList';
import { QuizToast as Toast } from '../../components/quizAdmin/QuizToast';
import { useQuestions } from '../../components/quizData/hook/useQuestion';
import { NewQuestion } from '../../interface/quiz';

const HealthAdminQuiz: React.FC = () => {
  const [activeView, setActiveView] = useState('dashboard');
  const { questions, loading, createQuestion, deleteQuestion } = useQuestions();
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning';
    isVisible: boolean;
  }>({
    message: '',
    type: 'success',
    isVisible: false
  });

  const showToast = (message: string, type: 'success' | 'error' | 'warning') => {
    setToast({ message, type, isVisible: true });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  const handleCreateQuestion = async (questionData: NewQuestion): Promise<boolean> => {
    const success = await createQuestion(questionData);
    if (success) {
      showToast('Question created successfully!', 'success');
      setActiveView('manage');
      return true;
    } else {
      showToast('Failed to create question', 'error');
      return false;
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    const success = await deleteQuestion(questionId);
    if (success) {
      showToast('Question deleted successfully!', 'success');
    } else {
      showToast('Failed to delete question', 'error');
    }
  };

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard questions={questions} />;
      case 'create':
        return (
          <QuestionForm
            onSubmit={handleCreateQuestion}
            onCancel={() => setActiveView('dashboard')}
            loading={loading}
          />
        );
      case 'manage':
        return (
          <QuestionList
            questions={questions}
            onDelete={handleDeleteQuestion}
            loading={loading}
          />
        );
      default:
        return <Dashboard questions={questions} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50">
      <Header activeView={activeView} onViewChange={setActiveView} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="transition-all duration-300">
          {renderContent()}
        </div>
      </main>

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}

export default HealthAdminQuiz;