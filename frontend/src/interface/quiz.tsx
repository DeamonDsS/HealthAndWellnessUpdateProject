import { User } from "./auth";

export interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  explanation: string;
  hint: string;
  points: number;
}

// version 2
export interface QuizQuestion {
  id: number;
  question_text: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  choices: QuizChoice[];
}

export interface QuizQuestion2 {
  ID: number;
  question_text: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  Choices: QuizChoice[]; // ใช้ Choices (ตัว C ใหญ่) เพื่อให้ตรงกับ JSON จาก Go/GORM
}
export interface QuizChoice {
  ID: number;
  choice_text: string;
  is_correct: boolean;
}

export interface QuizSession {
  quiz_list_id: number;
  ID?: number;
  user_id: number;
  score: number;
  total_questions: number;
  correct_count: number;
  started_at: string;
  ended_at?: string;
  User?: User;
}

export interface QuizAttempt {
  ID?: number;
  session_id: number;
  user_id: number;
  question_id: number;
  selected_choice_id?: number;
  is_correct: boolean;
}

export interface QuizState {
  currentSession: QuizSession | null;
  currentQuestionIndex: number;
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  showFeedback: boolean;
  selectedChoiceId: number | null;
  isQuizComplete: boolean;
}

export interface QuizList {
  id: number;
  topic: string; 
  brief: string;
  questions: QuizQuestion[]; 
}

// Interface สำหรับ QuizList (ชุดควิซ)
export interface QuizListItem {
  ID: number;
  topic: string;
  brief: string;
  quizs: QuizQuestion[]; // ใช้ Quizs (ตัว Q ใหญ่)
}

//part 2 for admin management
export interface Choice {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  question_id: number;
  choice_text: string;
  is_correct: boolean;
}

export interface QuestionAdmin {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt: string | null;
  question_text: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  choices: Choice[];
}

export interface NewChoice {
  choice_text: string;
  is_correct: boolean;
}

export interface NewQuestion {
  question_text: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  choices: NewChoice[];
}

export interface QuizListPayload {
  topic: string;
  brief: string;
  quizs: NewQuestion[]; // ใช้ 'quizs' (ตัว q เล็ก) เพื่อให้ตรงกับ JSON tag ใน Go
}

export interface QuizChoicePayload { // <-- Payload สำหรับ Choice ใหม่
  choice_text: string;
  is_correct: boolean;
}

export interface QuizQuestionPayload { // <-- Payload สำหรับ Question ใหม่
  question_text: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  choices: QuizChoicePayload[];
}

export interface QuizListPayload { // <-- Payload สำหรับ QuizList ใหม่
  topic: string;
  brief: string;
  quizs: QuizQuestionPayload[]; // ใช้ 'quizs' (ตัว q เล็ก)
}