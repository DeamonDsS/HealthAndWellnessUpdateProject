import React from 'react';
import { BarChart3, Users, Trophy, BookOpen } from 'lucide-react';
import { QuestionAdmin as Question } from '../../interface/quiz';
import { QuizCard as Card, CardHeader, CardContent } from '../quizUI/QuizCard';

interface DashboardProps {
  questions: Question[];
}

export const QuizDashboard: React.FC<DashboardProps> = ({ questions }) => {
  // Safely handle questions array - ensure it's always an array
  const safeQuestions = Array.isArray(questions) ? questions : [];
  
  const stats = {
    totalQuestions: safeQuestions.length,
    easyQuestions: safeQuestions.filter(q => q.difficulty === 'easy').length,
    mediumQuestions: safeQuestions.filter(q => q.difficulty === 'medium').length,
    hardQuestions: safeQuestions.filter(q => q.difficulty === 'hard').length,
    categories: Array.from(new Set(safeQuestions.map(q => q.category))).length,
    avgChoicesPerQuestion: safeQuestions.length > 0 
      ? Math.round(safeQuestions.reduce((acc, q) => acc + q.choices.length, 0) / safeQuestions.length * 10) / 10
      : 0
  };

  const statCards = [
    {
      title: 'Total Questions',
      value: stats.totalQuestions,
      icon: BookOpen,
      color: 'bg-blue-500',
      bgGradient: 'from-blue-50 to-blue-100'
    },
    {
      title: 'Categories',
      value: stats.categories,
      icon: BarChart3,
      color: 'bg-purple-500',
      bgGradient: 'from-purple-50 to-purple-100'
    },
    {
      title: 'Avg Choices',
      value: stats.avgChoicesPerQuestion,
      icon: Users,
      color: 'bg-emerald-500',
      bgGradient: 'from-emerald-50 to-emerald-100'
    },
    {
      title: 'Completion Rate',
      value: '94%',
      icon: Trophy,
      color: 'bg-amber-500',
      bgGradient: 'from-amber-50 to-amber-100'
    }
  ];

  const difficultyData = [
    { label: 'Easy', count: stats.easyQuestions, color: 'bg-green-400' },
    { label: 'Medium', count: stats.mediumQuestions, color: 'bg-yellow-400' },
    { label: 'Hard', count: stats.hardQuestions, color: 'bg-red-400' }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className={`bg-gradient-to-br ${stat.bgGradient} border-0 transform transition-all duration-300 hover:scale-105 hover:shadow-xl`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    {stat.title}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg shadow-lg`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Difficulty Distribution */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Question Difficulty</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {difficultyData.map((item) => (
                <div key={item.label} className="flex items-center space-x-3">
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        {item.label}
                      </span>
                      <span className="text-sm text-gray-500">
                        {item.count} questions
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${item.color} transition-all duration-500`}
                        style={{
                          width: `${stats.totalQuestions > 0 ? (item.count / stats.totalQuestions) * 100 : 0}%`
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Recent Questions</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {safeQuestions.slice(0, 5).map((question) => (
                <div key={question.ID} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 line-clamp-2">
                      {question.question_text}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${getDifficultyColor(question.difficulty)}`}>
                        {question.difficulty.charAt(0).toUpperCase() + question.difficulty.slice(1)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {question.choices ? question.choices.length : 0} choices
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {safeQuestions.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">
                  No questions created yet
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const getDifficultyColor = (difficulty: string) => {
  switch (difficulty.toLowerCase()) {
    case 'easy': return 'bg-green-100 text-green-800';
    case 'medium': return 'bg-yellow-100 text-yellow-800';
    case 'hard': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};