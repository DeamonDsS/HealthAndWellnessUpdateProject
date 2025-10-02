// frontend/src/services/chatbot/Dashboard.tsx

import axios from "axios";
import { DashboardStatsData, MetricsData, UserActivityResponse, ChartResponse } from "../../interface/chatbot/dashboard";
import { ChatHistoryResponse, ConversationHistoryItem, DashboardCardsResponse } from "../../interface/chatbot-test/IChatbot";

const apiUrl = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");
// กำหนด Type สำหรับ Period
// --- Types ที่จำเป็น ---
export type Period = 'day' | 'week' | 'month';
export type Metric = 'active_users' | 'total_sessions';
interface HistoryApiResponse {
  results: ConversationHistoryItem[];
}

const apiClient = axios.create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
    Authorization: token ? `Bearer ${token}` : '',
  },
});

/**
 * ดึงข้อมูลสถิติสำหรับการ์ด 3 ใบ บนสุด
 */
export async function getDashboardStats(): Promise<DashboardStatsData> {
  try {
    // 🟢 แก้ไข: เพิ่ม /dashboard เข้าไปในเส้นทาง
    const response = await apiClient.get('/api-chatbot/stats');
    return response.data;
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    throw error;
  }
}

/**
 * ดึงข้อมูลสำหรับ Metrics Cards 3 ใบ ล่างสุด
 */
export async function getMetricsData(period: Period = 'day'): Promise<MetricsData> {
  try {
    const response = await apiClient.get<MetricsData>('/api-chatbot/metrics', {
      params: {
        period: period // ส่งค่า period ที่ได้รับมาเป็น query parameter
      }
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching metrics data:", error);
    throw new Error("Failed to fetch metrics data.");
  }
}


export const getChartData = async (metric: Metric, period: Period): Promise<ChartResponse> => {
  try {
    const response = await apiClient.get<ChartResponse>('/api-chatbot/chart-data', {
      params: { metric, period } // ส่งทั้ง metric และ period
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching chart data for metric: ${metric}, period: ${period}`, error);
    // คืนค่าเริ่มต้นที่ปลอดภัย เพื่อไม่ให้กราฟพัง
    return { total_count: 0, chart_data: [] };
  }
};


export async function getDashboardCards(): Promise<DashboardCardsResponse> {
  try {
    const response = await apiClient.get<DashboardCardsResponse>('/api-chatbot/dashboard/cards');
    return response.data;
  } catch (error) {
    console.error("Error fetching dashboard cards:", error);
    return { total_conversations: 0, critical_cases: 0, pending_review: 0, resolved: 0 };
  }
}

/**
 * 2. ดึงข้อมูลประวัติการสนทนาทั้งหมดสำหรับตาราง
 */
export async function getConversationHistory(status: string, search: string): Promise<ConversationHistoryItem[]> {
  try {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.append('status', status);
    if (search) params.append('search', search);
    
    const response = await apiClient.get<HistoryApiResponse>(`/api-chatbot/dashboard/history`, { params });
    return response.data.results || [];
  } catch (error) {
    console.error("Error fetching conversation history:", error);
    return [];
  }
}

/**
 * 3. ดึงรายละเอียดการสนทนาของ Session ที่เลือก
 */
export async function getConversationDetails(sessionId: number): Promise<ChatHistoryResponse['messages']> {
  try {
    // ⭐️ ใช้ Interface `ChatHistoryResponse` ที่คุณสร้างไว้
    const response = await apiClient.get<ChatHistoryResponse>(`/api-chatbot/dashboard/history/${sessionId}`);
    return response.data.messages || [];
  } catch (error) {
    console.error(`Error fetching details for session ${sessionId}:`, error);
    return [];
  }
}

/**
 * 4. อัปเดตสถานะของ Session
 */
export async function updateConversationStatus(sessionId: number, status: 'Resolved' | 'Pending'): Promise<boolean> {
  try {
    await apiClient.put(`/api-chatbot/dashboard/history/${sessionId}/status`, { status });
    return true;
  } catch (error) {
    console.error(`Error updating status for session ${sessionId}:`, error);
    return false;
  }
}

export async function sendAdminReply(sessionId: number, content: string): Promise<boolean> {
  try {
    await apiClient.post(`/api-chatbot/dashboard/history/${sessionId}/reply`, { content });
    return true;
  } catch (error) {
    console.error(`Error sending admin reply for session ${sessionId}:`, error);
    return false;
  }
}

export async function softDeleteSessions(sessionIds: number[]): Promise<boolean> {
  try {
    await apiClient.post('/api-chatbot/dashboard/history/soft-delete', { session_ids: sessionIds });
    return true;
  } catch (error) {
    console.error("Error soft-deleting sessions:", error);
    return false;
  }
}

/**
 * กู้คืนประวัติการแชทหลายรายการ
 */
export async function restoreSessions(sessionIds: number[]): Promise<boolean> {
  try {
    await apiClient.post('/api-chatbot/dashboard/history/restore', { session_ids: sessionIds });
    return true;
  } catch (error) {
    console.error("Error restoring sessions:", error);
    return false;
  }
}