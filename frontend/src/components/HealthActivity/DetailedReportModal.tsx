import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { X } from 'lucide-react';
import { HealthstatsLog } from '.';

interface DetailedReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawData: HealthstatsLog[];
  monthName: string;
  year: number;
  isDarkMode: boolean;
}

// Custom Tooltip สำหรับกราฟ
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
        <p className="label text-gray-700 dark:text-gray-300">{`Date: ${new Date(label).toLocaleDateString()}`}</p>
        {payload.map((pld: any, index: number) => (
          <p key={index} style={{ color: pld.color }}>
            {`${pld.name}: ${pld.value.toFixed(1)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const DetailedReportModal: React.FC<DetailedReportModalProps> = ({ isOpen, onClose, rawData, monthName, year, isDarkMode }) => {
  if (!isOpen) return null;

  // จัดรูปแบบข้อมูลสำหรับกราฟ
  const chartData = rawData.map(log => ({
    ...log,
    // แปลงวันที่ให้อยู่ในรูปแบบที่กราฟจัดการได้ง่าย
    date: new Date(log.date_recorded).getTime(), 
    // จัดรูปแบบวันที่สำหรับแสดงบนแกน X
    formattedDate: new Date(log.date_recorded).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  })).sort((a, b) => a.date - b.date); // เรียงข้อมูลตามวันที่จากน้อยไปมาก

  const strokeColor = isDarkMode ? '#A5B4FC' : '#4F46E5'; // สีเส้นกราฟ
  const gridColor = isDarkMode ? '#4B5563' : '#E5E7EB'; // สีเส้น Grid

  const renderChart = (dataKey: keyof HealthstatsLog, name: string, color: string, unit: string) => (
    <div>
      <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 text-center">{name} Trend</h4>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis 
            dataKey="formattedDate" 
            stroke={isDarkMode ? '#9CA3AF' : '#6B7280'}
            fontSize={12}
          />
          <YAxis 
            stroke={isDarkMode ? '#9CA3AF' : '#6B7280'}
            fontSize={12}
            domain={['dataMin - 1', 'dataMax + 1']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Line type="monotone" dataKey={dataKey as string} name={name} stroke={color} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 8 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-transform duration-200 hover:rotate-90">
          <X size={24} />
        </button>
        
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Detailed Report</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">{monthName} {year}</p>

        {/* ส่วนของกราฟ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {renderChart('weight', 'Weight', '#3B82F6', 'kg')}
          {renderChart('bmi', 'BMI', '#10B981', '')}
          {renderChart('body_fat', 'Body Fat', '#F97316', '%')}
          <div>
            <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 text-center">Blood Pressure Trend</h4>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="formattedDate" stroke={isDarkMode ? '#9CA3AF' : '#6B7280'} fontSize={12} />
                <YAxis stroke={isDarkMode ? '#9CA3AF' : '#6B7280'} fontSize={12} domain={['dataMin - 5', 'dataMax + 5']} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line type="monotone" dataKey="systolic" name="Systolic" stroke="#8B5CF6" strokeWidth={2} />
                <Line type="monotone" dataKey="diastolic" name="Diastolic" stroke="#EC4899" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ส่วนของตารางข้อมูลดิบ */}
        <div className="mt-8">
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                Raw Data Log
            </h3>
            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Weight (kg)</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Body Fat (%)</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">BMI</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Blood Pressure</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {chartData.map(log => (
                        <tr key={log.healthstats_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{log.formattedDate}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{log.weight.toFixed(1)}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{log.body_fat}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{log.bmi.toFixed(1)}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{log.systolic}/{log.diastolic}</td>
                        </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>

      </div>
    </div>
  );
};

export default DetailedReportModal;
