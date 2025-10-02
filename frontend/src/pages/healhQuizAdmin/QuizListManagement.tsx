// file: components/quizAdmin/QuizListManagement.tsx

import React, { useState, useMemo } from 'react';
import { QuizListItem, QuizQuestion, QuizChoice } from '../../interface/quiz';
import { Trash2, BookOpen, Edit, Eye, ChevronUp, CheckCircle, Users, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { QuizButton } from '../../components/quizUI/QuizButton';
import { QuizInput } from '../../components/quizUI/QuizInput'; // Import QuizInput
import { motion, AnimatePresence, Variants } from 'framer-motion';

// --- (ส่วนของ QuizListDetails ไม่มีการเปลี่ยนแปลง) ---
const QuizListDetails: React.FC<{ questions: QuizQuestion[] }> = ({ questions }) => {
  // ... โค้ดเดิม ...
  const safeQuestions = Array.isArray(questions) ? questions : [];
  return (
    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
      {safeQuestions.map((q, index) => {
        const safeChoices: QuizChoice[] = Array.isArray(q.choices) ? q.choices : [];
        return (
          <div key={q.id} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-md">
            <p className="font-semibold text-gray-800 dark:text-gray-100">{index + 1}. {q.question_text}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Category: {q.category} | Difficulty: {q.difficulty}</p>
            <div className="mt-2 space-y-1">
              {safeChoices.map(c => (
                <div key={c.ID} className={`flex items-center text-sm p-2 rounded ${
                  c.is_correct 
                    ? 'text-green-800 bg-green-100 dark:bg-emerald-900/50 dark:text-emerald-300' 
                    : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {c.is_correct && <CheckCircle className="w-4 h-4 mr-2 text-green-600 dark:text-emerald-400 flex-shrink-0" />}
                  <span>{c.choice_text}</span>
                </div>
              ))}
              {safeChoices.length === 0 && (
                <p className="text-xs text-red-500 dark:text-red-400 italic">No choices found for this question.</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};


// --- (Props ของ QuizListManagement ไม่มีการเปลี่ยนแปลง) ---
interface QuizListManagementProps {
  quizLists: QuizListItem[];
  onDelete: (id: number) => void;
  onEdit?: (id: number) => void;
  loading?: boolean;
  onViewAttempts: (quiz: QuizListItem) => void;
}

// --- คอมโพเนนต์หลักที่เพิ่ม Search & Pagination ---
export const QuizListManagement: React.FC<QuizListManagementProps> = ({ 
  quizLists, 
  onDelete, 
  onEdit, 
  loading,
  onViewAttempts
}) => {
  
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // กำหนดจำนวนรายการต่อหน้า

  const safeQuizLists = Array.isArray(quizLists) ? quizLists : [];

     // 2. สร้าง Variants สำหรับ Framer Motion (พร้อมแก้ไข Type)
  const listContainerVariants: Variants = { // <--- เพิ่ม Type โดยตรง
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const listItemVariants: Variants = { // <--- เพิ่ม Type โดยตรง
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      // **FIX:** ไม่ต้องใช้ as const แล้วถ้ากำหนด Type ที่ตัวแปรหลัก
      transition: { type: 'spring', stiffness: 100 },
    },
  };

  const detailsVariants: Variants = { // <--- เพิ่ม Type โดยตรง
    hidden: { opacity: 0, height: 0, y: -10 },
    visible: { opacity: 1, height: 'auto', y: 0, transition: { duration: 0.3, ease: 'easeInOut' } },
    exit: { opacity: 0, height: 0, y: -10, transition: { duration: 0.2, ease: 'easeInOut' } },
  };


  // 1. Logic การกรองข้อมูล (Search)
  const filteredLists = useMemo(() => {
    return safeQuizLists.filter(list => 
      list.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
      list.brief?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [safeQuizLists, searchTerm]);

  // 2. Logic การแบ่งหน้า (Pagination)
  const totalPages = Math.ceil(filteredLists.length / itemsPerPage);
  const paginatedLists = filteredLists.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleExpand = (id: number) => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset กลับไปหน้า 1 เมื่อมีการค้นหาใหม่
  };

  if (loading && safeQuizLists.length === 0) {
    return <div className="text-center p-8 dark:text-gray-300">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Manage Quiz Lists</h2>
        {/* 3. Search Input UI */}
        <div className="relative w-full sm:w-64">
          <QuizInput 
            type="text"
            placeholder="Search by topic..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="pl-10"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>
      </div>
      
      {paginatedLists.length === 0 ? (
        <div className="text-center bg-white dark:bg-gray-800 p-12 rounded-lg shadow-md">
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm ? 'No quiz lists match your search.' : 'No quiz lists found.'}
          </p>
        </div>
      ) : (
        <motion.div 
          className="space-y-4"
          variants={listContainerVariants}
          initial="hidden"
          animate="visible"
          key={currentPage + searchTerm} 
        >
          {paginatedLists.map((list) => {
            const questionCount = list.quizs?.length ?? 0;
            const isExpanded = expandedId === list.ID;

            return (
              <motion.div 
                key={list.ID} 
                variants={listItemVariants}
                layout 
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md border dark:border-gray-700"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100">{list.topic}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{list.brief}</p>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mt-2">
                      <BookOpen className="w-4 h-4 mr-2" />
                      <span>{questionCount} question{questionCount !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="flex space-x-2 self-end sm:self-center">
                    <QuizButton variant="primary" size="sm" onClick={() => toggleExpand(list.ID)} disabled={questionCount === 0}>
                      {isExpanded ? <ChevronUp className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
                      {isExpanded ? 'Hide' : 'Show Details'}
                    </QuizButton>
                    <QuizButton variant="ghost" size="sm" onClick={() => onViewAttempts(list)}>
                      <Users className="w-4 h-4" />
                    </QuizButton>
                    {onEdit && (
                      <QuizButton variant="ghost" size="sm" onClick={() => onEdit(list.ID)}>
                        <Edit className="w-4 h-4" />
                      </QuizButton>
                    )}
                    <QuizButton variant="ghost" size="sm" onClick={() => onDelete(list.ID)} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">
                      <Trash2 className="w-4 h-4" />
                    </QuizButton>
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.section
                      key="content"
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      variants={detailsVariants}
                      style={{ overflow: 'hidden' }}
                    >
                      <QuizListDetails questions={list.quizs || []} />
                    </motion.section>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* 4. Pagination Controls UI */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex items-center space-x-2">
            <QuizButton variant="secondary" size="sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline ml-1">Previous</span>
            </QuizButton>
            <QuizButton variant="secondary" size="sm" onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages}>
              <span className="hidden sm:inline mr-1">Next</span>
              <ChevronRight className="w-4 h-4" />
            </QuizButton>
          </div>
        </div>
      )}
    </div>
  );
};
