import React, { useState, useEffect } from 'react';
import { Trophy, ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import Navbar from '../pub/navbar';
import { useTheme } from '../../ThemeProvider';
import { GetMonthlyLogByUserID } from '../../services/healthstatslog';
import { useUserID } from '../pub/decodetoken';

interface HealthMonthlyProps {
  userID?: number;
}

interface HealthStats {
  weight: number;
  fatPercent: number;
  bmi: number;
  systolic: number;
  diastolic: number;
  trend: {
    weight: 'up' | 'down' | 'stable';
    fatPercent: 'up' | 'down' | 'stable';
    bmi: 'up' | 'down' | 'stable';
    bloodPressure: 'up' | 'down' | 'stable';
  };
  entryCount: number;
  minWeight: number;
  maxWeight: number;
  dateRange: {
    first: string;
    last: string;
  };
  changeValues?: {
    weight: number;
    fatPercent: number;
    bmi: number;
    systolic: number;
  };
}

// API Response Interface (matching your Go backend)
export interface MonthlyReportResponse {
  user_id: string;
  total_months: number;
  reports: Array<{
    year: number;
    month: number;
    month_name: string;
    avg_weight: number;
    weight_change: number;
    avg_bmi: number;
    bmi_change: number;
    avg_body_fat: number;
    body_fat_change: number;
    avg_systolic: number;
    systolic_change: number;
    avg_diastolic: number;
    diastolic_change: number;
    max_weight: number;
    min_weight: number;
    max_bmi: number;
    min_bmi: number;
    entries: number;
    first_entry_date: string;
    last_entry_date: string;
  }>;
  summary: {
    earliest_record: string;
    latest_record: string;
    total_entries: number;
  };
}

const HealthActivity: React.FC<HealthMonthlyProps> = ({ userID }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const UserID = useUserID() ?? "0";
  
  if (!UserID) {
    alert("User ID is missing.");
    return null;
  }
  
  const numericId = parseInt(UserID);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyData, setMonthlyData] = useState<Record<string, HealthStats>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                 'July', 'August', 'September', 'October', 'November', 'December'];

  // Get current month data or show empty state
  const currentStats = monthlyData[`${selectedYear}-${selectedMonth}`] || {
    weight: 0,
    fatPercent: 0,
    bmi: 0,
    systolic: 0,
    diastolic: 0,
    trend: {
      weight: 'stable' as const,
      fatPercent: 'stable' as const,
      bmi: 'stable' as const,
      bloodPressure: 'stable' as const,
    },
    entryCount: 0,
    minWeight: 0,
    maxWeight: 0,
    dateRange: { first: '', last: '' },
    changeValues: {
      weight: 0,
      fatPercent: 0,
      bmi: 0,
      systolic: 0,
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (selectedMonth === 1) {
        setSelectedMonth(12);
        setSelectedYear(prev => prev - 1);
      } else {
        setSelectedMonth(prev => prev - 1);
      }
    } else {
      if (selectedMonth === 12) {
        setSelectedMonth(1);
        setSelectedYear(prev => prev + 1);
      } else {
        setSelectedMonth(prev => prev + 1);
      }
    }
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <div className="w-4 h-4 rounded-full bg-gray-500 dark:bg-gray-400"></div>;
  };

  const getTrendColor = (trend: 'up' | 'down' | 'stable', isGoodWhenUp: boolean = true) => {
    const green = isDarkMode ? 'text-green-400' : 'text-green-600';
    const red = isDarkMode ? 'text-red-400' : 'text-red-500';
    if (trend === 'stable') return isDarkMode ? 'text-gray-400' : 'text-gray-600';
    if (trend === 'up') return isGoodWhenUp ? green : red;
    return isGoodWhenUp ? red : green;
  };

  const getTrendText = (trend: 'up' | 'down' | 'stable', changeValue?: number) => {
    if (trend === 'stable') return 'No change from last month';
    if (!changeValue || changeValue === 0) return trend === 'up' ? 'Increased from last month' : 'Decreased from last month';
    const direction = trend === 'up' ? 'Increased' : 'Decreased';
    return `${direction} by ${Math.abs(changeValue).toFixed(1)} from last month`;
  };

  const StatCard = ({ 
    title, 
    value, 
    unit, 
    trend, 
    changeValue,
    isGoodWhenUp = true, 
    lightBg, 
    darkBg, 
    accentColor,
    additionalInfo 
  }: {
    title: string; 
    value: number; 
    unit: string; 
    trend: 'up' | 'down' | 'stable'; 
    changeValue?: number;
    isGoodWhenUp?: boolean; 
    lightBg: string; 
    darkBg: string; 
    accentColor: string;
    additionalInfo?: string;
  }) => (
    <div className={`rounded-xl p-6 shadow-sm border-2 transition-all duration-300 hover:shadow-md hover:border-opacity-60 ${isDarkMode ? darkBg : lightBg} ${accentColor}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className={`text-sm font-medium uppercase tracking-wide ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{title}</h3>
        {getTrendIcon(trend)}
      </div>
      <div className="flex items-baseline">
        <span className={`text-3xl font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
          {value === 0 ? '--' : value.toFixed(1)}
        </span>
        <span className={`ml-1 text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{unit}</span>
      </div>
      <div className={`mt-2 text-sm font-medium ${getTrendColor(trend, isGoodWhenUp)}`}>
        {getTrendText(trend, changeValue)}
      </div>
      {additionalInfo && (
        <div className={`mt-1 text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
          {additionalInfo}
        </div>
      )}
    </div>
  );

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await GetMonthlyLogByUserID(numericId);
        console.log("Monthly Report Response:", response);
        console.log("Response structure:", {
          hasData: !!response.data,
          hasReports: !!(response.data?.reports || response.reports),
          reportsLength: (response.data?.reports || response.reports)?.length
        });
        
        const apiData = response.data || response;
        
        if (!apiData.reports || apiData.reports.length === 0) {
          setError("No monthly data available");
          return;
        }

        // Transform API response to component format
        const formatted: Record<string, HealthStats> = {};
        
        apiData.reports.forEach((report: any) => {
          const key = `${report.year}-${report.month}`;
          console.log(`Processing report for ${key}:`, report);
          
          // Determine trends based on change values
          const weightTrend = Math.abs(report.weight_change) < 0.1 ? 'stable' :
                             report.weight_change > 0 ? 'up' : 'down';
          const fatTrend = Math.abs(report.body_fat_change) < 0.1 ? 'stable' :
                          report.body_fat_change > 0 ? 'up' : 'down';
          const bmiTrend = Math.abs(report.bmi_change) < 0.1 ? 'stable' :
                          report.bmi_change > 0 ? 'up' : 'down';
          const bpTrend = Math.abs(report.systolic_change || 0) < 1 ? 'stable' :
                         (report.systolic_change || 0) > 0 ? 'up' : 'down';
          
          // Format dates to be more readable
          const formatDate = (dateString: string) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            });
          };
          
          formatted[key] = {
            weight: report.avg_weight || 0,
            fatPercent: report.avg_body_fat || 0,
            bmi: report.avg_bmi || 0,
            systolic: report.avg_systolic || 0,
            diastolic: report.avg_diastolic || 0,
            trend: {
              weight: weightTrend,
              fatPercent: fatTrend,
              bmi: bmiTrend,
              bloodPressure: bpTrend,
            },
            entryCount: report.entries || 0,
            minWeight: report.min_weight || 0,
            maxWeight: report.max_weight || 0,
            dateRange: {
              first: formatDate(report.first_entry_date),
              last: formatDate(report.last_entry_date),
            },
            changeValues: {
              weight: report.weight_change || 0,
              fatPercent: report.body_fat_change || 0,
              bmi: report.bmi_change || 0,
              systolic: report.systolic_change || 0,
            }
          };
        });
        
        setMonthlyData(formatted);
      } catch (err) {
        console.error("Error fetching monthly logs:", err);
        setError("Failed to load monthly data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [numericId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading monthly report...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto relative min-h-screen bg-slate-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar />
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Trophy className="w-8 h-8 text-yellow-400 mr-3" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Health Monthly Report</h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Track your health journey with detailed monthly insights and progress trends.
          </p>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/40 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-300 text-center">{error}</p>
          </div>
        )}

        {/* Month Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => navigateMonth('prev')} 
              className="flex items-center px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200"
            >
              <ChevronLeft className="w-5 h-5 mr-1" /> Previous
            </button>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {months[selectedMonth - 1]} {selectedYear}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {currentStats.entryCount > 0 
                  ? `${currentStats.entryCount} entries recorded` 
                  : 'No data available for this month'
                }
              </p>
            </div>
            <button 
              onClick={() => navigateMonth('next')} 
              className="flex items-center px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-all duration-200"
            >
              Next <ChevronRight className="w-5 h-5 ml-1" />
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title="Weight" 
            value={currentStats.weight} 
            unit="kg" 
            trend={currentStats.trend.weight}
            changeValue={currentStats.changeValues?.weight}
            isGoodWhenUp={false} 
            lightBg="bg-gradient-to-br from-blue-50 to-blue-100" 
            darkBg="bg-gradient-to-br from-blue-900/50 to-gray-800" 
            accentColor="border-blue-300 dark:border-blue-800"
            additionalInfo={currentStats.minWeight > 0 ? `Range: ${currentStats.minWeight.toFixed(1)} - ${currentStats.maxWeight.toFixed(1)} kg` : undefined}
          />
          <StatCard 
            title="Body Fat" 
            value={currentStats.fatPercent} 
            unit="%" 
            trend={currentStats.trend.fatPercent}
            changeValue={currentStats.changeValues?.fatPercent}
            isGoodWhenUp={false} 
            lightBg="bg-gradient-to-br from-orange-50 to-orange-100" 
            darkBg="bg-gradient-to-br from-orange-900/50 to-gray-800" 
            accentColor="border-orange-300 dark:border-orange-800" 
          />
          <StatCard 
            title="BMI" 
            value={currentStats.bmi} 
            unit="" 
            trend={currentStats.trend.bmi}
            changeValue={currentStats.changeValues?.bmi}
            isGoodWhenUp={false} 
            lightBg="bg-gradient-to-br from-green-50 to-green-100" 
            darkBg="bg-gradient-to-br from-green-900/50 to-gray-800" 
            accentColor="border-green-300 dark:border-green-800" 
          />
          <StatCard 
            title="Blood Pressure" 
            value={currentStats.systolic} 
            unit={currentStats.diastolic > 0 ? `/${currentStats.diastolic.toFixed(0)} mmHg` : ' mmHg'}
            trend={currentStats.trend.bloodPressure}
            changeValue={currentStats.changeValues?.systolic}
            isGoodWhenUp={false} 
            lightBg="bg-gradient-to-br from-purple-50 to-purple-100" 
            darkBg="bg-gradient-to-br from-purple-900/50 to-gray-800" 
            accentColor="border-purple-300 dark:border-purple-800" 
          />
        </div>

        {/* Summary Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
            <Trophy className="w-6 h-6 text-yellow-400 mr-2" /> Monthly Summary
          </h3>
          
          {currentStats.entryCount > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Progress Overview */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Progress Overview</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">Weight Change</span>
                    <div className="flex items-center space-x-2">
                      <span className={`text-sm font-medium ${getTrendColor(currentStats.trend.weight, false)}`}>
                        {currentStats.changeValues?.weight ? 
                          `${currentStats.changeValues.weight > 0 ? '+' : ''}${currentStats.changeValues.weight.toFixed(1)} kg` :
                          currentStats.trend.weight === 'stable' ? 'No change' : 
                          currentStats.trend.weight === 'up' ? 'Increased' : 'Decreased'
                        }
                      </span>
                      {getTrendIcon(currentStats.trend.weight)}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">Body Fat Change</span>
                    <div className="flex items-center space-x-2">
                      <span className={`text-sm font-medium ${getTrendColor(currentStats.trend.fatPercent, false)}`}>
                        {currentStats.changeValues?.fatPercent ? 
                          `${currentStats.changeValues.fatPercent > 0 ? '+' : ''}${currentStats.changeValues.fatPercent.toFixed(1)}%` :
                          currentStats.trend.fatPercent === 'stable' ? 'No change' : 
                          currentStats.trend.fatPercent === 'up' ? 'Increased' : 'Decreased'
                        }
                      </span>
                      {getTrendIcon(currentStats.trend.fatPercent)}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">BMI Change</span>
                    <div className="flex items-center space-x-2">
                      <span className={`text-sm font-medium ${getTrendColor(currentStats.trend.bmi, false)}`}>
                        {currentStats.changeValues?.bmi ? 
                          `${currentStats.changeValues.bmi > 0 ? '+' : ''}${currentStats.changeValues.bmi.toFixed(1)}` :
                          currentStats.trend.bmi === 'stable' ? 'No change' : 
                          currentStats.trend.bmi === 'up' ? 'Increased' : 'Decreased'
                        }
                      </span>
                      {getTrendIcon(currentStats.trend.bmi)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">BMI Status</span>
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {currentStats.bmi === 0 ? 'No data' :
                         currentStats.bmi < 18.5 ? 'Underweight' :
                         currentStats.bmi < 25 ? 'Normal' :
                         currentStats.bmi < 30 ? 'Overweight' : 'Obese'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Health Insights */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Health Insights</h4>
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-800/60 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-300">
                      <span className="font-medium">Data Period:</span> {currentStats.dateRange.first} to {currentStats.dateRange.last}
                    </p>
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-900/40 border border-green-200 dark:border-green-800/60 rounded-lg">
                    <p className="text-sm text-green-800 dark:text-green-300">
                      <span className="font-medium">Tracking:</span> {currentStats.entryCount} health record{currentStats.entryCount > 1 ? 's' : ''} this month
                    </p>
                  </div>
                  {currentStats.systolic > 0 && (
                    <div className="p-3 bg-purple-50 dark:bg-purple-900/40 border border-purple-200 dark:border-purple-800/60 rounded-lg">
                      <p className="text-sm text-purple-800 dark:text-purple-300">
                        <span className="font-medium">Blood Pressure:</span> {currentStats.systolic}/{currentStats.diastolic} mmHg
                        {currentStats.changeValues?.systolic !== 0 && (
                          <span className={`ml-2 ${getTrendColor(currentStats.trend.bloodPressure, false)}`}>
                            ({currentStats.changeValues?.systolic && currentStats.changeValues.systolic > 0 ? '+' : ''}{currentStats.changeValues?.systolic?.toFixed(0)} mmHg change)
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                  {currentStats.bmi >= 18.5 && currentStats.bmi < 25 && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                      <p className="text-sm text-emerald-800 dark:text-emerald-300">
                        <span className="font-medium">Great!</span> Your BMI is in the healthy range.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400 mb-4">No data recorded for this month</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">Start tracking your health metrics to see monthly insights</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 text-center">
          <div className="inline-flex space-x-4">
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors duration-200 shadow-sm hover:shadow-md dark:bg-blue-500 dark:hover:bg-blue-600">
              View Detailed Report
            </button>
            <button className="px-6 py-3 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 transition-colors duration-200 shadow-sm hover:shadow-md dark:bg-gray-600 dark:hover:bg-gray-500">
              Export Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthActivity3;