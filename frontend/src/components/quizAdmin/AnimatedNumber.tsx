// file: components/quizUI/AnimatedNumber.tsx (สร้างไฟล์ใหม่)

import { animate } from "framer-motion";
import React, { useEffect, useRef } from "react";

interface AnimatedNumberProps {
  to: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ to, className }) => {
  const nodeRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    // ดึงค่าเริ่มต้นจาก textContent (ถ้ามี) หรือเริ่มจาก 0
    const from = parseInt(node.textContent || "0", 10);

    const controls = animate(from, to, {
      duration: 1, // ระยะเวลาในการนับ
      ease: "easeOut",
      onUpdate(value) {
        // ทำให้เป็นจำนวนเต็มและใส่ comma
        node.textContent = Math.round(value).toLocaleString();
      },
    });

    return () => controls.stop();
  }, [to]); // ทำงานใหม่เมื่อค่า 'to' เปลี่ยน

  return <p ref={nodeRef} className={className} />;
};
