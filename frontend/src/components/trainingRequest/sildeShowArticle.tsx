import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Eye, Heart, Calendar, User, ArrowRight } from 'lucide-react';
import { SearchArticle } from '../../services/articles';
import { ArticleData, ApiResArticle } from "../../interface/articles";
import { useRef } from 'react';

interface ArticleSlideshowProps {
  articles?: ArticleData[];
  onArticleClick?: (article: ArticleData) => void;
  autoPlay?: boolean;
  autoPlayInterval?: number;
}

export const ArticleSlideshow: React.FC<ArticleSlideshowProps> = ({
  articles: propArticles,
  onArticleClick,
  autoPlay = true,
  autoPlayInterval = 5000,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [articles, setArticles] = useState<ArticleData[]>(propArticles || []);
  const [loading, setLoading] = useState(!propArticles);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchArticlesWithParams = async (search: string, tagsSelected: number[]) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: "1",
        page_size: "99",
        self_only: "false",
        status_id: "3",
      });

      if (search.trim()) params.append("search", search.trim());
      if (tagsSelected.length > 0) params.append("tag_ids", tagsSelected.join(","));

      const response = await SearchArticle(params);
      if (!controller.signal.aborted) {
        const result: ApiResArticle = response.data;
        setArticles(Array.isArray(result.data) ? result.data : []);
      }
    } catch (err: any) {
      if (!controller.signal.aborted) {
        console.error("Error fetching articles:", err);
        setError(err.message || "Failed to load articles");
        setArticles([]);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

   // ✅ Simple wrapper for retry button
  const fetchArticles = () => fetchArticlesWithParams("", []);

  useEffect(() => {
    if (!propArticles) {
      fetchArticles();
    }
  }, [propArticles]);
  
   useEffect(() => {
    if (!autoPlay || isHovered || articles.length <= 1) return;
    const interval = setInterval(
      () => setCurrentIndex((prev) => (prev + 1) % articles.length),
      autoPlayInterval
    );
    return () => clearInterval(interval);
  }, [autoPlay, autoPlayInterval, isHovered, articles.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + articles.length) % articles.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % articles.length);
  };

  const handleCardClick = (article: ArticleData) => {
    onArticleClick?.(article);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatNumber = (num?: number) => {
    if (!num) return '0';
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  if (!articles.length) {
    if (loading) {
      return (
        <div className="w-full h-96 bg-gray-100 rounded-2xl flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500">Loading articles...</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="w-full h-96 bg-red-50 rounded-2xl flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-600 mb-4">Error loading articles</p>
            <p className="text-red-500 text-sm mb-4">{error}</p>
            <button
              onClick={fetchArticles}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-96 bg-gray-100 rounded-2xl flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-2">No articles available</p>
        </div>
      </div>
    );
  }

  const currentArticle = articles[currentIndex];

  return (
    <div 
      className="relative w-full max-w-4xl mx-auto group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Main Card */}
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-500 hover:shadow-3xl">
        {/* Background Image with Overlay */}
        <div className="relative h-96 md:h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />
          <img
            src={currentArticle.cover_url || 'https://images.pexels.com/photos/11035380/pexels-photo-11035380.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&dpr=2'}
            alt={currentArticle.title || 'Article'}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          
          {/* Category Badge */}
          {currentArticle.Category && (
            <div className="absolute top-6 left-6 z-20">
              <span className="px-4 py-2 rounded-full text-sm font-semibold text-white backdrop-blur-sm bg-blue-500">
                {currentArticle.Category.category_name}
              </span>
            </div>
          )}

          {/* Stats */}
          <div className="absolute top-6 right-6 z-20 flex gap-3">
            <div className="flex items-center gap-1 text-white/90 backdrop-blur-sm bg-black/20 rounded-full px-3 py-1">
              <Eye size={16} />
              <span className="text-sm font-medium">{formatNumber(currentArticle.views_count)}</span>
            </div>
            <div className="flex items-center gap-1 text-white/90 backdrop-blur-sm bg-black/20 rounded-full px-3 py-1">
              <Heart size={16} />
              <span className="text-sm font-medium">{formatNumber(currentArticle.like_count)}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-8 z-20 text-white">
          {/* Author & Date */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              {currentArticle.User?.avatar_url ? (
                <img
                  src={currentArticle.User.avatar_url}
                  alt={currentArticle.User.user_name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <User size={16} />
                </div>
              )}
              <span className="text-sm font-medium opacity-90">
                {currentArticle.User?.user_name || 'Unknown Author'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar size={16} className="opacity-75" />
              <span className="text-sm opacity-90">{formatDate(currentArticle.CreatedAt)}</span>
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4 leading-tight">
            {currentArticle.title || 'Untitled Article'}
          </h2>

          {/* Description */}
          <p className="text-lg opacity-90 mb-6 line-clamp-2 max-w-3xl">
            {currentArticle.description || 'No description available'}
          </p>

          {/* Tags */}
          {currentArticle.Tags && currentArticle.Tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {currentArticle.Tags.slice(0, 3).map((tag, index) => (
                <span
                  key={tag.ID || index}
                  className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-sm"
                >
                  #{tag.name}
                </span>
              ))}
              {currentArticle.Tags.length > 3 && (
                <span className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-sm">
                  +{currentArticle.Tags.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Read More Button */}
          <button
            onClick={() => handleCardClick(currentArticle)}
            className="group/btn flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-semibold transition-all duration-300 hover:bg-opacity-90 hover:transform hover:translate-x-1"
          >
            Read Article
            <ArrowRight size={20} className="transition-transform duration-300 group-hover/btn:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Navigation Arrows */}
      {articles.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all duration-300 opacity-0 group-hover:opacity-100 hover:bg-white/30 hover:scale-110 z-30"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all duration-300 opacity-0 group-hover:opacity-100 hover:bg-white/30 hover:scale-110 z-30"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {articles.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-30">
          {articles.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                index === currentIndex
                  ? 'bg-white scale-125'
                  : 'bg-white/50 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};