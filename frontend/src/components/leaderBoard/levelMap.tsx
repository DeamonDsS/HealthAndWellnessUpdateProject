// components/leaderBoard/levelMap.tsx

import React from 'react';
import LevelButton from './levelButton';
import "./sc.css"

const generateSPositions = (count: number) => {
  const positions = [];
  const baseX = 150;
  const offsetX = 70;
  const stepY = 100;

  for (let i = 0; i < count; i++) {
    const sway = i % 2 === 0 ? -offsetX : offsetX;
    positions.push({
      id: i + 1,
      x: baseX + sway,
      y: i * stepY,
    });
  }

  return positions;
};

const LevelMap = () => {
  const levels = generateSPositions(10); // total levels

  const totalHeight = levels.length * 100; // estimate height based on spacing

  return (
    <div
      className="relative w-[300px] bg-white rounded-xl shadow-lg mx-auto overflow-y-scroll scrollbar-hide px-6"
      style={{ height: totalHeight }}
    >
      {levels.map((level) => (
        <div
          key={level.id}
          className="absolute transition-all duration-300"
          style={{
            left: level.x,
            top: level.y,
            transform: 'translateX(-50%)', // remove vertical shift
          }}
        >
          <LevelButton level={level.id} />
        </div>
      ))}
    </div>
  );
};

export default LevelMap;
