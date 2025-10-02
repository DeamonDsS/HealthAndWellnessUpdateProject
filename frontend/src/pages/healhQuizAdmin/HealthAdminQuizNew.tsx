// file: pages/admin/HealthAdminQuiz.tsx

import React, { useState } from 'react';
import { QuizHeader as Header } from '../../components/quizAdmin/QuizHeader';
import { QuizDashboardUpdate as Dashboard } from '../../components/quizAdmin/QuizDashboardUpdate';
import { QuizListForm } from './QuizListFormFull';
import { QuizListManagement } from './QuizListManagement';
import { QuizToast as Toast } from '../../components/quizAdmin/QuizToast';

import { useQuizLists } from '../../components/quizData/hook/useQuizList';
import { QuizListItem, QuizListPayload, QuizSession } from '../../interface/quiz';
import { getSessionsByQuizListId } from '../../services/quiz/quiz-session';
import { QuizAttemptsModal } from '../../components/quizAdmin/QuizAttemptsModal';

const HealthAdminQuizNew: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState<QuizListItem | null>(null);
  const [attemptSessions, setAttemptSessions] = useState<QuizSession[]>([]);
  const [activeView, setActiveView] = useState('dashboard'); 
  const { quizLists, loading, addQuizList, removeQuizList, allSessions } = useQuizLists();

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; isVisible: boolean; }>({ message: '', type: 'success', isVisible: false });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type, isVisible: true });
  };

  const hideToast = () => setToast(prev => ({ ...prev, isVisible: false }));

  // 3. สร้าง Handler สำหรับเปิด/ปิด Modal ที่นี่
  const handleViewAttempts = async (quiz: QuizListItem) => {
    setSelectedQuiz(quiz);
    setIsModalOpen(true);
    setModalLoading(true);
    try {
      const response = await getSessionsByQuizListId(quiz.ID);
      setAttemptSessions(response.data || []);
    } catch (error) {
      console.error("Failed to fetch attempts:", error);
      setAttemptSessions([]);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedQuiz(null);
    setAttemptSessions([]);
  };


  // 4. สร้างฟังก์ชัน Handler สำหรับ QuizList
  const handleCreateQuizList = async (payload: QuizListPayload): Promise<boolean> => {
    const success = await addQuizList(payload);
    if (success) {
      showToast('Quiz List created successfully!', 'success');
      setActiveView('manage'); // เมื่อสร้างเสร็จ ให้ไปที่หน้าจัดการ
      return true;
    }
    showToast('Failed to create Quiz List. Please check the form.', 'error');
    return false;
  };

  const handleDeleteQuizList = async (id: number) => {
    // เพิ่มการยืนยันก่อนลบ
    if (window.confirm('Are you sure you want to delete this entire quiz list?')) {
      const success = await removeQuizList(id);
      if (success) {
        showToast('Quiz List deleted successfully!', 'success');
      } else {
        showToast('Failed to delete Quiz List.', 'error');
      }
    }
  };

  // 5. อัปเดตฟังก์ชัน renderContent ให้แสดง Component ที่ถูกต้อง
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        // Dashboard ควรแสดงข้อมูลสรุปของ Quiz Lists
        const totalQuestions = quizLists.reduce((acc, list) => acc + (list.quizs?.length || 0), 0);
        return <Dashboard listsCount={quizLists.length} questionsCount={totalQuestions} sessions={allSessions} />;
      
      case 'create':
        // เมื่อ View คือ 'create', ให้แสดงฟอร์มสำหรับสร้าง QuizList
        return (
          <QuizListForm
            onSubmit={handleCreateQuizList}
            onCancel={() => setActiveView('dashboard')}
            loading={loading}
          />
        );
      
      case 'manage':
        // เมื่อ View คือ 'manage', ให้แสดงรายการของ QuizList ทั้งหมด
        return (
          <QuizListManagement
            quizLists={quizLists}
            onDelete={handleDeleteQuizList}
            onViewAttempts={handleViewAttempts}
            loading={loading}
          />
        );
        
      default:
        return <Dashboard listsCount={0} questionsCount={0} sessions={allSessions} />;
    }
  };

  return (
   <div className="flex flex-col h-full bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-black dark:to-gray-800">
      <Header activeView={activeView} onViewChange={setActiveView} />
    
      <main className="flex-grow w-full overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="transition-all duration-300">
            {renderContent()}
          </div>
        </div>
      </main>

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />

      <QuizAttemptsModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        sessions={attemptSessions}
        quizTopic={selectedQuiz?.topic || ''}
        loading={modalLoading}
      />

    </div>
  );
}

export default HealthAdminQuizNew;
