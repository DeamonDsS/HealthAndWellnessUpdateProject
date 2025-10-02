import React, {useState} from "react";
import Waterprogress from "../../components/waterintakes/waterprogress";
import Exerciseprogress from "../../components/exercise/exerciseprogress";
import TrainingRequestCard from "../../components/trainingRequest/trainingRequestCard";
import { ArrowRight, HeartPulse, Trophy } from "lucide-react";
import HealthTipCard from "../../components/healthme/HealthTipCard";
import HealthSubmission from "../../components/healthme/HealthSubmission";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

interface DailyTaskContext {
  onOpenQuests: () => void;
  userPoints: number;
  setUserPoints: React.Dispatch<React.SetStateAction<number>>;
}

const DailyTaskPage: React.FC = () => {
  // Use Outlet context passed from DashboardLayout
  const { onOpenQuests, userPoints } = useOutletContext<DailyTaskContext>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cardVariants = {
    hidden: { opacity: 0, y: 25, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 20, scale: 0.95 },
  };

  // 2. Variants สำหรับ Container ของการ์ดอื่นๆ (Stagger Container)
  const gridContainerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15, // <-- ทำให้ Component ลูกทยอยแสดงผลห่างกัน 0.15 วินาที
      },
    },
  };

  // 3. Variants สำหรับ Item แต่ละชิ้นใน Grid (Stagger Item)
  const gridItemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 },
  };


  return (
    <>
      {/* The main container now has a dark background in dark mode */}
      <div className="flex-1 bg-gray-100 dark:bg-gray-900">
        {/* Main Content Header */}
        {/* Added dark mode classes for background, border, and text */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="max-w-7xl mx-auto">
            {/* Added dark mode class for text color */}
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ml-12 lg:ml-0">
              ภารกิจประจำวัน
            </h1>
            {/* Added dark mode class for text color */}
            <p className="text-gray-600 dark:text-gray-400 mt-1 ml-12 lg:ml-0"></p>
          </div>

          {/* Points and Quests Button */}
          <div className="flex items-center space-x-4 mt-2 ml-12 lg:ml-0">
            {/* Adjusted points badge for better visibility in dark mode */}
            <div className="flex items-center space-x-2 bg-purple-100 dark:bg-purple-900/50 px-3 py-1 rounded-full">
              <Trophy className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span className="text-sm font-semibold text-purple-600 dark:text-purple-300">
                {userPoints} pts
              </span>
            </div>
            <button
              onClick={onOpenQuests}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Weekly Quests
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto">

      <div className="p-6">
         {/* ✅✅✅ แก้ไขจาก exitBeforeEnter เป็น mode="wait" ✅✅✅ */}
        <AnimatePresence mode="wait">
          {isSubmitting ? (
            <motion.div
              key="submission-form"
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
              <HealthSubmission onClose={() => setIsSubmitting(false)} />
            </motion.div>
        ) : (
           <motion.div
              key="submission-card"
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 text-white p-6 rounded-2xl shadow-lg">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              {/* Left Side: Info */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <HeartPulse className="w-6 h-6 text-cyan-300" />
                  <h2 className="text-xl font-bold">บันทึกข้อมูลสุขภาพวันนี้</h2>
                </div>
                <p className="text-blue-100 dark:text-indigo-200">
                  อัปเดตข้อมูลกิจกรรมของคุณ เช่น การกินอาหารและการออกกำลังกาย เพื่อติดตามความเปลี่ยนแปลงและรับคำแนะนำที่เหมาะสม
                </p>
              </div>

              {/* Right Side: Action Button */}
              <div className="flex-shrink-0">
                <button
                  onClick={() => setIsSubmitting(true)}
                  className="inline-flex items-center justify-center gap-2 w-full md:w-auto bg-white text-blue-600 font-semibold px-6 py-3 rounded-lg shadow-md hover:bg-gray-100 transition-transform transform hover:scale-105"
                >
                  <span>เริ่มบันทึกข้อมูล</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
      
         {/* ใช้ motion.div หุ้มกลุ่มของ Component ที่เหลือ */}
      <motion.div
        className="px-6 pb-6 grid grid-cols-1 md:grid-cols-2 gap-6"
        variants={gridContainerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* หุ้มแต่ละ Component ด้วย motion.div และใช้ gridItemVariants */}
        <motion.div variants={gridItemVariants}>
          <Exerciseprogress />
        </motion.div>

        <motion.div variants={gridItemVariants}>
          <Waterprogress />
        </motion.div>

        <motion.div variants={gridItemVariants}>
          <HealthTipCard />
        </motion.div>

        <motion.div variants={gridItemVariants}>
          <TrainingRequestCard />
        </motion.div>
      </motion.div>
    </div>
    </div>
    </>
  );
};

export default DailyTaskPage;
