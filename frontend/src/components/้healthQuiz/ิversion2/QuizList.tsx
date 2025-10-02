// QuizList.tsx
import React, { useState, useEffect } from 'react';
import { 
  Play, BookOpen, Clock, ArrowRight, Trophy, Star, 
  Droplet, Pill, HeartPulse, Brain, Leaf, 
  CheckCircle
} from 'lucide-react';
import { QuizListItem, QuizQuestion } from '../../../interface/quiz'; 
import { getAllQuizLists } from '../../../services/quiz/quiz-list';
import { GetSessionByUserId } from '../../../services/quiz/quiz-session';
import { useUserID } from '../../pub/decodetoken';
import { motion, EasingDefinition } from 'framer-motion'; 

const difficultyColors = {
  easy: 'from-green-400 to-green-600',
  medium: 'from-yellow-400 to-orange-500',
  hard: 'from-red-400 to-red-600'
};

const categoryIcons = {
  'General': BookOpen,
  'Nutrition': Leaf,
  'Exercise': HeartPulse,
  'Mental Health': Brain,
  'Water': Droplet,
  'Vitamins': Pill,
  
  Programming: BookOpen,
  React: Star,
  CSS: Trophy,
  Backend: Clock,
  Database: ArrowRight,
};

interface QuizListProps {
  onStartQuiz?: (quiz: QuizListItem) => void;
}

const QuizList: React.FC<QuizListProps> = ({ onStartQuiz }) => {
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(true);
  const [loadingQuizzes, setLoadingQuizzes] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredQuiz, setHoveredQuiz] = useState<number | null>(null);
  const [completedQuizIds, setCompletedQuizIds] = useState<Set<number>>(new Set());
  const RawUserID = useUserID();
  const UserID = RawUserID ? parseInt(RawUserID) : undefined;

  // ✅ 2. สร้าง Animation Variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1, // การ์ดแต่ละใบจะปรากฏห่างกัน 0.1 วินาที
      },
    },
  };

  const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.4,
      // ✅ 2. เปลี่ยน "easeOut" ให้เป็นค่าที่ถูกต้อง
      // เราสามารถใช้ Array ที่ Framer Motion กำหนดไว้สำหรับ Easing แบบมาตรฐาน
      ease: [0.17, 0.67, 0.83, 0.67] as EasingDefinition, // หรือใช้ "circOut" ก็ได้
    },
  },
};

  useEffect(() => {
    const fetchQuizzes = async () => {
      setLoadingQuizzes(true);
      setError(null);
      try {
        const response = await getAllQuizLists();
        setQuizzes(response.data);
      } catch (err: any) {
        console.error("Error fetching quizzes in component:", err);
        const errorMessage = 
          err.response?.data?.details || 
          err.response?.data?.error || 
          err.response?.data?.message || 
          err.message; 
        setError(errorMessage);
      } finally {
        setLoadingQuizzes(false);
      }
    };
    fetchQuizzes();
  }, []); 

  useEffect(() => {
    if (!UserID) {
      setLoadingSessions(false);
      return;
    }
    const fetchCompleted = async () => {
      setLoadingSessions(true);
      try {
        const res = await GetSessionByUserId(UserID);
        const sessions = Array.isArray(res.data) ? res.data : [];
        const completedIds: number[] = [];
        for (const session of sessions) {
          if (typeof session.quiz_list_id === 'number' && session.quiz_list_id > 0 && session.ended_at) {
            completedIds.push(session.quiz_list_id);
          }
        }
        const ids = new Set(completedIds);
        setCompletedQuizIds(ids);
      } catch (error) {
        console.error("Failed to fetch completed sessions:", error);
      } finally {
        setLoadingSessions(false);
      }
    };
    fetchCompleted();
  }, [UserID]);

  const handleStartQuiz = (quiz: QuizListItem) => {
    if (onStartQuiz) {
      onStartQuiz(quiz);
    } else {
      alert(`Starting "${quiz.topic}" quiz with ${quiz.quizs.length} questions!`);
    }
  };

  const getDifficultyBadge = (difficulty: QuizQuestion['difficulty']) => {
    const colors = {
      // เพิ่ม dark mode colors
      easy: 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800',
      medium: 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
      hard: 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[difficulty]}`}>
        {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
      </span>
    );
  };

  if (loadingQuizzes || loadingSessions) {
    // เพิ่ม dark mode background
    return <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300">Loading...</div>;
  }
  if (error) {
    // เพิ่ม dark mode background
    return <div className="flex flex-col items-center justify-center min-h-screen text-center p-4 bg-gray-50 dark:bg-gray-900"><p className="text-red-500 dark:text-red-400 text-xl">Error: {error}</p></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
    {/* ========== HEADER ที่ปรับขนาดให้เล็กลง ========== */}
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative bg-gradient-to-br from-indigo-500 to-purple-600 dark:from-indigo-800 dark:to-purple-900 text-white pt-16 pb-12 px-4 sm:px-6 lg:px-8 text-center overflow-hidden"
    >
      {/* Pattern พื้นหลัง */}
      <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10 dark:opacity-5"></div>
      
      <div className="relative z-10 max-w-4xl mx-auto">
        {/* ไอคอน */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2, type: "spring", stiffness: 150 }}
          className="inline-block p-3 mb-4 bg-white/20 rounded-xl backdrop-blur-sm"
        >
          <Trophy className="w-8 h-8 text-yellow-300" />
        </motion.div>

        {/* ข้อความ */}
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3 text-shadow-lg">
          ท้าประลองความรู้
        </h1>
        <p className="text-md md:text-lg text-indigo-100 dark:text-purple-200 max-w-2xl mx-auto mb-6">
          ทดสอบความรู้ของคุณในหลากหลายหัวข้อ เลือกแบบทดสอบที่คุณสนใจแล้วเริ่มท้าทายตัวเองได้เลย!
        </p>

        {/* Badge */}
        <div className="inline-flex items-center px-5 py-2.5 bg-white/90 dark:bg-gray-800/80 rounded-full shadow-lg backdrop-blur-md border border-white/20 dark:border-gray-700/50">
          <BookOpen className="w-5 h-5 text-indigo-500 dark:text-indigo-400 mr-2.5" />
          <span className="text-gray-800 dark:text-white font-semibold text-sm">
            {quizzes.reduce((total, quiz) => total + (quiz.quizs?.length || 0), 0)} คำถามรอคุณอยู่
          </span>
        </div>
      </div>
    </motion.div>

    {/* ✅✅✅ จุดที่แก้ไข: ย้ายส่วนนี้เข้ามาใน div หลัก ✅✅✅ */}
    {/* และสร้าง div ใหม่เพื่อจัด layout ให้ถูกต้อง */}
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
      {quizzes.length === 0 ? (
        <div className="text-center py-16">
          <h3 className="text-2xl font-semibold text-gray-700 dark:text-gray-300">No Quizzes Available</h3>
          <p className="text-gray-500 dark:text-gray-500 mt-2">Please check back later for new challenges!</p>
        </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {quizzes.map((quiz) => {
              const isCompleted = completedQuizIds.has(quiz.ID);
              const firstQuestion = quiz.quizs?.[0];
              const category = firstQuestion?.category ?? 'General';
              const difficulty = firstQuestion?.difficulty ?? 'easy';
              const IconComponent = categoryIcons[category as keyof typeof categoryIcons] || BookOpen;
              const isHovered = hoveredQuiz === quiz.ID;
              
              return (
                <motion.div
                  key={quiz.ID}
                  variants={itemVariants}
                  className={`bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 overflow-hidden transition-all duration-300 flex flex-col 
                    ${isCompleted ? 'opacity-60' : 'hover:shadow-2xl hover:-translate-y-2 cursor-pointer'}`}
                  onMouseEnter={!isCompleted ? () => setHoveredQuiz(quiz.ID) : undefined}
                  onMouseLeave={!isCompleted ? () => setHoveredQuiz(null) : undefined}
                  onClick={!isCompleted ? () => handleStartQuiz(quiz) : undefined}
                >
                  <div className={`bg-gradient-to-r ${difficultyColors[difficulty]} p-6 text-white relative overflow-hidden`}>
                    <div className="relative">
                      <div className="flex items-center justify-between mb-3">
                        <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"><IconComponent className="w-6 h-6" /></div>
                        {getDifficultyBadge(difficulty)}
                      </div>
                      <h3 className="text-xl font-bold mb-2 leading-tight">{quiz.topic}</h3>
                      <div className="flex items-center gap-4 text-white/90 text-sm">
                        <div className="flex items-center gap-1">
                          <BookOpen className="w-4 h-4" />
                          <span className="font-medium">{quiz.quizs?.length || 0} Questions</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col flex-grow">
                    {/* เพิ่ม dark:text-gray-400 */}
                    <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed flex-grow">{quiz.brief}</p>
                    
                    {isCompleted ? (
                      <button
                        disabled
                        // เพิ่ม dark:bg-gray-700, dark:text-gray-400, dark:border-gray-600
                        className="w-full mt-auto bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 font-semibold py-3 px-6 rounded-xl flex items-center justify-center gap-2 border dark:border-gray-600"
                      >
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        Completed
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartQuiz(quiz);
                        }}
                        className={`w-full mt-auto bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 group ${isHovered ? 'shadow-lg scale-105' : 'shadow-md'}`}
                      >
                        <Play className={`w-5 h-5 transition-transform duration-200 ${isHovered ? 'scale-110' : ''}`} />
                        Start Quiz
                        <ArrowRight className={`w-5 h-5 transition-transform duration-200 ${isHovered ? 'translate-x-1' : ''}`} />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default QuizList;