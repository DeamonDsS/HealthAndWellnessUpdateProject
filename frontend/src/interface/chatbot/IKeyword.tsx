// types/index.ts หรือ interface/chatbot/IKeyword.ts

export interface KeywordStat {
  keyword: string;
  count: number;
}

export interface KeywordAnalyticsData {
  total_keywords: number;
  unique_keywords: number;
  top_keywords: KeywordStat[];
}

// ⭐️ [แก้ไข] เพิ่ม source เข้าไปใน RawKeywordData
export interface RawKeywordData {
  keyword: string;
  createdAt: string; // JSON จะแปลง time.Time เป็น string
  source: 'web' | 'line';
}

export type Period = 'day' | 'week' | 'month';
export type TrendPeriod = 'day' | 'week' | 'month';

export interface ErrorState {
  message: string;
  type: 'network' | 'server' | 'auth' | 'unknown';
  retry?: boolean;
}

// --- Interfaces อื่นๆ ไม่ต้องแก้ไข ---
export interface StatCardProps {
  icon: React.ElementType;
  title: string;
  value?: string | number;
  subValue?: string;
  isLoading: boolean;
  iconBg: string;
  iconColor: string;
  valueColor: string;
}

export interface ErrorDisplayProps {
  error: ErrorState;
  onRetry: () => void;
}

export interface ChartData {
  keyword: string;
  count: number;
  fullKeyword: string;
}

export interface PieChartData {
  name: string;
  value: number;
  color: string;
}

export interface TrendData {
  day: string;
  keywords: number;
  unique: number;
  hour?: string;
  date?: string;
}
