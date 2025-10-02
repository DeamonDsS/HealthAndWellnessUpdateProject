import React, { useState } from 'react';
import { Play, BookOpen, Clock, ArrowRight, Trophy, Star } from 'lucide-react';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
}

interface QuizListItem {
  id: number;
  topic: string;
  brief: string;
  quizs: QuizQuestion[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  estimatedTime: number;
  category: string;
}

const mockQuizData: QuizListItem[] = [
  {
    id: 1,
    topic: "JavaScript Fundamentals",
    brief: "Test your knowledge of JavaScript basics including variables, functions, and data types",
    quizs: [
      { id: 1, question: "What is JavaScript?", options: ["Language", "Framework", "Library", "Tool"], correctAnswer: 0 },
      { id: 2, question: "How to declare a variable?", options: ["var", "let", "const", "All"], correctAnswer: 3 },
      { id: 3, question: "What is a function?", options: ["Block", "Method", "Both", "None"], correctAnswer: 2 },
      { id: 4, question: "JavaScript is?", options: ["Compiled", "Interpreted", "Both", "Neither"], correctAnswer: 1 },
      { id: 5, question: "What is an array?", options: ["Object", "Collection", "Data Structure", "All"], correctAnswer: 3 }
    ],
    difficulty: 'Easy',
    estimatedTime: 5,
    category: 'Programming'
  },
  {
    id: 2,
    topic: "React Hooks Deep Dive",
    brief: "Advanced concepts of React Hooks including useState, useEffect, and custom hooks",
    quizs: [
      { id: 1, question: "What is useState?", options: ["Hook", "Function", "Method", "Component"], correctAnswer: 0 },
      { id: 2, question: "useEffect dependency array?", options: ["Optional", "Required", "Conditional", "Deprecated"], correctAnswer: 0 },
      { id: 3, question: "Custom hooks must?", options: ["Start with use", "Be functions", "Return values", "All"], correctAnswer: 3 },
      { id: 4, question: "useCallback is for?", options: ["Memoization", "State", "Effects", "Context"], correctAnswer: 0 },
      { id: 5, question: "useRef creates?", options: ["State", "Reference", "Effect", "Context"], correctAnswer: 1 },
      { id: 6, question: "useMemo optimizes?", options: ["Renders", "Calculations", "Both", "Neither"], correctAnswer: 2 },
      { id: 7, question: "useContext provides?", options: ["State", "Props", "Context", "Effects"], correctAnswer: 2 },
      { id: 8, question: "useReducer is alternative to?", options: ["useState", "useEffect", "useMemo", "useCallback"], correctAnswer: 0 }
    ],
    difficulty: 'Hard',
    estimatedTime: 12,
    category: 'React'
  },
  {
    id: 3,
    topic: "CSS Grid & Flexbox",
    brief: "Master modern CSS layout techniques with Grid and Flexbox properties",
    quizs: [
      { id: 1, question: "Grid vs Flexbox?", options: ["2D vs 1D", "Same thing", "Grid only", "Flex only"], correctAnswer: 0 },
      { id: 2, question: "justify-content aligns?", options: ["Main axis", "Cross axis", "Both", "Neither"], correctAnswer: 0 },
      { id: 3, question: "Grid template areas?", options: ["Define layout", "Set sizes", "Both", "Neither"], correctAnswer: 0 },
      { id: 4, question: "flex-grow default?", options: ["0", "1", "auto", "inherit"], correctAnswer: 0 },
      { id: 5, question: "Grid gap affects?", options: ["Rows", "Columns", "Both", "Neither"], correctAnswer: 2 },
      { id: 6, question: "align-items works on?", options: ["Main axis", "Cross axis", "Both", "Z-axis"], correctAnswer: 1 }
    ],
    difficulty: 'Medium',
    estimatedTime: 8,
    category: 'CSS'
  },
  {
    id: 4,
    topic: "Node.js Backend Basics",
    brief: "Understanding Node.js runtime, Express framework, and server-side development",
    quizs: [
      { id: 1, question: "Node.js is?", options: ["Framework", "Runtime", "Library", "Language"], correctAnswer: 1 },
      { id: 2, question: "Express is a?", options: ["Runtime", "Framework", "Database", "Tool"], correctAnswer: 1 },
      { id: 3, question: "npm stands for?", options: ["Node Package Manager", "New Project Manager", "Network Protocol Manager", "None"], correctAnswer: 0 },
      { id: 4, question: "Middleware executes?", options: ["Before routes", "After routes", "Between request-response", "At startup"], correctAnswer: 2 }
    ],
    difficulty: 'Easy',
    estimatedTime: 6,
    category: 'Backend'
  },
  {
    id: 5,
    topic: "Database Design Principles",
    brief: "Learn about relational databases, normalization, and SQL query optimization",
    quizs: [
      { id: 1, question: "Primary key is?", options: ["Unique identifier", "Foreign reference", "Index", "Constraint"], correctAnswer: 0 },
      { id: 2, question: "Normalization reduces?", options: ["Redundancy", "Performance", "Storage", "Queries"], correctAnswer: 0 },
      { id: 3, question: "JOIN combines?", options: ["Tables", "Columns", "Rows", "Databases"], correctAnswer: 0 },
      { id: 4, question: "Index improves?", options: ["Insert speed", "Query speed", "Storage", "Security"], correctAnswer: 1 },
      { id: 5, question: "ACID stands for?", options: ["Database properties", "Query type", "Index method", "Storage format"], correctAnswer: 0 },
      { id: 6, question: "Foreign key ensures?", options: ["Uniqueness", "Referential integrity", "Performance", "Security"], correctAnswer: 1 },
      { id: 7, question: "Third normal form?", options: ["Eliminates transitive dependency", "Primary key only", "No duplicates", "Atomic values"], correctAnswer: 0 }
    ],
    difficulty: 'Hard',
    estimatedTime: 10,
    category: 'Database'
  }
];

const difficultyColors = {
  Easy: 'from-green-400 to-green-600',
  Medium: 'from-yellow-400 to-orange-500',
  Hard: 'from-red-400 to-red-600'
};

const categoryIcons = {
  Programming: BookOpen,
  React: Star,
  CSS: Trophy,
  Backend: Clock,
  Database: ArrowRight
};

interface QuizListProps {
  onStartQuiz?: (quiz: QuizListItem) => void;
}

const QuizList: React.FC<QuizListProps> = ({ onStartQuiz }) => {
  const [hoveredQuiz, setHoveredQuiz] = useState<number | null>(null);

  const handleStartQuiz = (quiz: QuizListItem) => {
    if (onStartQuiz) {
      onStartQuiz(quiz);
    } else {
      alert(`Starting "${quiz.topic}" quiz with ${quiz.quizs.length} questions!`);
    }
  };

  const getDifficultyBadge = (difficulty: QuizListItem['difficulty']) => {
    const colors = {
      Easy: 'bg-green-100 text-green-800 border-green-200',
      Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Hard: 'bg-red-100 text-red-800 border-red-200'
    };
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[difficulty]}`}>
        {difficulty}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Quiz Challenge
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Test your knowledge across different topics. Choose a quiz and challenge yourself!
          </p>
          <div className="mt-6 inline-flex items-center px-4 py-2 bg-white rounded-full shadow-sm border">
            <Trophy className="w-5 h-5 text-yellow-500 mr-2" />
            <span className="text-gray-700 font-medium">
              {mockQuizData.reduce((total, quiz) => total + quiz.quizs.length, 0)} Total Questions Available
            </span>
          </div>
        </div>

        {/* Quiz Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockQuizData.map((quiz) => {
            const IconComponent = categoryIcons[quiz.category as keyof typeof categoryIcons] || BookOpen;
            const isHovered = hoveredQuiz === quiz.id;
            
            return (
              <div
                key={quiz.id}
                className={`bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer ${
                  isHovered ? 'ring-4 ring-indigo-100' : ''
                }`}
                onMouseEnter={() => setHoveredQuiz(quiz.id)}
                onMouseLeave={() => setHoveredQuiz(null)}
                onClick={() => handleStartQuiz(quiz)}
              >
                {/* Card Header with Gradient */}
                <div className={`bg-gradient-to-r ${difficultyColors[quiz.difficulty]} p-6 text-white relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-10 translate-x-10"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/10 rounded-full translate-y-8 -translate-x-8"></div>
                  
                  <div className="relative">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      {getDifficultyBadge(quiz.difficulty)}
                    </div>
                    
                    <h3 className="text-xl font-bold mb-2 leading-tight">
                      {quiz.topic}
                    </h3>
                    
                    <div className="flex items-center gap-4 text-white/90 text-sm">
                      <div className="flex items-center gap-1">
                        <BookOpen className="w-4 h-4" />
                        <span className="font-medium">{quiz.quizs.length} Questions</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span className="font-medium">{quiz.estimatedTime} mins</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6">
                  <p className="text-gray-600 mb-6 leading-relaxed">
                    {quiz.brief}
                  </p>
                  
                  {/* Statistics */}
                  <div className="flex items-center justify-between mb-6 p-4 bg-gray-50 rounded-xl">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {quiz.quizs.length}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide">Questions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {quiz.estimatedTime}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide">Minutes</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {quiz.category}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide">Category</div>
                    </div>
                  </div>

                  {/* Start Quiz Button */}
                  <button
                    className={`w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 group ${
                      isHovered ? 'shadow-lg scale-105' : 'shadow-md'
                    }`}
                  >
                    <Play className={`w-5 h-5 transition-transform duration-200 ${isHovered ? 'scale-110' : ''}`} />
                    Start Quiz
                    <ArrowRight className={`w-5 h-5 transition-transform duration-200 ${isHovered ? 'translate-x-1' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Stats */}
        <div className="mt-16 text-center">
          <div className="inline-grid grid-cols-1 md:grid-cols-4 gap-8 p-8 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div>
              <div className="text-3xl font-bold text-indigo-600 mb-2">
                {mockQuizData.length}
              </div>
              <div className="text-gray-600">Total Quizzes</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600 mb-2">
                {mockQuizData.reduce((total, quiz) => total + quiz.quizs.length, 0)}
              </div>
              <div className="text-gray-600">Total Questions</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-yellow-600 mb-2">
                {mockQuizData.filter(q => q.difficulty === 'Easy').length}
              </div>
              <div className="text-gray-600">Easy Quizzes</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-red-600 mb-2">
                {mockQuizData.filter(q => q.difficulty === 'Hard').length}
              </div>
              <div className="text-gray-600">Hard Quizzes</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizList;