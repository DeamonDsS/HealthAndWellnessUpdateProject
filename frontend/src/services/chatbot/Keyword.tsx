import { KeywordAnalyticsData, RawKeywordData, Period, ErrorState } from '../../interface/chatbot/IKeyword';

// Helper functions for data processing
export const filterDataByPeriod = (data: RawKeywordData[], period: Period): RawKeywordData[] => {
  const now = new Date();
  const cutoffDate = new Date();

  switch (period) {
    case 'day':
      cutoffDate.setDate(now.getDate() - 1);
      break;
    case 'week':
      cutoffDate.setDate(now.getDate() - 7);
      break;
    case 'month':
      cutoffDate.setMonth(now.getMonth() - 1);
      break;
  }

  return data.filter(item => {
    const itemDate = new Date(item.createdAt);
    return itemDate >= cutoffDate;
  });
};

export const processRawDataToAnalytics = (data: RawKeywordData[]): KeywordAnalyticsData => {
  // Count occurrences of each keyword
  const keywordCounts = new Map<string, number>();
  
  data.forEach(item => {
    const count = keywordCounts.get(item.keyword) || 0;
    keywordCounts.set(item.keyword, count + 1);
  });

  // Convert to array and sort by count
  const topKeywords = Array.from(keywordCounts.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count);

  return {
    total_keywords: data.length,
    unique_keywords: keywordCounts.size,
    top_keywords: topKeywords
  };
};

// API functions
export const getKeywordAnalyticsAPI = async (period: Period): Promise<KeywordAnalyticsData> => {
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api-chatbot/analytics/keywords`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized access. Please login again.');
      }
      if (response.status === 403) {
        throw new Error('Access denied. You don\'t have permission to view this data.');
      }
      if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const rawData: RawKeywordData[] = await response.json();

    // Filter data by period
    const filteredData = filterDataByPeriod(rawData, period);

    // Process data to analytics format
    const analyticsData = processRawDataToAnalytics(filteredData);

    return analyticsData;
  } catch (error) {
    console.error('Error fetching keyword analytics:', error);
    throw error;
  }
};

export const getRawKeywordsAPI = async (): Promise<RawKeywordData[]> => {
  try {
    // This single endpoint now returns combined data with a 'source' field.
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api-chatbot/analytics/keywords`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!response.ok) {
      // For more detailed error handling, you could check response.status
      // and throw specific error messages.
      // Example: if (response.status === 401) throw new Error('Unauthorized');
      throw new Error(`Failed to fetch raw keywords: ${response.status} ${response.statusText}`);
    }

    // The response is expected to be RawKeywordData[]
    return await response.json();

  } catch (error) {
    console.error('Error in getRawKeywordsAPI:', error);
    // Re-throw the error so the calling component's catch block can handle it.
    // This allows for displaying UI feedback (e.g., an error message).
    throw error;
  }
};

/**
 * Triggers the backend to generate and download a CSV file of keyword analytics.
 * The backend handles the data aggregation for the export.
 *
 * @returns A promise that resolves when the file download is initiated.
 * @throws An error if the export request fails.
 */
export const exportKeywordsAPI = async (): Promise<void> => {
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api-chatbot/analytics/keywords/export`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Export failed: ${response.status} ${response.statusText}`);
    }

    // Create a blob from the response and initiate download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    // Generate a dynamic filename
    const filename = `keyword_analytics_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('download', filename);

    // Append to body, click, and remove
    document.body.appendChild(link);
    link.click();

    // Clean up
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);

  } catch (error) {
    console.error('Error exporting keyword data:', error);
    throw error;
  }
};

/**
 * A generic error handler for API calls.
 * It can be used in the component's catch block to standardize error messages.
 *
 * @param err The error object caught in a try-catch block.
 * @returns An ErrorState object for displaying in the UI.
 */
export const handleError = (err: any): ErrorState => {
  console.error('Keyword Analytics Error:', err);

  if (!navigator.onLine) {
    return {
      message: 'No internet connection. Please check your network.',
      type: 'network',
      retry: true
    };
  }

  // Check for specific error messages or status codes if available
  const errorMessage = err.message || '';
  if (errorMessage.includes('Unauthorized') || errorMessage.includes('401')) {
    return {
      message: 'Authentication failed. Please login again.',
      type: 'auth',
      retry: false
    };
  }

  if (errorMessage.includes('Access denied') || errorMessage.includes('403')) {
    return {
      message: 'Access denied. You don\'t have permission to view this data.',
      type: 'auth',
      retry: false
    };
  }

  if (errorMessage.includes('Server error') || errorMessage.includes('500')) {
    return {
      message: 'Server error. Please try again later.',
      type: 'server',
      retry: true
    };
  }

  // Default fallback error
  return {
    message: 'An unexpected error occurred. Please try again.',
    type: 'unknown',
    retry: true
  };
};