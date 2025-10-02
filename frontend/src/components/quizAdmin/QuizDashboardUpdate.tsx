// file: components/quizAdmin/QuizDashboard.tsx

import React from 'react';
import { BarChart3, Trophy, BookOpen, Layers } from 'lucide-react';
import { QuizCard as Card, CardHeader, CardContent } from '../quizUI/QuizCard';
import { QuizSession } from '../../interface/quiz';
import { motion, Variants } from 'framer-motion'; // 1. Import motion และ Variants
import { AnimatedNumber } from './AnimatedNumber';

interface DashboardProps {
  listsCount: number;
  questionsCount: number;
  sessions: Pick<QuizSession, 'ID' | 'ended_at'>[];
}

export const QuizDashboardUpdate: React.FC<DashboardProps> = ({ listsCount, questionsCount, sessions }) => {
  
  const calculateCompletionRate = () => {
    const totalSessions = sessions.length;
    if (totalSessions === 0) {
      return 0;
    }
    const completedSessions = sessions.filter(s => s.ended_at).length;
    return Math.round((completedSessions / totalSessions) * 100);
  };

  const completionRate = calculateCompletionRate();

  const stats = {
    totalLists: listsCount,
    totalQuestions: questionsCount,
    avgQuestionsPerList: listsCount > 0 ? Math.round((questionsCount / listsCount) * 10) / 10 : 0,
    avgCompletion: `${completionRate}%`,
  };

  const statCards = [
    {
      title: 'Total Quiz Lists',
      value: stats.totalLists,
      icon: Layers,
      color: 'bg-indigo-500 dark:bg-indigo-600',
      bgGradient: 'from-indigo-50 to-indigo-100 dark:from-gray-800 dark:to-gray-900'
    },
    {
      title: 'Total Questions',
      value: stats.totalQuestions,
      icon: BookOpen,
      color: 'bg-blue-500 dark:bg-blue-600',
      bgGradient: 'from-blue-50 to-blue-100 dark:from-gray-800 dark:to-gray-900'
    },
    {
      title: 'Avg Qs / List',
      value: stats.avgQuestionsPerList,
      icon: BarChart3,
      color: 'bg-emerald-500 dark:bg-emerald-600',
      bgGradient: 'from-emerald-50 to-emerald-100 dark:from-gray-800 dark:to-gray-900'
    },
    {
      title: 'Avg Completion',
      value: stats.avgCompletion,
      icon: Trophy,
      color: 'bg-amber-500 dark:bg-amber-600',
      bgGradient: 'from-amber-50 to-amber-100 dark:from-gray-800 dark:to-gray-900'
    }
  ];

  // 3. สร้าง Variants สำหรับอนิเมชั่น
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.1 },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 },
    },
  };

  return (
    <motion.div 
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
        <motion.div key={index} variants={itemVariants}>
          <Card className={`bg-gradient-to-br ${stat.bgGradient} border-0 dark:border dark:border-gray-700 transform transition-all duration-300 hover:scale-105 hover:shadow-xl`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {stat.title}
                  </p>
                 {/* 6. ใช้ AnimatedNumber หรือแสดงผลปกติ */}
                    {typeof stat.value === 'number' ? (
                      <AnimatedNumber 
                        to={stat.value} 
                        className="text-2xl font-bold text-gray-900 dark:text-white" 
                      />
                    ) : (
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {stat.value}
                      </p>
                    )}
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg shadow-lg`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
            </CardContent>
            </Card>
        </motion.div>
        ))}
      </div>


      {/* Lower Cards Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Welcome to the Quiz Admin Panel</h3>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400">
              From here, you can manage all the quiz content for your users.
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 text-gray-700 dark:text-gray-300">
              <li>Use the <strong>Dashboard</strong> to get a quick overview.</li>
              <li>Navigate to <strong>Create New</strong> to build a new quiz list.</li>
              <li>Go to <strong>Manage Lists</strong> to view, edit, or delete existing quiz lists.</li>
            </ul>
          </CardContent>
        </Card>
        </motion.div> */}

        <motion.div variants={itemVariants}>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">ยินดีต้อนรับสู่หน้าจัดการแบบทดสอบ</h3>
            </CardHeader>
          <CardContent>
              <p className="text-gray-600 dark:text-gray-400">
                 จากหน้านี้ คุณสามารถจัดการเนื้อหาแบบทดสอบทั้งหมดสำหรับผู้ใช้ของคุณได้
              </p>
              <ul className="list-disc list-inside mt-4 space-y-2 text-gray-700 dark:text-gray-300">
                <li>ใช้ <strong>แดชบอร์ด</strong> เพื่อดูภาพรวมอย่างรวดเร็ว</li>
                <li>ไปที่ <strong>สร้างใหม่</strong> เพื่อสร้างรายการแบบทดสอบใหม่</li>
                <li>ไปที่ <strong>จัดการรายการ</strong> เพื่อดู แก้ไข หรือลบรายการแบบทดสอบที่มีอยู่</li>
              </ul>
          </CardContent>
          </Card>
        </motion.div>
        
        <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Quick Stats</h3>
          </CardHeader>
          <CardContent className="space-y-4">
             <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Quiz Lists</p>
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{stats.totalLists}</p>
             </div>
             <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Questions Across All Lists</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.totalQuestions}</p>
             </div>
          </CardContent>
        </Card>
        </motion.div>
      </div>
    </motion.div>
  );
};
