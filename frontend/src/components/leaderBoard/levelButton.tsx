import React from "react";
import { TiStarFullOutline } from "react-icons/ti";

interface LevelButtonProps {
  level?: number;
  onClick?: () => void;
}

const LevelButton: React.FC<LevelButtonProps> = ({ level = 1, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="w-12 h-12 flex items-center justify-center bg-yellow-400 hover:bg-yellow-500 text-white rounded-full shadow-[0_4px_6px_rgba(0,0,0,0.3)] border border-yellow-300 transition-transform duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-yellow-300"
      aria-label={`Level ${level}`}
      title={`Level ${level}`}
    >
      <TiStarFullOutline className="text-xl" />
    </button>
  );
};

export default LevelButton;
