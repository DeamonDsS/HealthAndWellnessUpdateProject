// file: components/quizAdmin/QuizListForm.tsx

import React, { useState } from 'react';
import { QuizListPayload, QuizQuestionPayload } from '../../interface/quiz';
import { QuestionForm } from './QuestionFormNew';
import { QuizButton } from '../../components/quizUI/QuizButton';
import { QuizInput } from '../../components/quizUI/QuizInput';
import { QuizTextarea } from '../../components/quizUI/QuizTextarea';
import { Trash2 } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';

interface QuizListFormProps {
  onSubmit: (payload: QuizListPayload) => Promise<boolean>;
  onCancel: () => void;
  loading?: boolean;
}

export const QuizListForm: React.FC<QuizListFormProps> = ({ onSubmit, onCancel, loading }) => {
  const [topic, setTopic] = useState('');
  const [brief, setBrief] = useState('');
  const [questions, setQuestions] = useState<QuizQuestionPayload[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleAddQuestion = (question: QuizQuestionPayload) => {
    setQuestions(prev => [...prev, question]);
  };

  const handleRemoveQuestion = (indexToRemove: number) => {
    setQuestions(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const validateAndSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!topic.trim()) newErrors.topic = "Topic is required.";
    if (questions.length === 0) newErrors.questions = "At least one question must be added.";
    
    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      const success = await onSubmit({ topic, brief, quizs: questions });
      if (success) {
        setTopic('');
        setBrief('');
        setQuestions([]);
      }
    }
  };

  // 2. สร้าง Variants สำหรับอนิเมชั่น
  const formContainerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.1 },
    },
  };

  const formItemVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 },
    },
  };

  const questionItemVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
    exit: { opacity: 0, x: 20, transition: { duration: 0.2 } },
  };

  return (
    <motion.div 
      className="space-y-8"
      variants={formContainerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* 1. Form for QuizList Details */}
      <motion.div variants={formItemVariants}>
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg border dark:border-gray-700">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Create New Quiz List</h2>
        <div className="space-y-4">
          <div>
            <QuizInput label="Quiz Topic" value={topic} onChange={e => setTopic(e.target.value)} error={errors.topic} />
          </div>
          <div>
            <QuizTextarea label="Brief Description" value={brief} onChange={e => setBrief(e.target.value)} />
          </div>
        </div>
      </div>
      </motion.div>

      {/* 2. List of Added Questions */}
      <motion.div variants={formItemVariants} className="space-y-4">
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Questions in this Quiz ({questions.length})</h3>
        {errors.questions && <p className="text-red-500 dark:text-red-400 text-sm">{errors.questions}</p>}
        <AnimatePresence>
          {questions.length === 0 ? (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-gray-500 dark:text-gray-400"
            >
              No questions added yet. Use the form below to add one.
            </motion.p>
        ) : (
          <div className="space-y-3">
            {questions.map((q, index) => (
              <div key={index} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-md border dark:border-gray-600 flex justify-between items-center">
                <p className="flex-1 text-gray-800 dark:text-gray-200">
                  <strong className="text-gray-900 dark:text-gray-100">{index + 1}.</strong> {q.question_text}
                </p>
                <QuizButton variant="ghost" size="sm" onClick={() => handleRemoveQuestion(index)} className="text-red-500 hover:bg-red-500/10 dark:text-red-400 dark:hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </QuizButton>
              </div>
            ))}
          </div>
        )}
        </AnimatePresence>
      </motion.div>

      {/* 3. Re-usable QuestionForm to add new questions */}
      <motion.div variants={formItemVariants}>
      <QuestionForm 
        onSubmit={handleAddQuestion} 
        isSubComponent={true}
      />
      </motion.div>
      
      {/* 4. Submit/Cancel buttons for the entire QuizList */}
      <motion.div variants={formItemVariants} className="flex justify-end space-x-4 pt-4 border-t dark:border-t-gray-700">
        <QuizButton variant="secondary" onClick={onCancel} disabled={loading}>Cancel</QuizButton>
        <QuizButton onClick={validateAndSubmit} loading={loading}>Create Quiz List</QuizButton>
      </motion.div>
    </motion.div>
  );
};
