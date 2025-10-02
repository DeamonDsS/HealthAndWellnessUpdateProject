// file: components/quizAdmin/QuestionForm.tsx

import React, { useState } from 'react';
import { QuizQuestionPayload } from '../../interface/quiz';
import { Plus, X, Check, AlertCircle } from 'lucide-react';
import { QuizButton } from '../../components/quizUI/QuizButton';
import { QuizInput } from '../../components/quizUI/QuizInput';
import { QuizSelect } from '../../components/quizUI/QuizSelect';
import { QuizTextarea } from '../../components/quizUI/QuizTextarea';

interface QuestionFormProps {
  onSubmit: (question: QuizQuestionPayload) => Promise<any> | void;
  onCancel?: () => void;
  loading?: boolean;
  isSubComponent?: boolean;
}

export const QuestionForm: React.FC<QuestionFormProps> = ({
  onSubmit,
  onCancel,
  loading = false,
  isSubComponent = false,
}) => {
  const initialFormState: QuizQuestionPayload = {
    question_text: '',
    category: 'General',
    difficulty: 'easy',
    explanation: '',
    choices: [
      { choice_text: '', is_correct: false },
      { choice_text: '', is_correct: false },
    ],
  };

  const [formData, setFormData] = useState<QuizQuestionPayload>(initialFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const categories = [
    { value: 'General', label: 'General Health' },
    { value: 'Nutrition', label: 'Nutrition' },
    { value: 'Exercise', label: 'Exercise & Fitness' },
    { value: 'Mental Health', label: 'Mental Health' },
    { value: 'Water', label: 'Water & Hydration' },
    { value: 'Vitamins', label: 'Vitamins & Supplements' }
  ];

  const difficulties = [
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' },
  ];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.question_text.trim()) newErrors.question_text = 'Question text is required';
    if (!formData.explanation.trim()) newErrors.explanation = 'Explanation is required';
    
    const validChoices = formData.choices.filter(c => c.choice_text.trim());
    if (validChoices.length < 2) {
      newErrors.choices = 'At least 2 choices are required.';
    } else if (validChoices.every(c => !c.is_correct)) {
      newErrors.choices = 'One choice must be marked as correct.';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const addChoice = () => {
    if (formData.choices.length < 5) {
      setFormData(prev => ({ ...prev, choices: [...prev.choices, { choice_text: '', is_correct: false }] }));
    }
  };

  const removeChoice = (index: number) => {
    if (formData.choices.length > 2) {
      setFormData(prev => ({ ...prev, choices: prev.choices.filter((_, i) => i !== index) }));
    }
  };

  const updateChoiceText = (index: number, text: string) => {
    setFormData(prev => ({
      ...prev,
      choices: prev.choices.map((choice, i) => i === index ? { ...choice, choice_text: text } : choice)
    }));
  };

  const markAsCorrect = (correctIndex: number) => {
    setFormData(prev => ({
      ...prev,
      choices: prev.choices.map((choice, i) => ({ ...choice, is_correct: i === correctIndex }))
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = { ...formData, choices: formData.choices.filter(c => c.choice_text.trim()) };
    await onSubmit(payload);

    if (isSubComponent) {
      setFormData(initialFormState);
      setErrors({});
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">
        {isSubComponent ? 'Add a New Question to the List' : 'Create New Question'}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <QuizSelect label="Category" value={formData.category} onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))} options={categories} />
          <QuizSelect label="Difficulty" value={formData.difficulty} onChange={(e) => setFormData(prev => ({ ...prev, difficulty: e.target.value as 'easy' | 'medium' | 'hard' }))} options={difficulties} />
        </div>
        <QuizInput label="Question Text" value={formData.question_text} onChange={(e) => setFormData(prev => ({ ...prev, question_text: e.target.value }))} error={errors.question_text} />
        <QuizTextarea label="Explanation" value={formData.explanation} onChange={(e) => setFormData(prev => ({ ...prev, explanation: e.target.value }))} error={errors.explanation} />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Answer Choices</label>
            <QuizButton type="button" variant="ghost" size="sm" onClick={addChoice} className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300">
              <Plus className="w-4 h-4 mr-1" /> Add Choice
            </QuizButton>
          </div>

          {formData.choices.map((choice, index) => (
            <div key={index} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
              <div className="flex items-start space-x-3">
                <button
                  type="button"
                  onClick={() => markAsCorrect(index)}
                  className={`mt-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 flex-shrink-0 ${
                    choice.is_correct 
                      ? 'bg-emerald-500 border-emerald-500 dark:bg-emerald-600 dark:border-emerald-600 text-white' 
                      : 'border-gray-300 dark:border-gray-500 hover:border-emerald-400 dark:hover:border-emerald-500'
                  }`}
                  aria-label="Mark as correct"
                >
                  {choice.is_correct && <Check className="w-4 h-4" />}
                </button>
                <div className="flex-1">
                  <QuizInput
                    value={choice.choice_text}
                    onChange={(e) => updateChoiceText(index, e.target.value)}
                    placeholder={`Choice ${index + 1}...`}
                  />
                </div>
                {formData.choices.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeChoice(index)}
                    className="mt-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                    aria-label="Remove choice"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {errors.choices && (
            <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.choices}</span>
            </div>
          )}
        </div>

        <div className="flex space-x-3 pt-4">
          <QuizButton type="submit" loading={loading} className="flex-1">
            {isSubComponent ? 'Add Question to List' : 'Create Question'}
          </QuizButton>
          {!isSubComponent && onCancel && (
            <QuizButton type="button" variant="secondary" onClick={onCancel} disabled={loading}>
              Cancel
            </QuizButton>
          )}
        </div>
      </form>
    </div>
  );
};
