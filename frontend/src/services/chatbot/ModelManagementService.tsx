// frontend/src/services/chatbot/ModelManagementService.ts

import axios from "axios";
import {
  IAddQuestionPayload,
  ICreateSetPayload,
  IEvaluationQuestion,
  IEvaluationSet,
  IGetEvaluationSetDetailsResponse,
  IGetEvaluationSetsResponse,
  ListOllamaModelsResponse,
  IEvaluationResult,
  IGetEvaluationResultsResponse,
  IRunEvaluationPayload,
  IGetEvaluationResultDetailsResponse,
   IGetChatbotConfigResponse,
  IUpdateChatbotConfigPayload,
  IUpdateChatbotConfigResponse,
  IUpdateSetPayload,
  IPerformanceAnalyticsResponse,
} from "../../interface/chatbot/IModelManagement";

// ดึงค่าพื้นฐานมาจากไฟล์ service อื่นๆ ของคุณ
const apiUrl = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");
const CONFIG_API_URL = "/api-chatbot/config";

// สร้าง instance ของ axios สำหรับ service นี้โดยเฉพาะ
const apiClient = axios.create({
  baseURL: apiUrl,
  headers: {
    "Content-Type": "application/json",
    Authorization: token ? `Bearer ${token}` : "",
  },
});

/**
 * ดึงรายชื่อโมเดล Ollama ทั้งหมดจาก Backend (Go)
 * @returns Promise<ListOllamaModelsResponse>
 */
export async function getOllamaModels(): Promise<ListOllamaModelsResponse> {
  try {
    const response = await apiClient.get<ListOllamaModelsResponse>(
      "/api-chatbot/list-models"
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching Ollama models:", error);
    // ในกรณีที่เกิดข้อผิดพลาด, ส่งค่า default กลับไปเพื่อไม่ให้ UI พัง
    return { models: [] };
  }
}

/**
 * (ตัวอย่างฟังก์ชันในอนาคต)
 * ตั้งค่าโมเดลที่ใช้งานอยู่
 * @param modelName - ชื่อของโมเดลที่ต้องการตั้งค่าเป็น Active
 * @returns Promise<boolean> - ผลลัพธ์การตั้งค่า
 */
export async function setActiveModel(modelName: string): Promise<boolean> {
  try {
    // สมมติว่ามี API endpoint /api-chatbot/set-active-model ในอนาคต
    await apiClient.post("/api-chatbot/set-active-model", {
      model_name: modelName,
    });
    return true;
  } catch (error) {
    console.error(`Error setting active model to ${modelName}:`, error);
    return false;
  }
}

const EVALUATION_API_URL = "/api-chatbot/evaluation";

/**
 * ดึงรายการชุดคำถามทั้งหมด
 * @returns Promise<IEvaluationSet[]>
 */
export async function getEvaluationSets(): Promise<IEvaluationSet[]> {
  try {
    const response = await apiClient.get<IGetEvaluationSetsResponse>(
      `${EVALUATION_API_URL}/sets`
    );
    // trả về (return) array ที่อยู่ใน property 'data'
    return response.data.data || [];
  } catch (error) {
    console.error("Error fetching evaluation sets:", error);
    throw error; // ส่ง error ต่อไปให้ UI จัดการ
  }
}

/**
 * ดึงรายละเอียดของชุดคำถาม 1 ชุด (รวมคำถามทั้งหมด)
 * @param setId - ID ของชุดคำถาม
 * @returns Promise<IEvaluationSet>
 */
export async function getEvaluationSetDetails(
  setId: number
): Promise<IEvaluationSet> {
  try {
    const response = await apiClient.get<IGetEvaluationSetDetailsResponse>(
      `${EVALUATION_API_URL}/sets/${setId}`
    );
    return response.data.data;
  } catch (error) {
    console.error(`Error fetching details for set ID ${setId}:`, error);
    throw error;
  }
}

/**
 * สร้างชุดคำถามใหม่
 * @param payload - ข้อมูลสำหรับสร้างชุดคำถาม (name, description)
 * @returns Promise<IEvaluationSet> - ข้อมูลชุดคำถามที่สร้างเสร็จ
 */
export async function createEvaluationSet(
  payload: ICreateSetPayload
): Promise<IEvaluationSet> {
  try {
    const response = await apiClient.post<{ data: IEvaluationSet }>(
      `${EVALUATION_API_URL}/sets`,
      payload
    );
    return response.data.data;
  } catch (error) {
    console.error("Error creating evaluation set:", error);
    throw error;
  }
}

/**
 * เพิ่มคำถามใหม่เข้าไปในชุดคำถาม
 * @param setId - ID ของชุดคำถามที่จะเพิ่มคำถามเข้าไป
 * @param payload - ข้อมูลคำถามใหม่
 * @returns Promise<IEvaluationQuestion> - ข้อมูลคำถามที่สร้างเสร็จ
 */
export async function addQuestionToSet(
  setId: number,
  payload: IAddQuestionPayload
): Promise<IEvaluationQuestion> {
  try {
    const response = await apiClient.post<{ data: IEvaluationQuestion }>(
      `${EVALUATION_API_URL}/sets/${setId}/questions`,
      payload
    );
    return response.data.data;
  } catch (error) {
    console.error(`Error adding question to set ID ${setId}:`, error);
    throw error;
  }
}

/**
 * ⭐️ [ใหม่] อัปเดตข้อมูลของชุดคำถาม (ชื่อ และ/หรือ คำอธิบาย)
 * @param setId - ID ของชุดคำถามที่ต้องการอัปเดต
 * @param payload - ข้อมูลใหม่ (name, description)
 * @returns Promise<IEvaluationSet> - ข้อมูลชุดคำถามที่อัปเดตแล้ว
 */
export async function updateEvaluationSet(
  setId: number,
  payload: IUpdateSetPayload
): Promise<IEvaluationSet> {
  try {
    const response = await apiClient.put<{ data: IEvaluationSet }>(
      `${EVALUATION_API_URL}/sets/${setId}`,
      payload
    );
    return response.data.data;
  } catch (error) {
    console.error(`Error updating set ID ${setId}:`, error);
    throw error;
  }
}

/**
 * ลบชุดคำถาม (พร้อมคำถามทั้งหมดข้างใน)
 * @param setId - ID ของชุดคำถามที่ต้องการลบ
 * @returns Promise<void>
 */
export async function deleteEvaluationSet(setId: number): Promise<void> {
  try {
    await apiClient.delete(`${EVALUATION_API_URL}/sets/${setId}`);
  } catch (error) {
    console.error(`Error deleting set ID ${setId}:`, error);
    throw error;
  }
}

/**
 * ลบคำถาม 1 ข้อ
 * @param questionId - ID ของคำถามที่ต้องการลบ
 * @returns Promise<void>
 */
export async function deleteQuestion(questionId: number): Promise<void> {
  try {
    await apiClient.delete(`${EVALUATION_API_URL}/questions/${questionId}`);
  } catch (error) {
    console.error(`Error deleting question ID ${questionId}:`, error);
    throw error;
  }
}


// ✨ --- Evaluation Result/Run Services --- ✨

/**
 * เริ่มการประเมินผลโมเดลในเบื้องหลัง
 * @param payload - ข้อมูลสำหรับเริ่มการประเมิน (model_name, set_id)
 * @returns Promise<{ message: string; result_id: number }>
 */
export async function runEvaluation(payload: IRunEvaluationPayload): Promise<{ message: string; result_id: number }> {
  try {
    const response = await apiClient.post(`${EVALUATION_API_URL}/run`, payload);
    return response.data;
  } catch (error) {
    console.error("Error starting evaluation run:", error);
    throw error;
  }
}

/**
 * ดึงรายการประวัติการประเมินทั้งหมด
 * @returns Promise<IEvaluationResult[]>
 */
export async function listEvaluationResults(): Promise<IEvaluationResult[]> {
  try {
    const response = await apiClient.get<IGetEvaluationResultsResponse>(`${EVALUATION_API_URL}/results`);
    return response.data.data || [];
  } catch (error) {
    console.error("Error fetching evaluation results:", error);
    throw error;
  }
}

/**
 * ดึงรายละเอียดของการประเมิน 1 ครั้ง (รวมคำตอบทั้งหมด)
 * @param resultId - ID ของผลการประเมิน
 * @returns Promise<IEvaluationResult>
 */
export async function getEvaluationResultDetails(resultId: number): Promise<IEvaluationResult> {
  try {
    const response = await apiClient.get<IGetEvaluationResultDetailsResponse>(`${EVALUATION_API_URL}/results/${resultId}`);
    return response.data.data;
  } catch (error) {
    console.error(`Error fetching details for result ID ${resultId}:`, error);
    throw error;
  }
}

/**
 * ✨ [ฟังก์ชันใหม่] Soft-deletes an evaluation result.
 * @param resultId - The ID of the result to delete.
 */
export async function softDeleteEvaluationResult(resultId: number): Promise<void> {
  try {
    await apiClient.delete(`${EVALUATION_API_URL}/results/${resultId}`);
  } catch (error) {
    console.error(`Error deleting evaluation result ID ${resultId}:`, error);
    throw error;
  }
}

/**
 * ดึงการตั้งค่าปัจจุบันของ Chatbot (Active Model & Mode)
 * @returns Promise<IGetChatbotConfigResponse>
 */
export async function getChatbotConfig(): Promise<IGetChatbotConfigResponse> {
  try {
    const response = await apiClient.get<IGetChatbotConfigResponse>(CONFIG_API_URL);
    return response.data;
  } catch (error) {
    console.error("Error fetching chatbot config:", error);
    throw error; // ส่ง error ต่อไปให้ UI จัดการ (เช่น แสดงข้อความ "ไม่สามารถโหลดข้อมูลได้")
  }
}

/**
 * อัปเดตการตั้งค่าของ Chatbot
 * @param payload - ข้อมูลที่ต้องการอัปเดต (เช่น { active_mode: "keyword" })
 * @returns Promise<IUpdateChatbotConfigResponse>
 */
export async function updateChatbotConfig(
  payload: IUpdateChatbotConfigPayload
): Promise<IUpdateChatbotConfigResponse> {
  try {
    const response = await apiClient.post<IUpdateChatbotConfigResponse>(
      CONFIG_API_URL,
      payload
    );
    return response.data;
  } catch (error) {
    console.error("Error updating chatbot config:", error);
    throw error;
  }
}

export async function getPerformanceAnalytics(
  period: 'day' | 'week' | 'month' | 'year'
): Promise<IPerformanceAnalyticsResponse> {
  try {
    const response = await apiClient.get<IPerformanceAnalyticsResponse>(
      `/api-chatbot/analytics/performance?period=${period}`
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching performance analytics:", error);
    // ส่งค่า default กลับไปเพื่อไม่ให้ UI พัง
    return {
      avg_response_time: 0,
      response_time_trend: [],
      slowest_questions: [],
    };
  }
}

export async function getFeedbackAnalytics(
  period: 'day' | 'week' | 'month'
): Promise<IFeedbackAnalyticsResponse> {
  try {
    const response = await apiClient.get<IFeedbackAnalyticsResponse>(
      `/api-chatbot/analytics/feedback?period=${period}`
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching feedback analytics:", error);
    // ส่งค่า default กลับไปเพื่อไม่ให้ UI พัง
    return {
      summary: { likes: 0, dislikes: 0, not_rated: 0 },
      top_disliked: [],
    };
  }
}