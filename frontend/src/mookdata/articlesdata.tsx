import { useEffect, useState, useCallback } from 'react';
import { SearchArticleByUserId } from '../services/articles';
import { ArticleData, PaginatedArticlesResponse } from '../interface/articles';
import { useUserID } from '../components/pub/decodetoken';

interface UseArticlesHookResult {
  articles: ArticleData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  isLoading: boolean;
  error: any;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  refetch: () => void;
  setSearch: (text: string) => void;
  setStatusFilter: (status: string) => void;
  statusFilter: string;
}

export const useArticles = (
  initialPage: number = 1,
  initialPageSize: number = 20
): UseArticlesHookResult => {
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [pageSize, setPageSizeState] = useState<number>(initialPageSize);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<any>(null);
  const [hasInitialLoaded, setHasInitialLoaded] = useState<boolean>(false);

  const userId = useUserID();

  const fetchArticles = useCallback(async (searchTerm: string = '', status: string = '') => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // สร้าง query parameters
      const params = new URLSearchParams({
        page: currentPage.toString(),
        page_size: pageSize.toString(),
      });

      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }

      if (status) {
        params.append('status', status);
      }

      const res: { data: PaginatedArticlesResponse } = await SearchArticleByUserId(
        Number(userId),
        status,
        currentPage,
        pageSize,
        searchTerm.trim(),
        
      );

      if (res.data) {
        setArticles(res.data.data);
        setTotalCount(res.data.total_count);
        setTotalPages(res.data.total_pages);
      } else {
        setArticles([]);
        setTotalCount(0);
        setTotalPages(0);
      }
    } catch (err) {
      console.error('Error fetching articles:', err);
      setError(err);
      setArticles([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [userId, currentPage, pageSize]);

  // Initial load - ไม่ส่ง search term และ status
  useEffect(() => {
    if (userId && !hasInitialLoaded) {
      fetchArticles('', ''); // ส่ง empty string เพื่อโหลดข้อมูลทั้งหมด
      setHasInitialLoaded(true);
    }
  }, [userId, fetchArticles, hasInitialLoaded]);

  // Handle pagination changes
  useEffect(() => {
    if (hasInitialLoaded && userId) {
      fetchArticles(search, statusFilter);
    }
  }, [currentPage, pageSize, fetchArticles, search, statusFilter, hasInitialLoaded, userId]);

  // Handle search and status filter with debounce
  useEffect(() => {
    if (!hasInitialLoaded) return;

    const timeoutId = setTimeout(() => {
      // Reset to page 1 when searching or filtering
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchArticles(search, statusFilter);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [search, statusFilter, fetchArticles, currentPage, hasInitialLoaded]);

  const setPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    } else if (page < 1) {
      setCurrentPage(1);
    } else if (page > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  };

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setCurrentPage(1);
  };

  const refetch = () => {
    fetchArticles(search, statusFilter);
  };

  return {
    articles,
    totalCount,
    totalPages,
    currentPage,
    pageSize,
    isLoading,
    error,
    setPage,
    setPageSize,
    refetch,
    setSearch,
    setStatusFilter,
    statusFilter,
  };
};