// File: services/service-chatbot/userChatHistoryService.ts

const API_BASE_URL = import.meta.env.VITE_API_URL;

// --- Types ---
export interface UserConversation {
  session_id: number;
  patient_name: string;
  patient_user_id: string;
  initial_complaint: string;
  message_count: number;
  started_at: string;
  last_updated: string;
  status: string;
}

export interface ConversationMessage {
  ID: number;
  Role: string;
  Content: string;
  CreatedAt: string;
  FeedbackStatus: number;
  Sources?: string | null ; // ✅ ปรับปรุง: ทำให้เป็น optional และรับ null ได้
}

// --- Helper Functions ---

/**
 * ✅ ปรับปรุง: สร้างฟังก์ชันกลางสำหรับจัดการ Error
 * ช่วยลดโค้ดซ้ำซ้อนและจัดการข้อผิดพลาดในที่เดียว
 */
const handleApiError = async (response: Response, functionName: string) => {
  const errorBody = await response.json().catch(() => ({ error: `เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ (${response.status})` }));
  console.error(`❌ API Error in ${functionName}:`, {
    status: response.status,
    statusText: response.statusText,
    body: errorBody,
  });
  // โยน Error message จาก body ของ API ถ้ามี, หรือใช้ statusText เป็น fallback
  throw new Error(errorBody.error || response.statusText);
};


/**
 * ✅ ปรับปรุง: ดึง Header และตรวจสอบ Token
 * ถ้าไม่มี Token จะโยน Error ทันทีเพื่อหยุดการทำงาน
 */
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  if (!token) {
    // หยุดการทำงานทันทีถ้าไม่มี token
    throw new Error('Authentication token not found. Please log in again.');
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

// --- API Functions ---

/**
 * ดึงรายการประวัติการสนทนาทั้งหมดของผู้ใช้
 */
export const fetchUserConversationsAPI = async (): Promise<UserConversation[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/chat/history`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      // ใช้ฟังก์ชันจัดการ Error กลาง
      await handleApiError(response, 'fetchUserConversationsAPI');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error in fetchUserConversationsAPI:', error);
    // โยน Error ต่อเพื่อให้ Component ที่เรียกใช้สามารถจัดการได้ (เช่น แสดงข้อความบน UI)
    throw new Error(error instanceof Error ? error.message : 'ไม่สามารถโหลดประวัติการสนทนาได้');
  }
};

/**
 * ดึงข้อความทั้งหมดในการสนทนาที่ระบุ
 */
export const fetchConversationMessagesAPI = async (sessionId: number): Promise<ConversationMessage[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/chat/history/${sessionId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      await handleApiError(response, 'fetchConversationMessagesAPI');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error in fetchConversationMessagesAPI for session ${sessionId}:`, error);
    throw new Error(error instanceof Error ? error.message : 'ไม่สามารถโหลดข้อความได้');
  }
};

/**
 * ลบการสนทนาทั้งหมด (Session, Messages, และ Keywords)
 */
export const deleteConversationAPI = async (sessionId: number): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/chat/history/${sessionId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      // ✅ ปรับปรุง: ใช้ฟังก์ชันจัดการ Error กลาง
      await handleApiError(response, 'deleteConversationAPI');
    }
    // ถ้าสำเร็จ (status 200-299) ไม่ต้องทำอะไร เพราะ body อาจจะว่าง
  } catch (error) {
    console.error(`Error in deleteConversationAPI for session ${sessionId}:`, error);
    throw new Error(error instanceof Error ? error.message : 'ไม่สามารถลบการสนทนาได้');
  }
};
