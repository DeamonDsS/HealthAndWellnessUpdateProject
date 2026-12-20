import { useState, useCallback, useEffect } from "react";
import {
  QuizState,
  QuizSession,
} from "../../../interface/quiz";
import { QuizListItem } from "../../../interface/quiz";
import {
  CreateSession,
  UpdateSessionById,
  hasUserAttemptedQuiz,
  GetSessionByUserId, // <-- 2. Import ฟังก์ชันใหม่
} from "../../../services/quiz/quiz-session";
import { CreateAttempt } from "../../../services/quiz/quiz-attempt";
import { useUserID } from "../../pub/decodetoken";

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
const getPointsForDifficulty = (difficulty: string) => {
  switch (difficulty) {
    case "easy": return 10;
    case "medium": return 20;
    case "hard": return 30;
    default: return 10;
  }
};


export const useQuizState = () => {
  const RawUserID = useUserID();
  const UserID = RawUserID ? parseInt(RawUserID) : undefined;

  // ไม่จำเป็นต้องโหลดคำถามทั้งหมดที่นี่อีกต่อไป เพราะจะถูกส่งมาพร้อมกับ QuizList
  // const [questions, setQuestions] = useState<QuizQuestion[]>([]); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allSessions, setAllSessions] = useState<QuizSession[]>([]);

  // (useEffect สำหรับ fetchQuestions และ fetchUserSessions สามารถคงไว้หรือลบออกได้
  // ขึ้นอยู่กับว่าคุณต้องการข้อมูลนี้ในส่วนอื่นหรือไม่)

  const [quizState, setQuizState] = useState<QuizState>({
    currentSession: null,
    currentQuestionIndex: 0,
    questions: [],
    attempts: [],
    showFeedback: false,
    selectedChoiceId: null,
    isQuizComplete: false,
  });

  // เริ่ม quiz ใหม่
  const startNewQuiz = useCallback(async (quizList: QuizListItem) => { // <-- 3. รับ QuizListItem ทั้งชุด
    if (!UserID) {
      setError("User not logged in.");
      return;
    }
    if (!quizList || quizList.quizs.length === 0) {
      setError("Selected quiz has no questions.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // --- 4. ตรวจสอบว่าเคยทำควิซชุดนี้แล้วหรือยัง ---
      const alreadyAttempted = await hasUserAttemptedQuiz(UserID, quizList.ID);
      if (alreadyAttempted) {
        alert("You have already completed this quiz.");
        setError("You have already completed this quiz.");
        setLoading(false);
        return;
      }

      // ใช้คำถามจาก quizList ที่ส่งเข้ามา
      const questionsForQuiz = quizList.quizs;
      const questionCount = questionsForQuiz.length;

      // สร้าง Session ใหม่โดยใช้ Payload ที่ถูกต้อง
      const newSessionPayload = {
        user_id: UserID,
        quiz_list_id: quizList.ID, // <-- ส่ง ID ของ QuizList ไปด้วย
      };

      const res = await CreateSession(newSessionPayload);
      if (res.status !== 201) { // 201 Created
        throw new Error(res.data?.error || "Failed to create session");
      }

      const savedSession: QuizSession = res.data.data;

      setQuizState({
        currentSession: savedSession,
        currentQuestionIndex: 0,
        questions: questionsForQuiz, // <-- 5. ใช้คำถามจาก quizList
        attempts: [],
        showFeedback: false,
        selectedChoiceId: null,
        isQuizComplete: false,
      });

    } catch (err: any) {
      console.error("Failed to start quiz:", err);
      setError(err.message || "Failed to start quiz");
    } finally {
      setLoading(false);
    }
  }, [UserID]); // เอา questions ออกจาก dependency array

  // ✅ เลือกคำตอบ (คงเดิม)
  const selectChoice = useCallback(/* ... no changes ... */(choiceId: number) => {
    setQuizState((prev) => ({
      ...prev,
      selectedChoiceId: choiceId,
    }));
  }, []);

  // ส่งคำตอบ 
  // const submitAnswer = useCallback(async () => {
  //   if (!quizState.selectedChoiceId || !quizState.currentSession || !UserID) return;

  //   const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
  //   const selectedChoice = currentQuestion.choices.find(
  //     (c) => c.ID === quizState.selectedChoiceId
  //   );
  //   const isCorrect = selectedChoice?.is_correct || false;
  //   const pointsEarned = isCorrect ? getPointsForDifficulty(currentQuestion.difficulty) : 0;

  //   const sessionId = quizState.currentSession.ID;
  //   if (sessionId === undefined) {
  //     console.error("No active session ID to create attempt");
  //     return;
  //   }

  //   const newAttempt = {
  //     session_id: sessionId,
  //     user_id: UserID,
  //     question_id: currentQuestion.id,
  //     selected_choice_id: quizState.selectedChoiceId,
  //     is_correct: isCorrect,
  //   };

  //   // อัปเดตคะแนนใน local state ก่อน
  //   const updatedSessionData = {
  //     score: quizState.currentSession.score + pointsEarned,
  //     correct_count: quizState.currentSession.correct_count + (isCorrect ? 1 : 0),
  //   };

  //   try {
  //     await CreateAttempt(newAttempt);

  //     // ไม่จำเป็นต้อง await การอัปเดต session ที่นี่ เพราะจะอัปเดตตอนท้าย
  //     // แต่ถ้าต้องการอัปเดตทุกครั้งก็ทำได้
      
  //     if (isCorrect && pointsEarned > 0) {
  //       await UpdateLeaderboardByUserId(UserID, { point: pointsEarned });
  //     }

  //     setQuizState((prev) => {
  //       // สร้าง session object ใหม่ที่อัปเดตแล้ว
  //       const updatedSession = {
  //         ...prev.currentSession!,
  //         score: prev.currentSession!.score + pointsEarned,
  //         correct_count: prev.currentSession!.correct_count + (isCorrect ? 1 : 0),
  //       };

  //       return {
  //         ...prev,
  //         currentSession: updatedSession,
  //         attempts: [...prev.attempts, { ...newAttempt, id: Date.now() }],
  //         showFeedback: true,
  //       };
  //     });
  //   } catch (err) {
  //     console.error("Failed to submit answer", err);
  //   }
  // }, [quizState, UserID]);

  const submitAnswer = useCallback(async () => {
    if (!quizState.selectedChoiceId || !quizState.currentSession || !UserID) return;

    const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
    const questionId: number =
      (currentQuestion as any).ID ?? (currentQuestion as any).id;
    const sessionId = quizState.currentSession.ID;
    if (sessionId === undefined) {
      console.error("No active session ID to create attempt");
      return;
    }

    try {
    // ส่งแค่ 3 ค่า server ตัดสินถูกผิดและให้แต้มเอง
      const res = await CreateAttempt({
        session_id: sessionId,
        question_id: questionId,
        selected_choice_id: quizState.selectedChoiceId,
      } as any);

      // service ใช้ .catch(e => e.response) จึงไม่ throw ต้องเช็ก status เอง
      if (res?.status !== 201) {
        setError(res?.data?.error || "Failed to submit answer");
        return;
      }

      // response: { data, is_correct, points_awarded } อยู่ชั้นนอก
      const isCorrect: boolean = !!res.data.is_correct;
      const pointsAwarded: number = res.data.points_awarded ?? 0;

      setQuizState((prev) => ({
        ...prev,
        currentSession: {
          ...prev.currentSession!,
          score: prev.currentSession!.score + pointsAwarded,
          correct_count: prev.currentSession!.correct_count + (isCorrect ? 1 : 0),
        },
        attempts: [
          ...prev.attempts,
          {
            session_id: sessionId,
            user_id: UserID,
            question_id:  questionId,
            selected_choice_id: prev.selectedChoiceId!,
            is_correct: isCorrect,
            id: Date.now(),
          },
        ],
        showFeedback: true,
      }));
    } catch (err) {
      console.error("Failed to submit answer", err);
      setError("Failed to submit answer");
    }
  }, [quizState, UserID]);

  // ข้ามไปคำถามถัดไป
  const nextQuestion = useCallback(async () => {
    if (!quizState.currentSession || quizState.currentSession.ID === undefined) {
      console.error("No active session for next question");
      return;
    }

    const isLastQuestion = quizState.currentQuestionIndex >= quizState.questions.length - 1;

    if (isLastQuestion) {
      try {
      // server คำนวณคะแนนและปิด session เอง ไม่ต้องส่ง body
        const res = await UpdateSessionById(quizState.currentSession.ID, {} as any);
        if (res?.status !== 200) {
          setError(res?.data?.error || "Failed to finish quiz");
          return;
        }
        const serverSession: QuizSession | undefined = res.data?.data;
        setQuizState((prev) => ({
          ...prev,
          currentSession: serverSession?.ID ? serverSession : prev.currentSession,
          isQuizComplete: true,
          showFeedback: false,
        }));
      } catch (err) {
          console.error("Failed to finish session", err);
          setError("Failed to finish quiz");
      }
    } else {
      setQuizState((prev) => ({
        ...prev,
        currentQuestionIndex: prev.currentQuestionIndex + 1,
        selectedChoiceId: null,
        showFeedback: false,
      }));
    }
  }, [quizState]);

  // 1. สร้างฟังก์ชันสำหรับดึงข้อมูล session
  const fetchUserSessions = useCallback(async () => {
    if (!UserID) return;
    try {
      const res = await GetSessionByUserId(UserID);
      const userSessions: QuizSession[] = Array.isArray(res.data) ? res.data : [];
      setAllSessions(userSessions);
    } catch (err) {
      console.error("Failed to load user sessions", err);
      setAllSessions([]);
    }
  }, [UserID]); // Dependency คือ UserID

  // 2. เรียกใช้ฟังก์ชันนี้เมื่อ Component mount ครั้งแรก
  useEffect(() => {
    fetchUserSessions();
  }, [fetchUserSessions]); // Dependency คือตัวฟังก์ชันเอง

  return {
    quizState,
    loading,
    error,
    startNewQuiz, // <-- ตอนนี้รับ QuizListItem
    selectChoice,
    submitAnswer,
    nextQuestion,
    getPointsForDifficulty,
    allSessions,
    refetchSessions: fetchUserSessions,
  };
};
