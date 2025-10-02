export interface DashboardStatsData {
  total_users: number;
  total_users_online: number;
  chatbot_status: 'online' | 'offline';
}

// Interface สำหรับกราฟแท่ง
export interface UsageAnalyticsData {
  total_count: number;
  chart_data: {
    time_label: string;
    answered_count: number;
    unanswered_count: number;
  }[];
}

// Interface สำหรับการ์ด 3 ใบ ล่างสุด
export interface MetricsData {
  top_keywords: {
    keyword: string;
    count: number;
  }[];
  unanswered_questions: number;
  avg_response_time: number;
}

export interface OnlineUsersAnalyticsData {
  total_count: number;
  chart_data: {
    time_label: string;
    online_count: number;
    offline_count: number;
  }[];
}

export interface UserActivityPoint {
  time_label: string;
  user_count: number;
}

export interface UserActivityResponse {
  chart_data: UserActivityPoint[];
}


// สำหรับข้อมูลในกราฟแต่ละจุด
export interface ChartPoint {
  time_label: string;
  count: number;
}

// สำหรับ Response ที่ได้จาก API กราฟ
export interface ChartResponse {
  total_count?: number; // total_count อาจจะไม่มีในบาง response
  chart_data: ChartPoint[];
}

// (เพิ่ม interface อื่นๆ ตามต้องการ)
