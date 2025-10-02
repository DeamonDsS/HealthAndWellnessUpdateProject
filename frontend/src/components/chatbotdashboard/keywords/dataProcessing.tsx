import { KeywordStat, RawKeywordData, ChartData, PieChartData, TrendData, TrendPeriod } from '../../../interface/chatbot/IKeyword';

// Chart Colors
export const CHART_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#84CC16', '#F97316'];

// ไม่จำเป็นต้องใช้ EnhancedTrendData แล้ว เพราะ TrendData มี field ที่ต้องการครบ
// export interface EnhancedTrendData extends TrendData { ... }

export const generateTrendData = (
  rawData: RawKeywordData[], // เปลี่ยนมารับ rawData เป็นหลัก
  period: TrendPeriod = 'day'
): TrendData[] => {
  // ถ้าไม่มีข้อมูลดิบ ให้ return array ว่างไปเลย เพื่อไม่ให้กราฟแสดงข้อมูลมั่ว
  if (!rawData || rawData.length === 0) {
    return [];
  }

  const trends: TrendData[] = [];
  const now = new Date();

  switch (period) {
    case 'day': {
      // Generate hourly data for the last 24 hours
      for (let i = 23; i >= 0; i--) {
        const targetHour = new Date(now);
        targetHour.setHours(now.getHours() - i, 0, 0, 0);

        const hourStart = new Date(targetHour);
        const hourEnd = new Date(targetHour);
        hourEnd.setHours(hourEnd.getHours() + 1);

        const hourKeywords = rawData.filter(item => {
          const itemDate = new Date(item.createdAt);
          return itemDate >= hourStart && itemDate < hourEnd;
        });
        
        const uniqueKeywords = new Set(hourKeywords.map(item => item.keyword)).size;
        
        trends.push({
          day: targetHour.getHours().toString().padStart(2, '0') + ':00', // ใช้ day สำหรับ label แกน X
          hour: targetHour.getHours().toString().padStart(2, '0') + ':00', // field 'hour' สำหรับ dataKey
          keywords: hourKeywords.length,
          unique: uniqueKeywords,
          date: targetHour.toISOString()
        });
      }
      break;
    }

    case 'week': {
      // Generate daily data for the last 7 days
      for (let i = 6; i >= 0; i--) {
        const targetDay = new Date(now);
        targetDay.setDate(now.getDate() - i);
        
        const dayStart = new Date(targetDay);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(targetDay);
        dayEnd.setHours(23, 59, 59, 999);
        
        const dayKeywords = rawData.filter(item => {
          const itemDate = new Date(item.createdAt);
          return itemDate >= dayStart && itemDate <= dayEnd;
        });
        
        const uniqueKeywords = new Set(dayKeywords.map(item => item.keyword)).size;
        
        trends.push({
          day: targetDay.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric' }),
          keywords: dayKeywords.length,
          unique: uniqueKeywords,
          date: targetDay.toISOString()
        });
      }
      break;
    }

    case 'month': {
        // Generate daily data for the last 30 days
        for (let i = 29; i >= 0; i--) {
            const targetDay = new Date(now);
            targetDay.setDate(now.getDate() - i);

            const dayStart = new Date(targetDay);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(targetDay);
            dayEnd.setHours(23, 59, 59, 999);

            const dayKeywords = rawData.filter(item => {
                const itemDate = new Date(item.createdAt);
                return itemDate >= dayStart && itemDate <= dayEnd;
            });

            const uniqueKeywords = new Set(dayKeywords.map(item => item.keyword)).size;

            trends.push({
                // แสดงเฉพาะวันที่ เช่น '15/9'
                day: targetDay.toLocaleDateString('th-TH', { day: 'numeric', month: 'numeric' }),
                keywords: dayKeywords.length,
                unique: uniqueKeywords,
                date: targetDay.toISOString()
            });
        }
        break;
    }
  }

  return trends;
};

// --- ฟังก์ชันอื่นๆ ยังคงเหมือนเดิม ---

export const prepareBarChartData = (topKeywords: KeywordStat[]): ChartData[] => {
  return topKeywords.slice(0, 10).map(item => ({
    keyword: item.keyword.length > 10 ? item.keyword.substring(0, 10) + '...' : item.keyword,
    count: item.count,
    fullKeyword: item.keyword
  }));
};

export const preparePieChartData = (topKeywords: KeywordStat[]): PieChartData[] => {
  return topKeywords.slice(0, 8).map((item, index) => ({
    name: item.keyword,
    value: item.count,
    color: CHART_COLORS[index % CHART_COLORS.length]
  }));
};

export const calculateTotalCount = (keywords: KeywordStat[]): number => {
  return keywords.reduce((sum, k) => sum + k.count, 0);
};

export const filterKeywordsBySearch = (keywords: KeywordStat[], searchTerm: string): KeywordStat[] => {
  return keywords.filter(keyword =>
    keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase())
  );
};

export const paginateKeywords = (keywords: KeywordStat[], page: number, itemsPerPage: number) => {
  const totalPages = Math.ceil(keywords.length / itemsPerPage);
  const startIndex = (page - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedKeywords = keywords.slice(startIndex, endIndex);

  return {
    keywords: paginatedKeywords,
    totalPages,
    startIndex,
    endIndex
  };
};
