import { useState, useCallback, useEffect } from "react";
import {
  QuizState,
  QuizQuestion,
  QuizSession,
  QuizAttempt,
} from "../../../interface/quiz";
import { GetAllQuestions } from "../../../services/quiz/quiz-question";
import {
  CreateSession,
  GetAllSessions,
  UpdateSessionById,
  hasPlayedTodayBackend as playedToday,
  GetSessionByUserId,
} from "../../../services/quiz/quiz-session";
import { CreateAttempt } from "../../../services/quiz/quiz-attempt";
import { UpdateLeaderboardByUserId } from "../../../services/leaderboard";
import { useUserID } from "../../pub/decodetoken";

const QUESTIONS_PER_QUIZ = 5;

export const useQuizState = () => {
  const RawUserID = useUserID();
  const UserID = RawUserID ? parseInt(RawUserID) : undefined;

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allSessions, setAllSessions] = useState<QuizSession[]>([]);

  // โหลดคำถามทั้งหมด
  useEffect(() => {
    const fetchQuestions = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await GetAllQuestions();
        const rawQuestions = res.data || [];

        const normalized: QuizQuestion[] = rawQuestions.map((q: any) => ({
          id: q.ID,
          question_text: q.question_text,
          category: q.category,
          difficulty: q.difficulty,
          explanation: q.explanation,
          choices: q.choices.map((c: any) => ({
            id: c.ID,
            question_id: c.question_id,
            choice_text: c.choice_text,
            is_correct: c.is_correct,
          })),
        }));

        setQuestions(normalized);
      } catch (err) {
        console.error("Failed to load API questions", err);
        setError("Failed to load questions");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  useEffect(() => {
  if (!UserID) return; // don't fetch if undefined
  const fetchUserSessions = async () => {
    try {
      const res = await GetSessionByUserId(UserID);
      // Ensure always an array
      const userSessions: QuizSession[] = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];

      setAllSessions(userSessions);
    } catch (err) {
      console.error("Failed to load user sessions", err);
      setError("Failed to load sessions");
      setAllSessions([]); // fallback to empty array
    }
  };

  if (UserID) {
    fetchUserSessions();
  }
}, [UserID]);


  const [quizState, setQuizState] = useState<QuizState>({
    currentSession: null,
    currentQuestionIndex: 0,
    questions: [],
    attempts: [],
    showFeedback: false,
    selectedChoiceId: null,
    isQuizComplete: false,
  });

  // 🎯 ฟังก์ชันให้คะแนน
  const getPointsForDifficulty = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return 10;
      case "medium":
        return 20;
      case "hard":
        return 30;
      default:
        return 10;
    }
  };

  // 🎲 ฟังก์ชันสุ่มคำถาม
  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // 🚀 เริ่ม quiz ใหม่
  const startNewQuiz = useCallback(async () => {
     if (!UserID) return; // don't fetch if undefined
    if (questions.length === 0) return;

    const alreadyPlayed = await playedToday(UserID);
    if (alreadyPlayed) {
      alert("You can only play once per day.")
      setError("You can only play once per day.");
    return;
    }

    const questionCount = Math.min(5, questions.length);

    const shuffledQuestions = shuffleArray(questions).slice(0, questionCount);

    const newSessionData: Omit<QuizSession, "id"> = {
      user_id: UserID,
      score: 0,
      total_questions: questionCount,
      correct_count: 0,
      started_at: new Date().toISOString(),
    };

    try {
      const res = await CreateSession(newSessionData);
      console.log("create session here", res)
      const savedSession: QuizSession = res.data.data;
      console.log("Session ID:", savedSession.ID)

      setQuizState({
        currentSession: savedSession,
        currentQuestionIndex: 0,
        questions: shuffledQuestions,
        attempts: [],
        showFeedback: false,
        selectedChoiceId: null,
        isQuizComplete: false,
      });
    } catch (err) {
      console.error("Failed to create session", err);
      setError("Failed to start quiz");
    }
  }, [questions, UserID]);

  // ✅ เลือกคำตอบ
  const selectChoice = useCallback((choiceId: number) => {
    setQuizState((prev) => ({
      ...prev,
      selectedChoiceId: choiceId,
    }));
  }, []);

  // 📌 ส่งคำตอบ
  const submitAnswer = useCallback(async () => {
    if (!quizState.selectedChoiceId || !quizState.currentSession) return;

    const currentQuestion =
      quizState.questions[quizState.currentQuestionIndex];
    const selectedChoice = currentQuestion.choices.find(
      (c) => c.id === quizState.selectedChoiceId
    );
    const isCorrect = selectedChoice?.is_correct || false;

    const pointsEarned = isCorrect
      ? getPointsForDifficulty(currentQuestion.difficulty)
      : 0;

    if (!quizState.currentSession || quizState.currentSession.ID === undefined) {
        console.error("No active session to create attempt");
        return;
    }

    // Store ID in variable (TypeScript now knows it's not undefined)
    const sessionId = quizState.currentSession.ID;

    const newAttempt: Omit<QuizAttempt, "id"> = {
      session_id: quizState.currentSession.ID,
      user_id: quizState.currentSession.user_id,
      question_id: currentQuestion.id,
      selected_choice_id: quizState.selectedChoiceId,
      is_correct: isCorrect,
    };

    const updatedSession: QuizSession = {
      ...quizState.currentSession,
      score: quizState.currentSession.score + pointsEarned,
      correct_count:
        quizState.currentSession.correct_count + (isCorrect ? 1 : 0),
    };

    try {
      // บันทึก attempt ไป backend
       if (!UserID) return; // don't fetch if undefined
      await CreateAttempt(newAttempt);

      // อัพเดท session score ไป backend
      await UpdateSessionById(sessionId, updatedSession);
      console.log("Show session ID:", sessionId)

      // 🎯 ถ้าตอบถูก → อัพเดท leaderboard
      if (isCorrect && pointsEarned > 0) {
        try {
          await UpdateLeaderboardByUserId(UserID, { point: pointsEarned });
          console.log(
            `Leaderboard updated from Quiz: +${pointsEarned} points`
          );
        } catch (err) {
          console.error("Failed to update leaderboard:", err);
        }
      }

      setQuizState((prev) => ({
        ...prev,
        currentSession: updatedSession,
        attempts: [...prev.attempts, { ...newAttempt, id: Date.now() }],
        showFeedback: true,
      }));
    } catch (err) {
      console.error("Failed to submit answer", err);
    }
  }, [quizState, UserID]);

  // ➡️ ข้ามไปคำถามถัดไป
  const nextQuestion = useCallback(async () => {
    // Type guard to ensure we have a valid session
    if (!quizState.currentSession || !quizState.currentSession.ID) {
      console.error("No active session for next question");
      setError("Invalid session - please restart the quiz");
      return;
    }

    const isLastQuestion =
      quizState.currentQuestionIndex >= quizState.questions.length - 1;

    if (isLastQuestion) {
      const finalSession: QuizSession = {
        ...quizState.currentSession,
        ended_at: new Date().toISOString(),
      };
      console.log("Last attempt endded at:", quizState.currentSession.ID)

      // อัพเดท ended_at ไป backend
      try {
        await UpdateSessionById(quizState.currentSession.ID, finalSession);
        console.log("Session ended_at updated successfully");
        // Update state after successful backend update
      } catch (err) {
        console.error("Failed to update session end time:", err);
        // Still update local state even if backend update fails
      }

      setQuizState((prev) => ({
        ...prev,
        currentSession: finalSession,
        isQuizComplete: true,
        showFeedback: false,
      }));
    } else {
      setQuizState((prev) => ({
        ...prev,
        currentQuestionIndex: prev.currentQuestionIndex + 1,
        selectedChoiceId: null,
        showFeedback: false,
      }));
    }
  }, [quizState]);

  return {
    quizState,
    loading,
    error,
    startNewQuiz,
    selectChoice,
    submitAnswer,
    nextQuestion,
    getPointsForDifficulty,
    allSessions,
  };
};
