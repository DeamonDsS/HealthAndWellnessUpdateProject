// src/components/water/WaterIntakeLineChart.tsx

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  DotProps,
} from 'recharts';
import { Droplets } from 'lucide-react';
import { useTheme } from '../../ThemeProvider'; // สมมติว่าคุณมี ThemeProvider แบบนี้

// Interface สำหรับข้อมูลแต่ละวัน (เหมือนกับใน Component เดิม)
interface DayData {
  date: string;
  dayName: string; // "อา", "จ", "อ", ...
  amount: number;
  goal: number;
}

// Props ที่ Component นี้ต้องการ
interface WaterIntakeLineChartProps {
  data: DayData[];
  dailyGoal: number;
}

// --- Custom Tooltip Component ---
// สร้าง Tooltip ที่สวยงามและแสดงข้อมูลครบถ้วน
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const percentage = Math.round((data.amount / data.goal) * 100);

    return (
      <div className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700">
        <p className="font-bold text-gray-800 dark:text-gray-200">{`${label}`}</p>
        <p className="text-sm text-blue-600 dark:text-blue-400 mt-2">
          ดื่มไป: <span className="font-semibold">{data.amount.toLocaleString()} ml</span>
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          เป้าหมาย: {data.goal.toLocaleString()} ml
        </p>
        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5 mt-3">
          <div
            className="bg-blue-500 h-2.5 rounded-full"
            style={{ width: `${Math.min(percentage, 100)}%` }}
          ></div>
        </div>
        <p className="text-xs text-right mt-1 font-medium text-gray-600 dark:text-gray-300">{percentage}%</p>
      </div>
    );
  }
  return null;
};

// --- Custom Dot Component ---
// สร้างจุดบนกราฟที่เปลี่ยนสีเมื่อถึงเป้าหมาย
const CustomizedDot: React.FC<DotProps & { goal: number, value?: number }> = (props) => {
  const { cx, cy, value, goal } = props;

  // เพิ่มการตรวจสอบเผื่อกรณีที่ value เป็น undefined
  if (value !== undefined && value >= goal) {
    // ถ้าดื่มถึงเป้าหมาย ให้แสดงเป็นวงแหวนสีเขียว
    return (
      <svg x={cx! - 8} y={cy! - 8} width="16" height="16" fill="none" viewBox="0 0 16 16">
        <circle cx="8" cy="8" r="7.5" stroke="#10B981" strokeWidth="1" fill="white" />
        <circle cx="8" cy="8" r="4" fill="#10B981" />
      </svg>
    );
  }

  // จุดปกติ
  return <circle cx={cx} cy={cy} r={5} stroke="#3B82F6" fill="white" strokeWidth={2} />;
};


// --- Main Chart Component ---
const WaterIntakeLineChart: React.FC<WaterIntakeLineChartProps> = ({ data, dailyGoal }) => {
  const { theme } = useTheme();

  // กำหนดสีตาม Theme
  const colors = {
    grid: theme === 'dark' ? '#374151' : '#E5E7EB',
    tick: theme === 'dark' ? '#9CA3AF' : '#6B7280',
    line: '#3B82F6', // Blue-500
    area: '#3B82F6', // Blue-500
    goalLine: '#10B981', // Emerald-500
  };

  // จัดการกรณีไม่มีข้อมูล
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-80 bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-8 text-center">
        <Droplets className="w-12 h-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">ไม่มีข้อมูลการดื่มน้ำ</h3>
        <p className="text-gray-500 dark:text-gray-400">เริ่มบันทึกการดื่มน้ำเพื่อดูสถิติของคุณที่นี่</p>
      </div>
    );
  }

  // คำนวณค่าสูงสุดของแกน Y เพื่อให้กราฟดูสวยงาม
  const yMax = Math.max(...data.map(d => d.amount), dailyGoal) * 1.2;

  return (
    <div className="bg-white dark:bg-gray-800/50 rounded-2xl p-6 sm:p-8 shadow-lg border border-gray-100 dark:border-gray-700">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">7-Day Hydration Trend</h2>
        <p className="text-gray-600 dark:text-gray-400">
          แนวโน้มการดื่มน้ำของคุณเทียบกับเป้าหมาย <span className="font-semibold text-emerald-600 dark:text-emerald-400">{dailyGoal.toLocaleString()} ml</span>
        </p>
      </div>
      <div style={{ width: '100%', height: 350 }}>
        <ResponsiveContainer>
          <LineChart
            data={data}
            margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
            
            <XAxis
              dataKey="dayName"
              tick={{ fill: colors.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            
            <YAxis
              tickFormatter={(value) => `${value / 1000}L`}
              domain={[0, yMax]}
              tick={{ fill: colors.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: colors.tick, strokeWidth: 1, strokeDasharray: '3 3' }} />

            {/* เส้นเป้าหมาย (Goal Line) */}
            <ReferenceLine
              y={dailyGoal}
              label={{ value: 'Goal', position: 'insideTopRight', fill: colors.goalLine, fontSize: 12, fontWeight: 'bold' }}
              stroke={colors.goalLine}
              strokeWidth={2}
              strokeDasharray="4 4"
            />

            {/* พื้นที่ใต้กราฟ (Area) */}
            <defs>
              <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors.area} stopOpacity={0.4}/>
                <stop offset="95%" stopColor={colors.area} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="amount" stroke="none" fill="url(#colorArea)" />

            {/* เส้นกราฟหลัก (Line) */}
            <Line
              type="monotone"
              dataKey="amount"
              stroke={colors.line}
              strokeWidth={3}
              dot={<CustomizedDot goal={dailyGoal} />}
              activeDot={{ r: 8, strokeWidth: 2, fill: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default WaterIntakeLineChart;