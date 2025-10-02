import { Outlet } from "react-router-dom";
import { ChatbotPage } from "./pages/main-chatbot/MainChatbot";
import { useState } from "react";
import chatboticon from './../src/assets/chatbot/logo-chatbot.png';
import { useTheme } from './ThemeProvider';

export default function AppLayout() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const { theme } = useTheme();

  return (
    <div className="font-thai min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <Outlet />

      {/* Chat Widget Container */}
      <div className="fixed bottom-6 right-6 z-50">
        {/* Floating Action Button (FAB) - แสดงเมื่อแชทปิด */}
        {!isChatOpen && (
          <div className="relative flex items-center group">
            
            {/* 1. กล่องข้อความ (Speech Bubble) */}
            <div 
              className="absolute right-full mr-4 px-4 py-2 bg-white dark:bg-gray-700 rounded-lg shadow-lg 
                         whitespace-nowrap opacity-0 group-hover:opacity-100 
                         transform translate-x-2 group-hover:translate-x-0 transition-all duration-300 ease-in-out"
            >
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                สอบถามได้ตลอด 24 ชม.
              </p>
              {/* Arrow pointing to the button */}
              <div className="absolute top-1/2 -right-2 w-4 h-4 bg-white dark:bg-gray-700 transform -translate-y-1/2 rotate-45"></div>
            </div>

            {/* 2. ปุ่มไอคอน Chatbot */}
            <button
              onClick={() => setIsChatOpen(true)}
              aria-label="เปิดแชทบอท"
              className="relative z-10" // เพิ่ม z-10 เพื่อให้ปุ่มอยู่เหนือลูกศรของกล่องข้อความ
            >
              <img
                src={chatboticon}
                alt="Chatbot Icon"
                className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-full shadow-lg 
                           hover:scale-110 transition-transform duration-200"
              />
            </button>
          </div>
        )}

        {/* Chat Window - แสดงเมื่อแชทเปิด */}
        {isChatOpen && (
          // แก้ไข: ไม่ต้องมี div ครอบ ChatbotPage โดยตรง
          // ChatbotPage จะจัดการขนาดและตำแหน่งของตัวเอง
          <ChatbotPage onClose={() => setIsChatOpen(false)} theme={theme} />
        )}
      </div>
    </div>
  );
}
