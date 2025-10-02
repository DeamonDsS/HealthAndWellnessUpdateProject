// Debug version ของ chatService.ts
import axios from 'axios';
import {
  Message,
  NewSessionResponse,
  ChatHistoryResponse,
  AskProcessingResponse,
} from '../../interface/chatbot-test/IChatbot';

const apiUrl = import.meta.env.VITE_API_URL;



// สร้างฟังก์ชันเพื่อดึง headers แบบ dynamic
const getAuthHeaders = () => {
  
  const token = localStorage.getItem("token");
  const tokenType = localStorage.getItem("token_type") || "Bearer";
  
  if (!token) {
    throw new Error("No authentication token found");
  }
  
  const headers = {
    "Content-Type": "application/json",
    Authorization: `${tokenType} ${token}`,
  };
  return headers;
};

const getRequestOptions = () => ({
  headers: getAuthHeaders(),
});

// 🔄 แก้ไข error handling - ไม่ลบ token ทันที
const handleAuthError = (error: any, functionName: string) => {
  console.error(`❌ ${functionName} Error:`, error.response?.data || error.message);
  
  if (error.response?.status === 401) {
    console.warn("⚠️ 401 Unauthorized detected - but NOT removing token yet");
    
    // ❌ ไม่ลบ token ทันที - ให้ user ตัดสินใจเอง
    // localStorage.removeItem("token");
    // localStorage.removeItem("token_type");
    // localStorage.removeItem("chatSessionId");
    
    throw new Error('Authentication failed. Please check your login status.');
  }
  
  throw new Error(error.response?.data?.error || `${functionName} failed`);
};

/**
 * เริ่มต้น Chat Session ใหม่กับ Backend
 */
export const startNewChatSession = async (): Promise<NewSessionResponse> => {
  try {
    
    const response = await axios.post<NewSessionResponse>(
      `${apiUrl}/api-test/chat/start`,
      {},
      getRequestOptions()
    );
    
    return response.data;
  } catch (error: any) {
    handleAuthError(error, 'startNewChatSession');
    return {} as NewSessionResponse; // Never reached due to throw
  }
};

/**
 * ดึงประวัติการสนทนาของ Session ที่กำหนด
 */
export const getChatHistory = async (sessionId: number): Promise<Message[]> => {
  try {

    
    const response = await axios.get<ChatHistoryResponse>(
      `${apiUrl}/api-test/chat/history/decrypted/${sessionId}`,
      getRequestOptions()
    );

    // 🟢 **แก้ไขตรงนี้**
    const formattedMessages: Message[] = response.data.messages.map((msg) => ({
      ID: msg.ID, // 👈 นำ ID มาใช้งาน
      role: msg.Role.toLowerCase() as "user" | "assistant",
      content: msg.Content,
      sources: msg.Sources && msg.Sources !== "" ? JSON.parse(msg.Sources) : [],
      feedbackStatus: msg.FeedbackStatus, // 👈 นำสถานะ feedback มาใช้งาน
    }));
    

    return formattedMessages;
  } catch (error: any) {
    handleAuthError(error, 'getChatHistory');
    return []; // Never reached due to throw
  }
};


/**
 * ส่งคำถามของผู้ใช้ไปยัง Backend
 */
// ⭐️ 2. แก้ไขฟังก์ชัน askQuestion
export const askQuestion = async (
  sessionId: number,
  question: string,
  history: Message[]
): Promise<AskProcessingResponse> => { // ⬅️ เปลี่ยน Return Type
  try {

    const payload = {
      session_id: sessionId,
      question: question,
      history: history.map(msg => ({ role: msg.role, content: msg.content })),
    };


    // ⭐️ แก้ไขการเรียก API และการรับข้อมูล
    const response = await axios.post<AskProcessingResponse>( // ⬅️ ใช้ Interface ใหม่
      `${apiUrl}/api-test/chat/ask`,
      payload,
      getRequestOptions()
    );
    
    return response.data; // ⬅️ ส่ง response.data กลับไปตรงๆ

  } catch (error: any) {
    handleAuthError(error, 'askQuestion');
    // ในกรณีที่เกิด error, เราต้อง throw เพื่อให้ component จัดการ
    throw error;
  }
};

export const sendFeedback = async (messageId: number, status: 1 | -1 | 0) => {
  try {
    const payload = { messageId, status };
    const response = await axios.post(`${apiUrl}/api-test/chat/feedback`, payload, getRequestOptions());
    return response.data;
  } catch (error: any) {
    console.error("sendFeedback Error:", error.response?.data || error.message);
    throw error;
  }
};

export const getOllamaStatus = async (): Promise<"Online" | "Offline"> => {
  try {
    const res = await axios.get(`${apiUrl}/api-internal/chat/ollama-status`);
    return res.data.status === "Online" ? "Online" : "Offline";
  } catch (err) {
    console.error("Ollama status error:", err);
    return "Offline";
  }
};

/// Add this function to your chatService.ts file

/**
 * ส่งข้อความไปยังแอดมินเมื่ออยู่ใน Admin Mode
 */
export const sendMessageToAdmin = async (
  sessionId: number,
  message: string
): Promise<{ status: string; messageId: number; adminMode: boolean }> => {
  try {
    
    const payload = {
      session_id: sessionId,
      question: message,
      history: [] // ส่ง history ว่างเพราะ backend จะจัดการเอง
    };


    // Use dedicated admin endpoint instead of regular chat endpoint
    const response = await axios.post(
      `${apiUrl}/api-test/chat/admin-message`, // ใช้ endpoint ใหม่สำหรับแอดมิน
      payload,
      getRequestOptions()
    );
    
    return response.data;
  } catch (error: any) {
    console.error("❌ sendMessageToAdmin Error:", error.response?.data || error.message);
    
    try {
      const fallbackResponse = await axios.post(
        `${apiUrl}/api-test/chat/ask`, // ใช้ endpoint เดียวกัน แต่ backend จะตรวจจับ admin mode
        payload,
        getRequestOptions()
      );

      return fallbackResponse.data;
    } catch (fallbackError: any) {
      handleAuthError(fallbackError, 'sendMessageToAdmin');
      return {} as any;
    }
  }
};

// หรือถ้าต้องการ endpoint แยก สามารถใช้แบบนี้:
export const sendMessageToAdminDirect = async (
  sessionId: number,
  message: string
): Promise<{ status: string; messageId: number; adminMode: boolean }> => {
  try {
    
    const payload = {
      session_id: sessionId,
      message: message
    };

    const response = await axios.post(
      `${apiUrl}/api-test/chat/message-to-admin`, // endpoint ใหม่ถ้าต้องการแยก
      payload,
      getRequestOptions()
    );
    
    return response.data;
  } catch (error: any) {
    console.error("❌ sendMessageToAdminDirect Error:", error.response?.data || error.message);
    handleAuthError(error, 'sendMessageToAdminDirect');
    return {} as any;
  }
};


// ในไฟล์ SChatbot.ts
export const disableAdminMode = async (sessionId: number): Promise<any> => {
  try {
    const response = await axios.put(
      `${apiUrl}/api-test/chat/admin/disable/${sessionId}`,
      {}, // body ว่าง
      getRequestOptions()
    );
    return response.data;
  } catch (error: any) {
    handleAuthError(error, 'disableAdminMode');
    return {} as any;
  }
};

// ====================================================================
// ⭐️ ส่วนที่เพิ่มใหม่: สำหรับจัดการการตั้งค่าโมเดล (Model Configuration)
// ====================================================================

/**
 * Interface สำหรับข้อมูลโมเดลแต่ละตัวที่ได้รับจาก Backend
 * ซึ่งจะมีทั้งชื่อทางเทคนิคและชื่อที่ผ่านการแปลงให้เข้าใจง่ายแล้ว
 */
export interface ModelInfo {
  name: string;          // ชื่อทางเทคนิค e.g., "gemma3:4b"
  modified_at: string;
  size: number;
  alias: string;         // Alias ที่ไม่ซ้ำกัน e.g., "chatbot-standard"
  friendly_name: string; // ชื่อที่แสดงผลใน UI e.g., "AI แชทบอท (รุ่นมาตรฐาน)"
  description: string;   // คำอธิบายหน้าที่ของโมเดล
}

/**
 * Interface สำหรับ Response ที่ได้จาก API /list-models
 */
export interface ListModelsResponse {
  models: ModelInfo[];
}

/**
 * ดึงรายชื่อโมเดลทั้งหมดที่พร้อมใช้งานจาก Backend
 * @returns Promise ที่ resolve เป็น object ที่มี property 'models' เป็น array ของ ModelInfo
 */
export const listAvailableModels = async (): Promise<ListModelsResponse> => {
  try {
    
    // เราจะใช้ endpoint ที่คุณสร้างไว้ใน Backend
    // ไม่จำเป็นต้องส่ง Auth Header หาก endpoint นี้เป็น public
    // แต่ถ้าต้องการความปลอดภัย ก็สามารถใช้ getRequestOptions() ได้
    const response = await axios.get<ListModelsResponse>(
      `${apiUrl}/list-models` 
      //, getRequestOptions() // <-- ใส่ถ้าต้องการให้มีการยืนยันตัวตน
    );
    
    return response.data;

  } catch (error: any) {
    // ใช้ handleAuthError หรือ error handler ที่เหมาะสม
    handleAuthError(error, 'listAvailableModels');
    // บรรทัดนี้จะไม่ถูกเรียกเพราะ handleAuthError จะ throw error ไปก่อน
    return { models: [] }; 
  }
};

/**
 * อัปเดตการตั้งค่าโมเดลที่ใช้งานอยู่ (Active Model) ใน Backend
 * @param modelAlias - Alias ของโมเดลที่ผู้ใช้เลือก (e.g., "chatbot-standard")
 * @returns Promise ที่ resolve เป็น response data จาก Backend
 */
export const updateModelConfiguration = async (modelAlias: string): Promise<any> => {
  try {
    
    const payload = {
      active_model: modelAlias, // Backend คาดหวัง key 'active_model' ที่มีค่าเป็น alias
    };

    const response = await axios.post(
      `${apiUrl}/config`,
      payload,
      getRequestOptions() // การตั้งค่าระบบควรต้องมีการยืนยันตัวตน
    );
    
    return response.data;

  } catch (error: any) {
    handleAuthError(error, 'updateModelConfiguration');
    throw error; // ส่งต่อ error ให้ component จัดการ
  }
};




// 🆘 Emergency function เพื่อ manual clear token
export const clearAuthTokens = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("token_type");
  localStorage.removeItem("chatSessionId");
  localStorage.removeItem("email");
  localStorage.removeItem("user_id");
};