import React from 'react';

interface KeywordData {
  keyword: string;
  count: number;
}

interface CustomBarChartProps {
  data: KeywordData[];
}

// สีสำหรับแท่งกราฟ ไล่จากอ่อนไปเข้ม (เพื่อให้แท่งที่ยาวที่สุดมีสีอ่อนสุดตามภาพ)
const BAR_COLORS = [
  'bg-purple-300/80',
  'bg-purple-300/70',
  'bg-purple-300/60',
  'bg-purple-300/50',
  'bg-purple-300/40',
];

const CustomBarChart: React.FC<CustomBarChartProps> = ({ data }) => {
  // หาค่า count สูงสุดเพื่อใช้เป็น 100%
  const maxCount = Math.max(...data.map(item => item.count), 0);

  return (
    <div className="space-y-3 w-full">
      {data.map((item, index) => {
        // คำนวณความกว้างของแท่งเป็นเปอร์เซ็นต์
        const barWidth = maxCount > 0 ? (item.count / maxCount) * 100 : 0;

        return (
          <div key={index} className="flex items-center gap-4 text-sm">
            {/* Label ของ Keyword */}
            <span className="w-20 text-right text-white/80 truncate" title={item.keyword}>
              {item.keyword}
            </span>
            
            {/* แท่งกราฟ */}
            <div className="flex-1 bg-white/10 rounded-full h-5 p-0.5">
              <div
                className={`${BAR_COLORS[index % BAR_COLORS.length]} h-full rounded-full transition-all duration-500 ease-out`}
                style={{ width: `${barWidth}%` }}
              ></div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CustomBarChart;
