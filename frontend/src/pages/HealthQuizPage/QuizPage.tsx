// file: pages/quiz/QuizPage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { History } from 'lucide-react';
import QuizList from '../../components/้healthQuiz/ิversion2/QuizList';
import HealthQuiz from './HealthQuiz';
import QuizHistory from '../../components/้healthQuiz/ิversion2/QuizHistory';
import { QuizListItem, QuizSession } from '../../interface/quiz';
import { GetSessionByUserId } from '../../services/quiz/quiz-session';
import { useUserID } from '../../components/pub/decodetoken';

const QuizPage: React.FC = () => {
  const [activeQuiz, setActiveQuiz] = useState<QuizListItem | null>(null);
  // 4. สร้าง State ใหม่สำหรับสลับไปหน้า History
  const [showHistory, setShowHistory] = useState(false);
  // 5. สร้าง State สำหรับเก็บข้อมูล sessions
  const [allSessions, setAllSessions] = useState<QuizSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const RawUserID = useUserID();
  const UserID = RawUserID ? parseInt(RawUserID) : undefined;

   const refetchSessions = useCallback(async () => {
    if (!UserID) {
      setLoadingSessions(false);
      return;
    }
    setLoadingSessions(true);
    try {
      const res = await GetSessionByUserId(UserID);
      setAllSessions(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to refetch sessions in QuizPage:", error);
      setAllSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, [UserID]);

  // 3. ใช้ refetchSessions ใน useEffect เริ่มต้น
  useEffect(() => {
    refetchSessions();
  }, [refetchSessions]);

  // 6. ดึงข้อมูล Session ใน Component แม่ (ส่วนนี้ซ้ำซ้อนกับ refetchSessions ใน useEffect ข้างบน, ควรเลือกใช้เพียงอันเดียวเพื่อประสิทธิภาพที่ดีกว่า แต่ยังคงไว้ตามโค้ดต้นฉบับ)
  useEffect(() => {
    if (!UserID) {
      setLoadingSessions(false);
      return;
    }
    const fetchSessions = async () => {
      setLoadingSessions(true);
      try {
        const res = await GetSessionByUserId(UserID);
        setAllSessions(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to fetch sessions in QuizPage:", error);
        setAllSessions([]);
      } finally {
        setLoadingSessions(false);
      }
    };
    fetchSessions();
  }, [UserID]);

  const handleStartQuiz = (quiz: QuizListItem) => {
    setActiveQuiz(quiz);
    setShowHistory(false);
  };

  const handleBackToList = () => {
    setActiveQuiz(null);
    setShowHistory(false);
    refetchSessions();
  };

  // --- 7. สร้างฟังก์ชันสำหรับสลับไปหน้า History ---
  const handleViewHistory = () => {
    setShowHistory(true);
    setActiveQuiz(null);
  };

  const handleBackFromHistory = () => {
    setShowHistory(false);
  };

  // --- 8. อัปเดต Logic การ Render ---

  // ถ้า showHistory เป็น true, ให้แสดงหน้าประวัติ
  if (showHistory) {
    return <QuizHistory sessions={allSessions} onBack={handleBackFromHistory} onRefetch={refetchSessions}  />;
  }

  // ถ้ามี activeQuiz, ให้แสดงหน้าเล่นควิซ
  if (activeQuiz) {
    return <HealthQuiz quizToPlay={activeQuiz} onBack={handleBackToList} />;
  }

  // ถ้าไม่มีทั้งสองอย่าง, ให้แสดงหน้าเลือกควิซ พร้อมปุ่ม View History
  return (
    <div>
      <QuizList onStartQuiz={handleStartQuiz} />
      
      {/* ปุ่ม View History ที่มุมขวาบน: เปลี่ยน 'bottom-6' เป็น 'top-6' */}
      <div className="fixed top-6 right-6 z-50"> 
        <button
          onClick={handleViewHistory}
          disabled={loadingSessions}
          className="bg-white dark:bg-gray-700 p-4 rounded-full shadow-2xl border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600 transition-all duration-200 flex items-center space-x-3 text-gray-800 dark:text-gray-200 font-semibold group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <History className="w-6 h-6 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:block">View History</span>
        </button>
      </div>
    </div>
  );
};

export default QuizPage;