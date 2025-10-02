// src/features/chatbot/interface/chat.interface.ts

/**
 * Represents a single message object in the chat interface.
 */
export type Message = {
  ID?: number;
  role: "user" | "assistant"| "admin"; // <-- เพิ่ม 'admin' สำหรับเจ้าหน้าที่
  content: string;
  sources?: string[];
  type?: string;
  feedbackStatus?: 0 | 1 | -1; // <-- เพิ่มสถานะ Feedback (0, 1, -1)
};

/**
 * Represents the structure of the chat history response from the API.
 */
export interface ChatHistoryResponse {
  messages: {
    ID: number; // 👈 เพิ่ม ID
    Role: string;
    Content: string;
    Sources?: string;
    FeedbackStatus: 0 | 1 | -1; // 👈 เพิ่ม FeedbackStatus
  }[];
}

/**
 * Represents the structure of the new session response from the API.
 */
export interface NewSessionResponse {
  sessionId: number;
  initialMessage?: {
    ID: number;
    role: string;
    content: string;
  };
}

/**
 * Represents the structure of the response when asking a question.
 */
export interface AskResponse {
  answer: string;
  sources?: string[];
  messageId: number;
}

export interface DashboardCardsResponse {
  total_conversations: number;
  critical_cases:      number;
  pending_review:      number;
  resolved:            number;
}

/**
 * 2. Interface สำหรับข้อมูลแต่ละแถวในตารางประวัติการสนทนา
 * ตรงกับ Struct `ConversationHistoryItem` ใน Go
 */
export interface ConversationHistoryItem {
  session_id:        number;
  patient_name:      string;
  patient_user_id:   string;
  initial_complaint: string;
  started_at:        string; // JSON จะแปลง Time เป็น string
  health_score:      number;
  message_count:     number;
  tags:              string[];
  status:            'Resolved' | 'Pending' | 'Critical' | string;
  last_updated:      string; // JSON จะแปลง Time เป็น string
}

// ⭐️ 1. สร้าง Interface สำหรับ Response แบบใหม่
export interface AskProcessingResponse {
  status: "processing";
  userMessageId: number;
  assistantMessageId: number;
}