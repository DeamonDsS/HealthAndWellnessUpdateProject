import React from "react";

type LeaderProfileProps = {
  name: string;
  points: number;
  image: string;
};

const Leaderprofile: React.FC<LeaderProfileProps> = ({ name, points, image }) => {
  return (
    <div className="flex items-center gap-4 bg-white shadow-md rounded-xl p-4 mb-4 w-full max-w-md mx-auto">
      <img
        src={image}
        alt={`${name}'s avatar`}
        className="w-16 h-16 rounded-full object-cover"
      />
      <div>
        <h3 className="text-lg font-semibold">{name}</h3>
        <p className="text-gray-500">{points} pts</p>
      </div>
    </div>
  );
};

export default Leaderprofile;
