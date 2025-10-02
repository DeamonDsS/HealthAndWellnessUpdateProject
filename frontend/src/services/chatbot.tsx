// src/hooks/useChatbotData.ts
import { useState, useEffect } from 'react';
import { DailyActivityData, KeywordData, ChatSession, DocumentData, AdminUser } from '../interface/Isidebar';

interface ChatbotData {
  totalUsersOnline: number;
  totalUsers: number;
  chatbotStatus: boolean; // true for online, false for offline
  dailyActivity: DailyActivityData[];
  topKeywords: KeywordData[];
  unansweredQuestionsCount: number;
  avgResponseTime: number;
  chatHistory: ChatSession[];
  docs: DocumentData[];
  adminUsers: AdminUser[];
}

const mockChatHistory: ChatSession[] = [
  { id: 'sess001', userId: 'User123', dateTime: '2025-07-11 10:30', firstKeyword: 'ราคาเท่าไหร่', status: 'Resolved', messages: [{ sender: 'user', text: 'ราคาเท่าไหร่', timestamp: '...' }] },
  { id: 'sess002', userId: 'User456', dateTime: '2025-07-11 11:15', firstKeyword: 'ติดต่อพนักงาน', status: 'Unanswered', messages: [{ sender: 'user', text: 'ติดต่อพนักงาน', timestamp: '...' }] },
  { id: 'sess003', userId: 'User789', dateTime: '2025-07-11 12:00', firstKeyword: 'โปรโมชั่น', status: 'Resolved', messages: [{ sender: 'user', text: 'โปรโมชั่น', timestamp: '...' }] },
];

const mockDocs: DocumentData[] = [
  { id: 'doc001', filename: 'User_Manual.pdf', size: '1.2MB', uploadDate: '2025-07-01', status: 'Processed', vectors: 150 },
  { id: 'doc002', filename: 'Product_Catalog.docx', size: '500KB', uploadDate: '2025-06-25', status: 'Processed', vectors: 80 },
  { id: 'doc003', filename: 'FAQ.txt', size: '150KB', uploadDate: '2025-07-10', status: 'Processing', vectors: 0 },
];

const mockAdminUsers: AdminUser[] = [
  { id: 'admin001', username: 'admin', email: 'admin@mail.com', role: 'SuperAdmin', lastLogin: '2025-07-11', status: 'Active' },
  { id: 'admin002', username: 'jennie', email: 'jennie@mail.com', role: 'Editor', lastLogin: '2025-07-10', status: 'Active' },
];

const mockDailyActivity: DailyActivityData[] = [
  { time: '0 - 2 Am', peakUsers: 120, chatbotEngagedUsers: 90 },
  { time: '2 - 4 Am', peakUsers: 100, chatbotEngagedUsers: 70 },
  { time: '4 - 6 Am', peakUsers: 130, chatbotEngagedUsers: 80 },
  { time: '6 - 8 Am', peakUsers: 110, chatbotEngagedUsers: 75 },
  { time: '8 - 10 Am', peakUsers: 160, chatbotEngagedUsers: 120 },
  { time: '10 - 12 Am', peakUsers: 140, chatbotEngagedUsers: 110 },
  { time: '12 - 2 Pm', peakUsers: 180, chatbotEngagedUsers: 130 },
  { time: '2 - 4 Pm', peakUsers: 200, chatbotEngagedUsers: 150 },
  { time: '4 - 6 Pm', peakUsers: 170, chatbotEngagedUsers: 120 },
  { time: '6 - 8 Pm', peakUsers: 150, chatbotEngagedUsers: 100 },
  { time: '8 - 10 Pm', peakUsers: 220, chatbotEngagedUsers: 180 },
  { time: '10 - 12 Pm', peakUsers: 170, chatbotEngagedUsers: 120 },
];

const mockTopKeywords: KeywordData[] = [
  { keyword: 'PCU', frequency: 150 },
  { keyword: 'ปวดท้องเมนส์', frequency: 120 },
  { keyword: 'ไม้ขัด', frequency: 90 },
  { keyword: '2 ขีด', frequency: 80 },
  { keyword: 'จุดเด่น', frequency: 75 },
];


export const useChatbotData = () => {
  const [data, setData] = useState<ChatbotData>({
    totalUsersOnline: 374,
    totalUsers: 1004,
    chatbotStatus: false, // Initial status: Offline
    dailyActivity: mockDailyActivity,
    topKeywords: mockTopKeywords,
    unansweredQuestionsCount: 24,
    avgResponseTime: 0.33,
    chatHistory: mockChatHistory,
    docs: mockDocs,
    adminUsers: mockAdminUsers,
  });

  // Simulate fetching data or real-time updates
  useEffect(() => {
    // In a real app, you would fetch data from an API
    const interval = setInterval(() => {
      setData(prev => ({
        ...prev,
        totalUsersOnline: Math.floor(Math.random() * 500) + 100, // Simulate fluctuating online users
        avgResponseTime: parseFloat((Math.random() * 0.5 + 0.1).toFixed(2)), // Simulate fluctuating response time
        // ... more real-time data updates
      }));
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const toggleChatbotStatus = (newStatus: boolean) => {
    setData(prev => ({ ...prev, chatbotStatus: newStatus }));
    // In a real app, you'd send an API request to change chatbot status
  };

  const uploadDocument = (file: File) => {
    const newDoc: DocumentData = {
      id: `doc${Math.random().toString(36).substr(2, 9)}`,
      filename: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)}MB`,
      uploadDate: new Date().toISOString().split('T')[0],
      status: 'Processing',
      vectors: 0,
    };
    setData(prev => ({ ...prev, docs: [...prev.docs, newDoc] }));

    // Simulate processing time
    setTimeout(() => {
      setData(prev => ({
        ...prev,
        docs: prev.docs.map(doc =>
          doc.id === newDoc.id ? { ...doc, status: 'Processed', vectors: Math.floor(Math.random() * 1000) + 100 } : doc
        ),
      }));
    }, 3000); // Simulate 3 seconds processing
  };

  const deleteDocument = (id: string) => {
    setData(prev => ({ ...prev, docs: prev.docs.filter(doc => doc.id !== id) }));
  };

  const addAdminUser = (user: Omit<AdminUser, 'id' | 'lastLogin' | 'status'>) => {
    const newUser: AdminUser = {
      id: `user${Math.random().toString(36).substr(2, 9)}`,
      lastLogin: '-',
      status: 'Active',
      ...user
    };
    setData(prev => ({ ...prev, adminUsers: [...prev.adminUsers, newUser] }));
  };

  const deleteAdminUser = (id: string) => {
    setData(prev => ({ ...prev, adminUsers: prev.adminUsers.filter(user => user.id !== id) }));
  };

  const updateAdminUser = (id: string, updates: Partial<AdminUser>) => {
    setData(prev => ({
      ...prev,
      adminUsers: prev.adminUsers.map(user =>
        user.id === id ? { ...user, ...updates } : user
      )
    }));
  };


  return {
    ...data,
    toggleChatbotStatus,
    uploadDocument,
    deleteDocument,
    addAdminUser,
    deleteAdminUser,
    updateAdminUser,
  };
};