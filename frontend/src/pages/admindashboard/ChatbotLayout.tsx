import { useState } from "react";
import { Outlet } from 'react-router-dom';
import SidebarChatbot from "../../components/chatbotdashboard/Chatbotdashboard/Sidebar";

const ChatbotLayout : React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);


  return(
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
    <SidebarChatbot isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
    <main className="flex-1 overflow-x-hidden" >
      <Outlet />
    </main>
    </div>
  )
}
export default ChatbotLayout;