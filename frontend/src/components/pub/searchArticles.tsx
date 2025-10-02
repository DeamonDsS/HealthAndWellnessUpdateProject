import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { SearchArticle } from "../../services/articles";
import { GetTags } from "../../services/tag";
import { ArticleData, Tag, ApiResArticle } from "../../interface/articles";
import { Search, Loader, X } from "lucide-react";
import { useTranslation } from "react-i18next";

const SearchArticles = () => {
  const { t } = useTranslation("search_articles");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTagPopup, setShowTagPopup] = useState(false);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const navigate = useNavigate();

  const fetchTags = async () => {
    try {
      const response = await GetTags();
      setTags(response.data);
    } catch (error) {
      console.error(t("fetch_tags_error"), error);
    }
  };

  const fetchArticlesWithParams = async (search: string, tagsSelected: number[]) => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoading(true);

    try {
      const params = new URLSearchParams({ page: "1", page_size: "9999", self_only: "false" ,public:"true"});
      if (search.trim()) params.append("search", search.trim());
      if (tagsSelected.length > 0) params.append("tag_ids", tagsSelected.join(","));

      const response = await SearchArticle(params);
      if (!controller.signal.aborted) {
        const result: ApiResArticle = response.data;
        setArticles(result.data || []);
        setShowDropdown(search.trim().length > 0 || tagsSelected.length > 0);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error(t("fetch_articles_error"), error);
        setArticles([]);
        setShowDropdown(false);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (!value.trim()) setShowDropdown(false);
  };

  const handleTagToggle = (tagId: number) => {
    setSelectedTags((prev) => {
      const newTags = prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId];
      fetchArticlesWithParams(searchTerm, newTags);
      return newTags;
    });
  };

  const clearFilters = () => {
    setSelectedTags([]);
    setSearchTerm("");
    setArticles([]);
    setShowDropdown(false);
    if (abortControllerRef.current) abortControllerRef.current.abort();
    setLoading(false);
  };

  const handleArticleSelect = (article: ArticleData) => {
    setSearchTerm(article.title || "");
    setShowDropdown(false);
    navigate(`/articles/category/${article.category_id}/article/${article.ID}`);
  };

  const handleDocumentClick = (e: Event) => {
    const target = e.target as Element;
    if (!target.closest(".tag-popup-container")) setShowTagPopup(false);
  };

  useEffect(() => {
    fetchTags();
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (searchTerm.trim() || selectedTags.length > 0) {
        fetchArticlesWithParams(searchTerm, selectedTags);
      } else {
        setArticles([]);
        setShowDropdown(false);
        setLoading(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchTerm]);

  return (
    <div className="rounded-3xl border-gray-100 dark:border-gray-800 p-4 md:p-6 mb-6 relative">
      <div className="flex flex-col items-center space-y-4">
        <div className="flex items-center justify-center w-full max-w-2xl space-x-3">
          <div className="relative flex-1 search-container">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
            {(searchTerm || selectedTags.length > 0) && !loading && (
              <button onClick={clearFilters} className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors group z-10" type="button" title={t("clear_all_tooltip")}>
                <X className="w-4 h-4 text-gray-400 group-hover:text-red-500 transition-colors" />
              </button>
            )}
            {loading && <Loader className="absolute right-4 top-1/2 transform -translate-y-1/2 text-blue-500 w-4 h-4 animate-spin" />}
            <input type="text" placeholder={t("placeholder")} value={searchTerm} onChange={handleSearchChange} className={`w-full pl-12 ${loading || searchTerm || selectedTags.length > 0 ? "pr-12" : "pr-4"} py-2 sm:py-3 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-base shadow-sm`} />
            {showDropdown && (
              <div className="absolute z-20 mt-2 w-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 dark:scrollbar-thumb-gray-600 dark:scrollbar-track-gray-800">
                <div className="p-2 space-y-2">
                  {articles.length > 0 ? (
                    articles.map((article) => (
                      <div key={article.ID} className="group bg-white dark:bg-gray-800 rounded-xl p-1 sm:p-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 dark:hover:from-gray-700 dark:hover:to-gray-900 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-md border border-gray-100 dark:border-gray-700 hover:border-blue-200 dark:hover:border-purple-500" onClick={() => handleArticleSelect(article)}>
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 w-28 sm:w-40 aspect-[16/9] overflow-hidden rounded-lg">
                            <img src={article.cover_url || "/placeholder.jpg"} alt={article.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-blue-800 dark:group-hover:text-blue-400 truncate mb-1">{article.title}</h5>
                            {article.description && <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-2 leading-relaxed">{article.description}</p>}
                            {article.Tags && article.Tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-2">
                                {article.Tags.slice(0, 3).map((tag) => <span key={tag.ID} className="inline-flex items-center px-2 py-0.5 bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full text-xs font-medium">{tag.name}</span>)}
                                {article.Tags.length > 3 && <span className="inline-flex items-center px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full text-xs">{t("more_tags", { count: article.Tags.length - 3 })}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center">
                      <div className="text-gray-400 dark:text-gray-500 mb-2">
                        <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm font-medium">{t("no_results_title")}</p>
                        <p className="text-xs mt-1 text-gray-500 dark:text-gray-400">{t("no_results_subtitle")}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="relative tag-popup-container flex-shrink-0">
            <button className="flex items-center space-x-2 px-4 sm:px-4 py-2 md:py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl hover:from-purple-600 hover:to-pink-600 transition-all duration-200 shadow-lg hover:shadow-xl" onClick={() => setShowTagPopup(!showTagPopup)} type="button">
              <span className="text-sm font-medium hidden sm:inline">🏷️ {t("tags_button")}</span>
              <span className="text-base sm:text-lg sm:hidden">🏷️</span>
              {selectedTags.length > 0 && <span className="bg-white/30 rounded-full px-2 py-0.5 text-xs font-bold min-w-[20px] text-center">{selectedTags.length}</span>}
            </button>
            {showTagPopup && (
              <div className="absolute top-full right-0 mt-2 w-80 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-30 transform animate-in slide-in-from-top-2 duration-200">
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">🏷️ <span>{t("select_tags_title")}</span></h4>
                    {selectedTags.length > 0 && <button onClick={() => setSelectedTags([])} className="text-xs text-red-500 hover:text-red-700 bg-red-50 dark:bg-red-900/50 hover:bg-red-100 dark:hover:bg-red-900 px-2 py-1 rounded-full transition-colors" type="button">{t("clear_all_button")}</button>}
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {tags.length === 0 ? (
                      <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                        <div className="text-3xl mb-2">🔍</div>
                        <p className="text-sm">{t("no_tags_available")}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {tags.map((tag) => (
                          <button key={tag.ID} onClick={() => handleTagToggle(tag.ID)} className={`group p-3 rounded-xl text-left transition-all duration-200 ${selectedTags.includes(tag.ID) ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg scale-105" : "bg-gray-50 dark:bg-gray-800 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-gray-700 dark:hover:to-gray-900 text-gray-700 dark:text-gray-300 hover:shadow-md"}`} type="button">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium truncate pr-2">{tag.name}</span>
                              {selectedTags.includes(tag.ID) ? <span className="text-lg">✨</span> : <span className="text-lg group-hover:scale-110 transition-transform">🏷️</span>}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedTags.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{t("selected_tags_label")}</p>
                      <div className="flex flex-wrap gap-1">
                        {selectedTags.map((tagId) => {
                          const tag = tags.find((t) => t.ID === tagId);
                          return tag ? (
                            <span key={tagId} className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full text-xs font-medium">
                              {tag.name}
                              <button onClick={(e) => { e.stopPropagation(); handleTagToggle(tagId); }} className="hover:bg-blue-200 dark:hover:bg-blue-700 rounded-full p-0.5" type="button">×</button>
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchArticles;
