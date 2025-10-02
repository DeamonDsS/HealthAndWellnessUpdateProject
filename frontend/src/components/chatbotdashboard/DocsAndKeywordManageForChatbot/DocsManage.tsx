import React, { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Upload,
  Search,
  Loader2,
  X,
  AlertCircle,
  TrashIcon as DeleteIcon,
  Tag as TagIcon,
  ChevronDown,
  BarChart3,
  TrendingUp,
  Activity,
  Grid3X3,
  List,
  Menu,
  ArrowUpRight,
  Database,
  Blend,
} from "lucide-react";
import { useTranslation } from "react-i18next";

// --- Component และ Service ที่สร้างไว้แล้ว ---
import { ConfirmationModal } from "../Modal/ConfirmationModal";
import { IDocument } from "../../../interface/chatbot/IDocumentManagement";
import {
  getDocuments,
  uploadDocument,
  deleteDocument,
  getDocumentCategories,
} from "../../../services/chatbot/DocumentManagementService";
import { toast } from "sonner";

interface ICategory {
  value: string;
  label: string;
  color: string;
  description?: string;
}

// --- Main Component ---
const DocsManage: React.FC = () => {
  // 1. ประกาศ t และ state ทั้งหมดที่นี่
  const { t } = useTranslation(["docsManage"]);
  const [documents, setDocuments] = useState<IDocument[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [uploadCategory, setUploadCategory] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [currentTab, setCurrentTab] = useState<"documents" | "analytics">("documents");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [modalState, setModalState] = useState<{ isOpen: boolean; type: "delete" | "upload"; data?: IDocument; }>({ isOpen: false, type: "upload" });
  const [isDragActive, setIsDragActive] = useState(false);

  // 2. ย้าย Helper Components ทั้งหมดเข้ามาข้างใน
  const LoadingSpinner = ({ className = "w-5 h-5" }: { className?: string }) => (
    <Loader2 className={`${className} animate-spin`} />
  );

  const Tag = ({ text, color }: { text: string; color: string }) => (
    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${color}`}>
      {text}
    </span>
  );

  const DocumentStatus = ({ status }: { status: IDocument["status"] }) => {
    const statusMap = {
      active: { text: t("status_active"), color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
      inactive: { text: t("status_inactive"), color: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300" },
      processing: { text: t("status_processing"), color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 animate-pulse" },
    };
    const currentStatus = statusMap[status] || statusMap.inactive;
    return <Tag text={currentStatus.text} color={currentStatus.color} />;
  };

  const CategorySelector = ({ value, onChange, categories, showDescription = false }: { value: string; onChange: (value: string) => void; categories: ICategory[]; showDescription?: boolean; }) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectedCategory = categories.find((cat) => cat.value === value) || categories[0];
    if (!selectedCategory) {
      return <div className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm text-gray-500">{t('category_not_found')}</div>;
    }
    return (
      <div className="relative">
        <button type="button" onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-between px-3 py-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg text-sm hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all">
          <span className="flex items-center gap-2 truncate"><div className={`w-3 h-3 rounded-full ${selectedCategory.color.split(" ")[0]}`} /><span className="truncate">{selectedCategory.label}</span></span>
          <ChevronDown className={`w-4 h-4 transition-transform flex-shrink-0 ${isOpen ? "rotate-180" : ""}`} />
        </button>
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto z-20">
            {categories.map((category) => (
              <button key={category.value} type="button" onClick={() => { onChange(category.value); setIsOpen(false); }} className="w-full text-left px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-600 flex items-start gap-2 text-sm transition-colors">
                <div className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${category.color.split(" ")[0]}`} />
                <div className="min-w-0">
                  <div className="font-medium truncate">{category.label}</div>
                  {showDescription && category.description && <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{category.description}</div>}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // --- Helper Functions ---
  const getCategoryColor = (categoryName: string): string => {
    if (categoryName === "ข้อมูลทั่วไป") return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
    if (categoryName === "สถานการณ์ฉุกเฉิน") return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
    return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
  };

  const formatDocumentName = (name: string): string => {
    try {
      if (name.startsWith("http" )) { const url = new URL(name); const pathParts = url.pathname.split("/").filter((p) => p); return decodeURIComponent(pathParts.pop() || url.hostname); }
      const pathParts = name.replace(/\\/g, "/").split("/"); return pathParts.pop() || name;
    } catch (e) { return name; }
  };

  const formatBytes = (bytes: number, decimals = 1) => {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024; const dm = decimals < 0 ? 0 : decimals; const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // --- Data Fetching and Handling Functions ---
  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    try {
      const categoryNames = await getDocumentCategories();
      const categoriesWithColors: ICategory[] = categoryNames.map((name) => ({
        value: name, label: name, color: getCategoryColor(name), description: t('category_default_desc', { name }),
      }));
      setCategories(categoriesWithColors);
      if (categoriesWithColors.length > 0 && !uploadCategory) {
        setUploadCategory(categoriesWithColors[0].value);
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err);
      setCategories([]);
      setError(t('error_fetch_categories'));
    } finally {
      setCategoriesLoading(false);
    }
  }, [t, uploadCategory]);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedDocs = await getDocuments();
      setDocuments(fetchedDocs);
    } catch (err) {
      setError(t('error_fetch_docs'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { if (!categoriesLoading) { fetchDocuments(); } }, [fetchDocuments, categoriesLoading]);

  const handleDragEvents = {
    onDragEnter: (e: React.DragEvent) => { e.preventDefault(); setIsDragActive(true); },
    onDragLeave: (e: React.DragEvent) => { e.preventDefault(); if (!e.currentTarget.contains(e.relatedTarget as Node)) { setIsDragActive(false); } },
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setIsDragActive(false); const files = Array.from(e.dataTransfer.files); setFilesToUpload((prev) => [...prev, ...files]); },
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files) { const files = Array.from(e.target.files); setFilesToUpload((prev) => [...prev, ...files]); } };

  const getCategoryInfo = (categoryValue: string) => {
    const foundCategory = categories.find((cat) => cat.value === categoryValue);
    if (foundCategory) return foundCategory;
    return { value: categoryValue, label: categoryValue, color: getCategoryColor(categoryValue), description: t('category_default_desc', { name: categoryValue }) };
  };

  const handleUpload = async () => {
    if (filesToUpload.length === 0) return;
    setIsUploading(true);
    setModalState({ isOpen: false, type: "upload" });
    const fileCount = filesToUpload.length;
    const categoryLabel = getCategoryInfo(uploadCategory).label;
    const toastId = toast.loading(t('toast_uploading', { count: fileCount, category: categoryLabel }));
    const optimisticDocs: IDocument[] = filesToUpload.map((file, index) => ({ id: `temp-${file.name}-${Date.now()}-${index}`, name: file.name, type: file.name.split(".").pop()?.toUpperCase() || "FILE", size: file.size, category: uploadCategory, lastModified: new Date().toISOString(), status: "processing" }));
    setDocuments((prev) => [...optimisticDocs, ...prev]);
    setFilesToUpload([]);
    try {
      const uploadPromises = filesToUpload.map(file => uploadDocument(file, uploadCategory).catch(err => ({ status: 'rejected', reason: err, fileName: file.name })));
      const results = await Promise.allSettled(uploadPromises);
      const failedUploads = results.filter(res => res.status === 'rejected');
      await fetchDocuments();
      if (failedUploads.length > 0) {
        toast.error(t('toast_upload_failed', { failedCount: failedUploads.length, totalCount: fileCount }), { id: toastId, description: t('toast_upload_failed_desc') });
      } else {
        toast.success(t('toast_upload_success', { count: fileCount }), { id: toastId, description: t('toast_upload_success_desc', { category: categoryLabel }) });
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(t('toast_upload_error'), { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteClick = (doc: IDocument) => { setModalState({ isOpen: true, type: "delete", data: doc }); };
  const performDelete = async () => {
    if (!modalState.data) return;
    const docName = formatDocumentName(modalState.data.name);
    const toastId = toast.loading(t('toast_deleting', { docName }));
    setIsUploading(true);
    try {
      await deleteDocument(modalState.data.name);
      await fetchDocuments();
      toast.success(t('toast_delete_success', { docName }), { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error(t('toast_delete_failed', { docName }), { id: toastId, description: t('toast_delete_failed_desc') });
    } finally {
      setIsUploading(false);
      setModalState({ isOpen: false, type: "delete" });
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = formatDocumentName(doc.name).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategoryFilter === "all" || doc.category === selectedCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categoryStats = categories.map((category) => ({ ...category, count: documents.filter((doc) => doc.category === category.value).length }));
  const totalSize = documents.reduce((sum, doc) => sum + doc.size, 0);
  const activeDocuments = documents.filter((doc) => doc.status === "active").length;

  const DocumentCard = ({ doc }: { doc: IDocument }) => {
    const categoryInfo = getCategoryInfo(doc.category);
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-8 h-8 text-blue-500 flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate" title={doc.name}>{formatDocumentName(doc.name)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{doc.type}</p>
            </div>
          </div>
          <DocumentStatus status={doc.status} />
        </div>
        <div className="space-y-2 mb-4">
          <Tag text={categoryInfo.label} color={categoryInfo.color} />
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span>{formatBytes(doc.size)}</span>
            <span>{new Date(doc.lastModified).toLocaleDateString("th-TH")}</span>
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <button onClick={() => handleDeleteClick(doc)} className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-500 transition-colors" title={t('delete_tooltip')}><DeleteIcon className="w-4 h-4" /></button>
        </div>
      </div>
    );
  };

  return (
    <>
      <ConfirmationModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ isOpen: false, type: "upload" })}
        onConfirm={modalState.type === "delete" ? performDelete : handleUpload}
        isLoading={isUploading}
        title={modalState.type === "delete" ? t('delete_doc_title') : t('upload_confirm_title')}
        confirmText={modalState.type === "delete" ? t('delete_button') : t('upload_button')}
        confirmButtonClass={modalState.type === "delete" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}
      >
        {modalState.type === "delete" ? (
          <p className="text-gray-700 dark:text-gray-300" dangerouslySetInnerHTML={{ __html: t('delete_confirm_message', { docName: `<strong>${formatDocumentName(modalState.data?.name || "")}</strong>` }) }} />
        ) : (
          <div className="space-y-3">
            <p className="text-gray-700 dark:text-gray-300" dangerouslySetInnerHTML={{ __html: t('upload_confirm_message', { count: `<strong>${filesToUpload.length}</strong>`, category: `<strong>${getCategoryInfo(uploadCategory).label}</strong>` }) }} />
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-700 dark:text-blue-300"><strong>{t('category_label')}</strong> {getCategoryInfo(uploadCategory).description}</p>
            </div>
          </div>
        )}
      </ConfirmationModal>

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky p-6">
          <div className="px-4 lg:px-6">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">{t('header_title')}</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 hidden sm:block">{t('header_description')}</p>
                </div>
              </div>
              <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}><Menu className="w-5 h-5" /></button>
              <div className="hidden lg:flex items-center gap-4">
                <nav className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                  <button onClick={() => setCurrentTab("documents")} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${currentTab === "documents" ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"}`}><FileText className="w-4 h-4" />{t('tab_documents')}</button>
                  <button onClick={() => setCurrentTab("analytics")} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${currentTab === "analytics" ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"}`}><BarChart3 className="w-4 h-4" />{t('tab_analytics')}</button>
                </nav>
              </div>
            </div>
            {isMobileMenuOpen && (
              <div className="lg:hidden border-t border-gray-200 dark:border-gray-700 py-3">
                <nav className="flex space-x-1">
                  <button onClick={() => { setCurrentTab("documents"); setIsMobileMenuOpen(false); }} className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${currentTab === "documents" ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"}`}><FileText className="w-4 h-4" />{t('tab_documents')}</button>
                  <button onClick={() => { setCurrentTab("analytics"); setIsMobileMenuOpen(false); }} className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${currentTab === "analytics" ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"}`}><BarChart3 className="w-4 h-4" />{t('tab_analytics')}</button>
                </nav>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 lg:p-6">
          {currentTab === "analytics" ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 sm:p-6 border border-blue-200 dark:border-blue-700">
                  <div className="flex items-center justify-between"><div><h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">{t('total_documents')}</h3><p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{documents.length}</p></div><div className="p-3 rounded-lg bg-blue-500 text-white"><FileText className="w-6 h-6" /></div></div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-xl p-4 sm:p-6 border border-green-200 dark:border-green-700">
                  <div className="flex items-center justify-between"><div><h3 className="text-lg font-semibold text-green-900 dark:text-green-100">{t('active_documents')}</h3><p className="text-3xl font-bold text-green-600 dark:text-green-400">{activeDocuments}</p></div><div className="p-3 rounded-lg bg-green-500 text-white"><Activity className="w-6 h-6" /></div></div>
                </div>
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-4 sm:p-6 border border-purple-200 dark:border-purple-700">
                  <div className="flex items-center justify-between"><div><h3 className="text-lg font-semibold text-purple-900 dark:text-purple-100">{t('total_size')}</h3><p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{formatBytes(totalSize)}</p></div><div className="p-3 rounded-lg bg-purple-500 text-white"><Database className="w-6 h-6" /></div></div>
                </div>
                <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-xl p-4 sm:p-6 border border-orange-200 dark:border-orange-700">
                  <div className="flex items-center justify-between"><div><h3 className="text-lg font-semibold text-orange-900 dark:text-orange-100">{t('categories')}</h3><p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{categories.length}</p></div><div className="p-3 rounded-lg bg-orange-500 text-white"><TagIcon className="w-6 h-6" /></div></div>
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2"><BarChart3 className="w-5 h-5" />{t('category_distribution')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {categoryStats.sort((a, b) => b.count - a.count).map((category) => (
                    <div key={category.value} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-4 h-4 rounded-full ${category.color.split(" ")[0]} flex-shrink-0`} />
                        <div className="min-w-0"><p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{category.label}</p><p className="text-xs text-gray-500 dark:text-gray-400">{category.count} {t('documents_unit')}</p></div>
                      </div>
                      <div className="text-lg font-bold text-gray-900 dark:text-gray-100">{category.count}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2"><TrendingUp className="w-5 h-5" />{t('recent_activity')}</h3>
                <div className="space-y-4">
                  {documents.slice(0, 5).map((doc) => {
                    const categoryInfo = getCategoryInfo(doc.category);
                    return (
                      <div key={doc.id} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <FileText className="w-8 h-8 text-blue-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{formatDocumentName(doc.name)}</p>
                          <div className="flex items-center gap-2 mt-1"><Tag text={categoryInfo.label} color={categoryInfo.color} /><span className="text-xs text-gray-500 dark:text-gray-400">{formatBytes(doc.size)}</span></div>
                        </div>
                        <div className="text-right"><DocumentStatus status={doc.status} /><p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{new Date(doc.lastModified).toLocaleDateString("th-TH")}</p></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2"><Upload className="w-5 h-5" />{t('upload_new_doc')}</h3>
                {categoriesLoading ? (
                  <div className="flex justify-center py-8"><LoadingSpinner className="w-6 h-6" /><span className="ml-2 text-gray-600 dark:text-gray-400">{t('loading_categories')}</span></div>
                ) : (
                  <>
                    <div {...handleDragEvents} className={`border-2 border-dashed rounded-xl p-6 md:p-8 text-center cursor-pointer transition-all ${isDragActive ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 scale-102" : "border-gray-300 dark:border-gray-600 hover:border-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700/50"}`} onClick={() => document.getElementById("file-input")?.click()}>
                      <input id="file-input" type="file" multiple accept=".pdf,.docx,.txt,.doc,.csv" onChange={handleFileSelect} className="hidden" />
                      <Upload className="w-10 h-10 md:w-12 md:h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600 dark:text-gray-300 mb-2 font-medium">{t('dropzone_prompt')}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{t('dropzone_supported_formats')}</p>
                    </div>
                    {filesToUpload.length > 0 && (
                      <div className="mt-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-sm flex items-center gap-2"><TagIcon className="w-4 h-4" />{t('files_to_upload')} ({filesToUpload.length})</h4>
                          <button onClick={() => setFilesToUpload([])} className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">{t('clear_all')}</button>
                        </div>
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                          {filesToUpload.map((file, index) => (
                            <div key={index} className="flex items-center justify-between bg-gray-100 dark:bg-gray-700 p-3 rounded-lg text-sm">
                              <div className="flex items-center gap-3 min-w-0">
                                <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                                <div className="min-w-0">
                                  <span className="font-medium truncate block">{file.name}</span>
                                  <span className="text-gray-500 text-xs">{formatBytes(file.size)}</span>
                                </div>
                              </div>
                              <button onClick={() => setFilesToUpload((files) => files.filter((_, i) => i !== index))} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md flex-shrink-0 ml-2">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-col md:flex-row gap-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                          <div className="flex-1">
                            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">{t('select_category')}</label>
                            <CategorySelector value={uploadCategory} onChange={setUploadCategory} categories={categories} showDescription={true} />
                          </div>
                          <div className="md:w-auto">
                            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300 md:invisible">&nbsp;</label>
                            <button onClick={() => setModalState({ isOpen: true, type: "upload" })} disabled={isUploading || categories.length === 0} className="w-full md:w-auto px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium transition-colors">
                              {isUploading ? <LoadingSpinner /> : <Upload className="w-4 h-4" />}
                              {t('upload_files_button', { count: filesToUpload.length })}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 md:px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2"><FileText className="w-5 h-5" />{t('library_title')} ({filteredDocuments.length})</h3>
                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                      <div className="relative flex-1 lg:flex-initial">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" placeholder={t('search_placeholder')} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900/50 rounded-lg text-sm w-full lg:w-64 focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-all" />
                      </div>
                      <select value={selectedCategoryFilter} onChange={(e) => setSelectedCategoryFilter(e.target.value)} className="px-3 py-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900/50 rounded-lg text-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-all">
                        <option value="all">{t('all_categories')}</option>
                        {categories.map((category) => {
                          const count = categoryStats.find((c) => c.value === category.value)?.count || 0;
                          return <option key={category.value} value={category.value}>{category.label} ({count})</option>;
                        })}
                      </select>
                      <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                        <button onClick={() => setViewMode("list")} className={`p-2 rounded-md transition-colors ${viewMode === "list" ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}><List className="w-4 h-4" /></button>
                        <button onClick={() => setViewMode("grid")} className={`p-2 rounded-md transition-colors ${viewMode === "grid" ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}><Grid3X3 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
                {error && (
                  <div className="p-4 bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-300 flex items-center gap-2"><AlertCircle className="w-5 h-5 flex-shrink-0" />{error}</div>
                )}
                {viewMode === "grid" ? (
                  <div className="p-4 md:p-6">
                    {loading ? (
                      <div className="flex justify-center py-12"><LoadingSpinner className="w-8 h-8" /></div>
                    ) : filteredDocuments.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                        <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                        <p className="text-lg font-medium mb-2">{t('no_docs_found')}</p>
                        <p className="text-sm">{searchTerm || selectedCategoryFilter !== "all" ? t('no_docs_filtered') : t('no_docs_initial')}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredDocuments.map((doc) => (<DocumentCard key={doc.id} doc={doc} />))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-800/50">
                        <tr>
                          <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('doc_header')}</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">{t('category_header')}</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">{t('size_header')}</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell">{t('last_modified_header')}</th>
                          <th className="px-4 md:px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('status_header')}</th>
                          <th className="px-4 md:px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('actions_header')}</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {loading ? (
                          <tr><td colSpan={6} className="text-center py-12"><LoadingSpinner className="w-8 h-8 mx-auto" /></td></tr>
                        ) : filteredDocuments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                              <div className="space-y-2">
                                <FileText className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600" />
                                <p className="font-medium">{t('no_docs_found')}</p>
                                <p className="text-sm">{searchTerm || selectedCategoryFilter !== "all" ? t('no_docs_filtered') : t('no_docs_initial')}</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredDocuments.map((doc) => {
                            const categoryInfo = getCategoryInfo(doc.category);
                            return (
                              <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                <td className="px-4 md:px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <FileText className="w-5 h-5 md:w-6 md:h-6 text-blue-500 flex-shrink-0" />
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate" title={doc.name}>{formatDocumentName(doc.name)}</p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">{doc.type}</p>
                                      <div className="sm:hidden mt-1"><Tag text={categoryInfo.label} color={categoryInfo.color} /></div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 md:px-6 py-4 hidden sm:table-cell"><Tag text={categoryInfo.label} color={categoryInfo.color} /></td>
                                <td className="px-4 md:px-6 py-4 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">{formatBytes(doc.size)}</td>
                                <td className="px-4 md:px-6 py-4 text-sm text-gray-500 dark:text-gray-400 hidden lg:table-cell">{doc.lastModified !== "N/A" ? new Date(doc.lastModified).toLocaleDateString("th-TH") : "N/A"}</td>
                                <td className="px-4 md:px-6 py-4 text-center"><DocumentStatus status={doc.status} /></td>
                                <td className="px-4 md:px-6 py-4">
                                  <div className="flex items-center justify-center space-x-1">
                                    <button onClick={() => handleDeleteClick(doc)} className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-500 transition-colors" title={t('delete_tooltip')}><DeleteIcon className="w-4 h-4" /></button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default DocsManage;