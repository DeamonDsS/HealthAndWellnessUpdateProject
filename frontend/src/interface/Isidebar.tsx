// src/interfaces/index.ts

export interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  status?: 'online' | 'offline' | 'success' | 'danger' | 'info';
  onClick?: () => void;
  isToggleable?: boolean;
  onToggle?: (status: boolean) => void;
  currentStatus?: boolean; // true for online/active, false for offline/inactive
}

export interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export interface NavbarProps {
  userName: string;
}

export interface DailyActivityData {
  time: string;
  peakUsers: number;
  chatbotEngagedUsers: number;
}

export interface KeywordData {
  keyword: string;
  frequency: number;
}

export interface ChatSession {
  id: string;
  userId: string;
  dateTime: string;
  firstKeyword: string;
  status: 'Resolved' | 'Unanswered' | 'InProgress';
  messages: ChatMessage[];
}

export interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

export interface DocumentData {
  id: string;
  filename: string;
  size: string;
  uploadDate: string;
  status: 'Processed' | 'Processing' | 'Failed';
  vectors: number;
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: 'SuperAdmin' | 'Editor' | 'Viewer';
  lastLogin: string;
  status: 'Active' | 'Inactive';
}