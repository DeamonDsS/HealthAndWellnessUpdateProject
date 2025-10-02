import React, { useState } from 'react';
import { Plus, X, Check, AlertCircle } from 'lucide-react';
import { NewQuestion, NewChoice } from '../../interface/quiz';
import { QuizCard as Card, CardHeader, CardContent } from '../quizUI/QuizCard';
import { QuizInput as Input } from '../quizUI/QuizInput';
import { QuizSelect as Select } from '../quizUI/QuizSelect';
import { QuizTextarea as Textarea } from '../quizUI/QuizTextarea';
import { QuizButton as Button } from '../quizUI/QuizButton';


interface QuestionFormProps {
  onSubmit: (question: NewQuestion) => Promise<boolean>;
  onCancel: () => void;
  loading?: boolean;
}

export const QuestionForm: React.FC<QuestionFormProps> = ({
  onSubmit,
  onCancel,
  loading = false
}) => {
  const [formData, setFormData] = useState<NewQuestion>({
    question_text: '',
    category: 'general',
    difficulty: 'easy',
    explanation: '',
    choices: [
      { choice_text: '', is_correct: false },
      { choice_text: '', is_correct: false }
    ]
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const categories = [
    { value: 'general', label: 'General Health' },
    { value: 'nutrition', label: 'Nutrition' },
    { value: 'exercise', label: 'Exercise & Fitness' },
    { value: 'mental-health', label: 'Mental Health' },
    { value: 'water', label: 'Water & Hydration' },
    { value: 'vitamins', label: 'Vitamins & Supplements' }
  ];

  const difficulties = [
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' }
  ];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.question_text.trim()) {
      newErrors.question_text = 'Question text is required';
    }

    if (!formData.explanation.trim()) {
      newErrors.explanation = 'Explanation is required';
    }

    if (formData.choices.length < 2) {
      newErrors.choices = 'At least 2 choices are required';
    } else {
      const validChoices = formData.choices.filter(choice => choice.choice_text.trim());
      const correctChoices = formData.choices.filter(choice => choice.is_correct && choice.choice_text.trim());

      if (validChoices.length < 2) {
        newErrors.choices = 'At least 2 valid choices are required';
      } else if (correctChoices.length === 0) {
        newErrors.choices = 'At least one choice must be marked as correct';
      } else if (correctChoices.length > 1) {
        newErrors.choices = 'Only one choice can be marked as correct';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const validChoices = formData.choices.filter(choice => choice.choice_text.trim());
    const success = await onSubmit({
      ...formData,
      choices: validChoices
    });

    if (success) {
      setFormData({
        question_text: '',
        category: 'general',
        difficulty: 'easy',
        explanation: '',
        choices: [
          { choice_text: '', is_correct: false },
          { choice_text: '', is_correct: false }
        ]
      });
      setErrors({});
    }
  };

  const addChoice = () => {
    setFormData(prev => ({
      ...prev,
      choices: [...prev.choices, { choice_text: '', is_correct: false }]
    }));
  };

  const removeChoice = (index: number) => {
    setFormData(prev => ({
      ...prev,
      choices: prev.choices.filter((_, i) => i !== index)
    }));
  };

  const updateChoice = (index: number, updates: Partial<NewChoice>) => {
    setFormData(prev => ({
      ...prev,
      choices: prev.choices.map((choice, i) => 
        i === index ? { ...choice, ...updates } : choice
      )
    }));
  };

  const markAsCorrect = (index: number) => {
    setFormData(prev => ({
      ...prev,
      choices: prev.choices.map((choice, i) => ({
        ...choice,
        is_correct: i === index
      }))
    }));
  };

  return (
    <Card className="transform transition-all duration-300 hover:shadow-xl">
      <CardHeader>
        <h2 className="text-xl font-semibold text-gray-900">Create New Question</h2>
        <p className="text-sm text-gray-600">Add a new health quiz question with multiple choice answers</p>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
              options={categories}
            />
            
            <Select
              label="Difficulty"
              value={formData.difficulty}
              onChange={(e) => setFormData(prev => ({ ...prev, difficulty: e.target.value as 'easy' | 'medium' | 'hard' }))}
              options={difficulties}
            />
          </div>

          <Input
            label="Question Text"
            value={formData.question_text}
            onChange={(e) => setFormData(prev => ({ ...prev, question_text: e.target.value }))}
            placeholder="Enter your health question..."
            error={errors.question_text}
          />

          <Textarea
            label="Explanation"
            value={formData.explanation}
            onChange={(e) => setFormData(prev => ({ ...prev, explanation: e.target.value }))}
            placeholder="Provide a detailed explanation for the correct answer..."
            rows={3}
            error={errors.explanation}
          />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">
                Answer Choices
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={addChoice}
                className="text-emerald-600 hover:text-emerald-700"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Choice
              </Button>
            </div>

            {formData.choices.map((choice, index) => (
              <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200 transition-all duration-200 hover:border-emerald-300">
                <div className="flex items-start space-x-3">
                  <button
                    type="button"
                    onClick={() => markAsCorrect(index)}
                    className={`mt-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                      choice.is_correct 
                        ? 'bg-emerald-500 border-emerald-500 text-white shadow-md' 
                        : 'border-gray-300 hover:border-emerald-400'
                    }`}
                  >
                    {choice.is_correct && <Check className="w-3 h-3" />}
                  </button>
                  
                  <div className="flex-1">
                    <Input
                      value={choice.choice_text}
                      onChange={(e) => updateChoice(index, { choice_text: e.target.value })}
                      placeholder={`Choice ${index + 1}...`}
                      className="border-0 bg-white shadow-sm"
                    />
                  </div>

                  {formData.choices.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeChoice(index)}
                      className="mt-2 text-red-500 hover:text-red-700 transition-colors duration-200"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {errors.choices && (
              <div className="flex items-center space-x-2 text-red-600">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{errors.choices}</span>
              </div>
            )}
          </div>

          <div className="flex space-x-3 pt-4">
            <Button
              type="submit"
              loading={loading}
              className="flex-1"
            >
              Create Question
            </Button>
            
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};