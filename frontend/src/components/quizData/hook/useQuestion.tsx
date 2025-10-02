import { useState, useEffect } from 'react';
import { QuestionAdmin as Question, NewQuestion } from '../../../interface/quiz';
import { GetAllQuestions, DeleteQuestionById, CreateQuestionWithChoice } from '../../../services/quiz/quiz-question';
import { GetAllTrainingRequests } from '../../../services/trainingrequest';
import { TrainingRequest } from '../../../interface/trainingrequest';

export const useQuestions = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [requestData, setRequestData] = useState<TrainingRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // fetch all questions on mount
  useEffect(() => {
    const fetchQuestions = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await GetAllQuestions();
        setQuestions(res.data || []);
      } catch (err: any) {
        setError('Failed to load questions');
      } finally {
        setLoading(false);
      }
    };
    fetchQuestions();
  }, []);

  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await GetAllTrainingRequests();
        setRequestData(res.data || []);
        // console.log("Show RequestData:", res);
      } catch (err: any) {
        setError('Failed to load Request');
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  const createQuestion = async (newQuestion: NewQuestion): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      // directly call backend with question + choices in one payload
      const res = await CreateQuestionWithChoice(newQuestion);

      // backend returns the created question with choices
      const created = res.data?.data;
      if (created) {
        setQuestions(prev => [created, ...prev]);
      }

      return true;
    } catch (err) {
      setError('Failed to create question');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteQuestion = async (questionId: number): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      await DeleteQuestionById(questionId);
      setQuestions(prev => prev.filter(q => q.ID !== questionId));
      return true;
    } catch (err) {
      setError('Failed to delete question');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    questions,
    loading,
    error,
    createQuestion,
    deleteQuestion,
    requestData,
  };
};
