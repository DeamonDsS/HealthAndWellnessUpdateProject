import { motion } from "framer-motion";

interface LoadingSpinnerProps {
  text?: string;
}

const LoadingSpinner = ({ text = "กำลังโหลดข้อมูล..." }: LoadingSpinnerProps) => {
  const spinnerVariants = {
    initial: {
      opacity: 0,
      scale: 0.8,
    },
    animate: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeInOut",
      },
    },
  };

  const dotVariants = {
    initial: {
      y: "0%",
    },
    animate: {
      y: "100%",
    },
  };

  const dotTransition = {
    duration: 0.5,
    repeat: Infinity,
    repeatType: "reverse" as const, // ใช้ as const เพื่อให้ TypeScript รู้จักค่านี้
    ease: "easeInOut",
  };

  return (
    <motion.div
      className="flex flex-col justify-center items-center h-screen bg-gray-100 dark:bg-gray-900"
      variants={spinnerVariants}
      initial="initial"
      animate="animate"
    >
      <div className="flex items-end gap-2 mb-4">
        <motion.span
          className="h-4 w-4 bg-blue-500 rounded-full"
          variants={dotVariants}
          transition={{ ...dotTransition, delay: 0 }}
        />
        <motion.span
          className="h-4 w-4 bg-blue-500 rounded-full"
          variants={dotVariants}
          transition={{ ...dotTransition, delay: 0.2 }}
        />
        <motion.span
          className="h-4 w-4 bg-blue-500 rounded-full"
          variants={dotVariants}
          transition={{ ...dotTransition, delay: 0.4 }}
        />
      </div>
      <p className="text-lg text-gray-600 dark:text-gray-300">{text}</p>
    </motion.div>
  );
};

export default LoadingSpinner;
