import React, { useState, useEffect, useCallback } from 'react';
import {
  Hash,
  Plus,
  Search,
  Edit,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  Save,
  Tag,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Layers,
  MessageSquare
} from 'lucide-react';
import { useTranslation } from "react-i18next";

// Import interfaces and services
import { IKeyword, IKeywordPayload } from '../../../interface/chatbot/IKeywordManagement';
import { ICategory } from '../../../interface/chatbot/ICategory';
import { getKeywords, createKeyword, updateKeyword, deleteKeyword } from '../../../services/chatbot/KeywordManagementService';
import { getCategories } from '../../../services/chatbot/ChatbotCategoryService';
import { toast } from "sonner";
import { ConfirmationModal } from "../Modal/ConfirmationModal";

// Helper Components
const LoadingSpinner = ({ className = "w-5 h-5" }: { className?: string }) => (
  <Loader2 className={`${className} animate-spin`} />
);

const KeywordCategoryTag = ({ text, icon }: { text: string; icon?: React.ReactNode }) => (
  <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 transition-all duration-200">
    {icon || <Tag className="w-3 h-3 mr-1.5" />}
    {text}
  </span>
);

// Form Validation Types
interface FormValidation {
  isValid: boolean;
  errors: string[];
}

// Main Component
const KeywordManagement: React.FC = () => {
  const { t } = useTranslation("keyword");
  const [keywords, setKeywords] = useState<IKeyword[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'keyword' | 'updatedAt' | 'category'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Form states
  const [showForm, setShowForm] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState<IKeyword | null>(null);
  const [formData, setFormData] = useState<IKeywordPayload>({
    keyword: '',
    response: '',
    categorykeywordId: 0
  });

  // Form validation state
  const [formValidation, setFormValidation] = useState<FormValidation>({ 
    isValid: true, 
    errors: [] 
  });

  // Modal states
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    keyword?: IKeyword;
  }>({ isOpen: false });

  const [saveModal, setSaveModal] = useState<{
    isOpen: boolean;
  }>({ isOpen: false });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form validation function
  const validateForm = useCallback(() => {
    const errors: string[] = [];
    const trimmedKeyword = formData.keyword.trim();
    if (!trimmedKeyword) errors.push(t("validation_keyword_required"));
    else if (trimmedKeyword.length < 2) errors.push(t("validation_keyword_min_length"));
    else if (trimmedKeyword.length > 255) errors.push(t("validation_keyword_max_length"));
    
    const trimmedResponse = formData.response.trim();
    if (!trimmedResponse) errors.push(t("validation_response_required"));
    else if (trimmedResponse.length < 2) errors.push(t("validation_response_min_length"));
    else if (trimmedResponse.length > 5000) errors.push(t("validation_response_max_length"));
    
    if (!formData.categorykeywordId || formData.categorykeywordId === 0) errors.push(t("validation_category_required"));
    else if (!categories.some(cat => cat.ID === formData.categorykeywordId)) errors.push(t("validation_category_exists"));
    
    const isDuplicate = keywords.some(k => 
      k.keyword && trimmedKeyword && 
      k.keyword.toLowerCase() === trimmedKeyword.toLowerCase() &&
      k.ID !== editingKeyword?.ID
    );
    if (isDuplicate) errors.push(t("validation_keyword_duplicate"));
    
    return errors;
  }, [formData, keywords, categories, editingKeyword, t]);

  // Real-time validation
  useEffect(() => {
    const errors = validateForm();
    setFormValidation({
      isValid: errors.length === 0,
      errors
    });
  }, [validateForm]);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    try {
      const fetchedCategories = await getCategories();
      setCategories(fetchedCategories);
      if (formData.categorykeywordId === 0 && fetchedCategories.length > 0) {
        setFormData(prev => ({ ...prev, categorykeywordId: fetchedCategories[0].ID }));
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
      toast.error(t('toast_error_load_categories'));
    } finally {
      setCategoriesLoading(false);
    }
  }, [formData.categorykeywordId, t]);

  const fetchKeywords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedKeywords = await getKeywords();
      setKeywords(fetchedKeywords);
    } catch (err) {
      console.error(err);
      setError(t('toast_error_load_keywords'));
      toast.error(t('toast_error_load_keywords'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchCategories();
    fetchKeywords();
  }, [fetchCategories, fetchKeywords]);

  // Get category name by ID
  const getCategoryNameById = (categoryId: number): string => {
    const category = categories.find(cat => cat.ID === categoryId);
    return category?.name || t('unknown_category');
  };

  // Handle submit (Create / Update)
  const handleSubmit = async () => {
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      validationErrors.forEach(error => toast.error(error));
      return;
    }

    setIsProcessing(true);
    try {
      const trimmedData = {
        keyword: formData.keyword.trim(),
        response: formData.response.trim(),
        categorykeywordId: formData.categorykeywordId
      };

      if (editingKeyword) {
        const updatedKeyword = await updateKeyword(editingKeyword.ID, trimmedData);
        setKeywords(prev => prev.map(k => k.ID === editingKeyword.ID ? updatedKeyword : k));
        toast.success(t("toast_success_keyword_updated"));
      } else {
        const newKeyword = await createKeyword(trimmedData);
        setKeywords(prev => [newKeyword, ...prev]);
        toast.success(t("toast_success_keyword_created"));
      }
      
      setSaveModal({ isOpen: false });
      resetForm();
      await fetchKeywords();
      
    } catch (err: any) {
      console.error(err);
      if (err.response?.status === 409) toast.error(t("toast_error_duplicate_keyword"));
      else if (err.response?.status === 422) toast.error(t("toast_error_invalid_data"));
      else if (err.response?.data?.message) toast.error(err.response.data.message);
      else toast.error(t("toast_error_generic_save"));
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle delete
  const handleDelete = (keyword: IKeyword) => {
    setDeleteModal({ isOpen: true, keyword });
  };

  const performDelete = async () => {
    if (!deleteModal.keyword) return;
    
    setIsProcessing(true);
    try {
      await deleteKeyword(deleteModal.keyword.ID);
      setKeywords(prev => prev.filter(k => k.ID !== deleteModal.keyword?.ID));
      toast.success(t("toast_success_keyword_deleted"));
      await fetchKeywords();
    } catch (err: any) {
      console.error(err);
      if (err.response?.data?.message) toast.error(err.response.data.message);
      else toast.error(t("toast_error_generic_delete"));
    } finally {
      setIsProcessing(false);
      setDeleteModal({ isOpen: false });
    }
  };

  const handleEditClick = (keyword: IKeyword) => {
    setEditingKeyword(keyword);
    setFormData({
      keyword: keyword.keyword,
      response: keyword.response,
      categorykeywordId: keyword.categorykeywordId || (categories.length > 0 ? categories[0].ID : 0)
    });
    setShowForm(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({ 
      keyword: '', 
      response: '', 
      categorykeywordId: categories.length > 0 ? categories[0].ID : 0 
    });
    setEditingKeyword(null);
    setShowForm(false);
  };

  // Handle form save button click
  const handleSaveClick = () => {
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      validationErrors.forEach(error => toast.error(error));
      return;
    }
    setSaveModal({ isOpen: true });
  };

  const getCategoryIcon = (categoryName: string) => {
    const lowerName = categoryName.toLowerCase();
    if (lowerName.includes('general')) return <Layers className="w-3 h-3" />;
    if (lowerName.includes('greeting') || lowerName.includes('hello')) return <MessageSquare className="w-3 h-3" />;
    if (lowerName.includes('business') || lowerName.includes('work')) return <Tag className="w-3 h-3" />;
    if (lowerName.includes('support') || lowerName.includes('help')) return <AlertCircle className="w-3 h-3" />;
    if (lowerName.includes('product') || lowerName.includes('service')) return <Hash className="w-3 h-3" />;
    if (lowerName.includes('emergency') || lowerName.includes('urgent')) return <AlertCircle className="w-3 h-3" />;
    return <Tag className="w-3 h-3" />;
  };

  // Filter and sort keywords
  const filtered = keywords
    .filter(keyword => {
      const categoryName = getCategoryNameById(keyword.categorykeywordId || 0);
      const matchesSearch = keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase()) ||
        keyword.response.toLowerCase().includes(searchTerm.toLowerCase()) ||
        categoryName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || categoryName === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      switch (sortBy) {
        case 'keyword':
          aVal = a.keyword.toLowerCase();
          bVal = b.keyword.toLowerCase();
          break;
        case 'category':
          aVal = getCategoryNameById(a.categorykeywordId || 0);
          bVal = getCategoryNameById(b.categorykeywordId || 0);
          break;
        case 'updatedAt':
        default:
          aVal = new Date(a.UpdatedAt).getTime();
          bVal = new Date(b.UpdatedAt).getTime();
          break;
      }
      return sortOrder === 'asc' ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
    });

  // Pagination logic
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filtered.slice(startIndex, endIndex);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, sortBy, sortOrder, selectedCategory]);

  const stats = {
    total: keywords.length,
    categories: categories.length,
    recent: keywords.filter(k => (Date.now() - new Date(k.UpdatedAt).getTime()) / (1000 * 60 * 60 * 24) <= 7).length
  };

  const availableCategories = ['All', ...Array.from(new Set(
    keywords.map(k => getCategoryNameById(k.categorykeywordId || 0))
      .filter(name => name !== t('unknown_category'))
  ))];

  return (
    <div className="p-4 lg:p-8 text-gray-900 dark:text-gray-100">
      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false })}
        onConfirm={performDelete}
        isLoading={isProcessing}
        title={t('delete_modal_title')}
        confirmText={t('delete_modal_confirm_text')}
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      >
        <p className="text-gray-700 dark:text-gray-300" dangerouslySetInnerHTML={{ __html: t('delete_modal_body', { keyword: deleteModal.keyword?.keyword }) }} />
      </ConfirmationModal>

      <ConfirmationModal
        isOpen={saveModal.isOpen}
        onClose={() => setSaveModal({ isOpen: false })}
        onConfirm={handleSubmit}
        isLoading={isProcessing}
        title={editingKeyword ? t('save_modal_update_title') : t('save_modal_create_title')}
        confirmText={editingKeyword ? t('save_modal_update_confirm_text') : t('save_modal_create_confirm_text')}
        confirmButtonClass="bg-blue-600 hover:bg-blue-700"
      >
        <div className="text-gray-700 dark:text-gray-300">
          <p className="mb-3">
            {editingKeyword
              ? t('save_modal_updating_body', { keyword: editingKeyword.keyword })
              : t('save_modal_creating_body')}
          </p>
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-sm">
            <p><strong>{t('save_modal_keyword_label')}</strong> {formData.keyword.trim()}</p>
            <p><strong>{t('save_modal_category_label')}</strong> {getCategoryNameById(formData.categorykeywordId)}</p>
            <p><strong>{t('save_modal_response_label')}</strong> {formData.response.length > 100 ? formData.response.substring(0, 100) + '...' : formData.response.trim()}</p>
          </div>
        </div>
      </ConfirmationModal>

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            {t('header_title')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t('header_description')}
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          disabled={categoriesLoading}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl flex items-center gap-2 hover:opacity-90 transition disabled:opacity-50"
        >
          {showForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showForm ? t('cancel_add') : t('add_keyword')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 sm:p-6 border border-blue-200 dark:border-blue-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300">{t('total_keywords')}</h3>
              <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.total}</p>
            </div>
            <Hash className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl p-4 sm:p-6 border border-indigo-200 dark:border-indigo-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-indigo-700 dark:text-indigo-300">{t('categories')}</h3>
              <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100">{stats.categories}</p>
            </div>
            <Layers className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-800/50 px-2 py-1 rounded-full mt-2 inline-block">
            {filtered.length} {t('showing')}
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl p-4 sm:p-6 border border-emerald-200 dark:border-emerald-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{t('recent_updates')}</h3>
              <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">{stats.recent}</p>
            </div>
            <Calendar className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 mb-6 shadow-md border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold mb-4">
            {editingKeyword ? t('edit_keyword_title') : t('new_keyword_title')}
          </h2>
          
          {categoriesLoading && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2">
                <LoadingSpinner className="w-4 h-4" />
                <span className="text-sm text-blue-700 dark:text-blue-300">{t('loading_categories')}</span>
              </div>
            </div>
          )}
          
          {!categoriesLoading && categories.length === 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span className="text-sm text-amber-700 dark:text-amber-300">{t('no_categories_available')}</span>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('keyword_label')} <span className="text-red-500">*</span>
              </label>
                <input
                type="text"
                placeholder={t('keyword_placeholder')}
                value={formData.keyword}
                onChange={(e) => setFormData(prev => ({ ...prev, keyword: e.target.value }))}
                className={`w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
                  formData.keyword.length > 255 ? 'border-red-500 focus:ring-red-500' : ''
                }`}
                maxLength={255}
              />
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {!formData.keyword.trim() && t('required_field')}
                  {formData.keyword.trim() && formData.keyword.trim().length < 2 && t('min_2_chars')}
                </span>
                <span className={`${
                  formData.keyword.length > 255 
                    ? 'text-red-500' 
                    : formData.keyword.length > 200 
                      ? 'text-yellow-500' 
                      : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {formData.keyword.length}/255
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('category_label')} <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.categorykeywordId}
                onChange={(e) => setFormData(prev => ({ ...prev, categorykeywordId: parseInt(e.target.value) }))}
                className="w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
                disabled={categoriesLoading || categories.length === 0}
              >
                {categoriesLoading ? (
                  <option value={0}>{t('loading_categories')}</option>
                ) : categories.length === 0 ? (
                  <option value={0}>{t('no_categories_option')}</option>
                ) : (
                  <>
                    <option value={0}>{t('select_category_placeholder')}</option>
                    {categories.map(category => (
                      <option key={category.ID} value={category.ID}>
                        {category.name}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
            
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('response_label')} <span className="text-red-500">*</span>
              </label>
              <textarea
                placeholder={t('response_placeholder')}
                value={formData.response}
                onChange={(e) => setFormData(prev => ({ ...prev, response: e.target.value }))}
                rows={4}
                className={`w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none resize-vertical transition-colors ${
                  formData.response.length > 5000 ? 'border-red-500 focus:ring-red-500' : ''
                }`}
                maxLength={5000}
              />
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {!formData.response.trim() && t('required_field')}
                  {formData.response.trim() && formData.response.trim().length < 2 && t('min_2_chars')}
                </span>
                <span className={`${
                  formData.response.length > 5000 
                    ? 'text-red-500' 
                    : formData.response.length > 4500 
                      ? 'text-yellow-500' 
                      : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {formData.response.length}/5000
                </span>
              </div>
            </div>

            {!formValidation.isValid && formValidation.errors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <div className="flex items-start">
                  <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium text-red-800 dark:text-red-300 mb-1">
                      {t('validation_fix_issues')}
                    </p>
                    <ul className="text-red-700 dark:text-red-400 space-y-1">
                      {formValidation.errors.map((error, index) => (
                        <li key={index}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
              <button
                onClick={resetForm}
                disabled={isProcessing}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition disabled:opacity-50"
              >
                {t('form_cancel')}
              </button>
              <button
                onClick={handleSaveClick}
                disabled={isProcessing || !formValidation.isValid || !formData.keyword.trim() || !formData.response.trim()}
                className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed ${
                  formValidation.isValid && formData.keyword.trim() && formData.response.trim()
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-gray-400 dark:bg-gray-600'
                }`}
              >
                {isProcessing ? <LoadingSpinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {t('save_keyword_button')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-4 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={t('search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-lg w-full bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {availableCategories.map(category => (
              <option key={category} value={category}>{category === 'All' ? t('all_categories') : category}</option>
            ))}
          </select>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">
                  <button onClick={() => { setSortBy("keyword"); setSortOrder(sortOrder === "asc" ? "desc" : "asc"); }} className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {t('table_header_keyword')}
                    {sortBy === "keyword" && (sortOrder === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                  </button>
                </th>
                <th className="px-4 py-3">{t('table_header_response')}</th>
                <th className="px-4 py-3 text-left font-semibold">
                  <button onClick={() => { setSortBy("category"); setSortOrder(sortOrder === "asc" ? "desc" : "asc"); }} className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {t('table_header_category')}
                    {sortBy === "category" && (sortOrder === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-semibold">
                  <button onClick={() => { setSortBy("updatedAt"); setSortOrder(sortOrder === "asc" ? "desc" : "asc"); }} className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {t('table_header_last_updated')}
                    {sortBy === "updatedAt" && (sortOrder === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                  </button>
                </th>
                <th className="px-4 py-3 text-center">{t('table_header_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <LoadingSpinner className="w-8 h-8" />
                      <p className="text-gray-500 dark:text-gray-400">{t('loading_keywords')}</p>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <AlertCircle className="w-8 h-8 text-red-500" />
                      <p className="text-red-600 dark:text-red-400">{error}</p>
                      <button onClick={fetchKeywords} className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                        {t('try_again')}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Search className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                      <p className="text-gray-500 dark:text-gray-400">
                        {searchTerm ? t('no_keywords_found_search', { searchTerm }) : t('no_keywords_found')}
                      </p>
                      {!searchTerm && (
                        <button onClick={() => setShowForm(true)} className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                          {t('add_first_keyword')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((keyword) => {
                  const categoryName = getCategoryNameById(keyword.categorykeywordId || 0);
                  return (
                    <tr key={keyword.ID} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                      <td className="px-4 py-3"><div className="font-medium text-gray-900 dark:text-gray-100">{keyword.keyword}</div></td>
                      <td className="px-4 py-3 max-w-xs"><div className="text-gray-600 dark:text-gray-400 truncate" title={keyword.response}>{keyword.response}</div></td>
                      <td className="px-4 py-3"><KeywordCategoryTag text={categoryName} icon={getCategoryIcon(categoryName)} /></td>
                      <td className="px-4 py-3"><div className="text-gray-600 dark:text-gray-400">{keyword.UpdatedAt ? new Date(keyword.UpdatedAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }) : "-"}</div></td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button onClick={() => handleEditClick(keyword)} className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 transition" title={t('edit_tooltip')}><Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(keyword)} className="p-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition" title={t('delete_tooltip')}><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden">
          {loading ? (
            <div className="py-12 text-center"><div className="flex flex-col items-center gap-3"><LoadingSpinner className="w-8 h-8" /><p className="text-gray-500 dark:text-gray-400">{t('loading_keywords')}</p></div></div>
          ) : error ? (
            <div className="py-12 text-center"><div className="flex flex-col items-center gap-3"><AlertCircle className="w-8 h-8 text-red-500" /><p className="text-red-600 dark:text-red-400">{error}</p><button onClick={fetchKeywords} className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">{t('try_again')}</button></div></div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center"><div className="flex flex-col items-center gap-3"><Search className="w-8 h-8 text-gray-300 dark:text-gray-600" /><p className="text-gray-500 dark:text-gray-400">{searchTerm ? t('no_keywords_found_search', { searchTerm }) : t('no_keywords_found')}</p>{!searchTerm && (<button onClick={() => setShowForm(true)} className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">{t('add_first_keyword')}</button>)}</div></div>
          ) : (
            <div className="p-4 space-y-4">
              {currentItems.map((keyword) => {
                const categoryName = getCategoryNameById(keyword.categorykeywordId || 0);
                return (
                  <div key={keyword.ID} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1 min-w-0"><h3 className="font-semibold text-gray-900 dark:text-white text-lg truncate">{keyword.keyword}</h3><KeywordCategoryTag text={categoryName} icon={getCategoryIcon(categoryName)} /></div>
                      <div className="flex space-x-2 ml-4">
                        <button onClick={() => handleEditClick(keyword)} className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 transition" title={t('edit_tooltip')}><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(keyword)} className="p-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition" title={t('delete_tooltip')}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div><span className="text-gray-500 dark:text-gray-400 font-medium">{t('mobile_response_label')}</span><p className="text-gray-700 dark:text-gray-300 mt-1">{keyword.response}</p></div>
                      <div><span className="text-gray-500 dark:text-gray-400 font-medium">{t('mobile_last_updated_label')}</span><p className="text-gray-700 dark:text-gray-300 mt-1">{keyword.UpdatedAt ? new Date(keyword.UpdatedAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }) : t('unknown_date')}</p></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        {totalPages > 1 && (
          <div className="px-3 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 text-center sm:text-left">
                {t('pagination_showing')} <span className="font-semibold">{startIndex + 1}</span> {t('pagination_to')}{" "}
                <span className="font-semibold">{Math.min(endIndex, filtered.length)}</span> {t('pagination_of')}{" "}
                <span className="font-semibold">{filtered.length}</span> {t('pagination_results')}
              </div>
              
              <div className="sm:hidden flex items-center justify-center gap-2">
                <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="flex items-center px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"><ChevronLeft className="w-3 h-3" /></button>
                <span className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">{currentPage} {t('pagination_of')} {totalPages}</span>
                <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="flex items-center px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"><ChevronRight className="w-3 h-3" /></button>
              </div>
              
              <div className="hidden sm:flex items-center space-x-1">
                <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="flex items-center px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"><ChevronLeft className="w-4 h-4 mr-1" />{t('pagination_previous')}</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;
                  return (<button key={pageNum} onClick={() => setCurrentPage(pageNum)} className={`px-3 py-2 text-sm rounded-lg transition ${currentPage === pageNum ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"}`}>{pageNum}</button>);
                })}
                <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="flex items-center px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition">{t('pagination_next')}<ChevronRight className="w-4 h-4 ml-1" /></button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KeywordManagement;
