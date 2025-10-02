import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  Save,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  ICategory,
  ICategoryPayload,
} from "../../../interface/chatbot/ICategory";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../../services/chatbot/ChatbotCategoryService";
import { toast } from "sonner";
import { ConfirmationModal } from "../Modal/ConfirmationModal";

// Loading Spinner Component
const LoadingSpinner = ({ className = "w-5 h-5" }: { className?: string }) => (
  <Loader2 className={`${className} animate-spin`} />
);

// Form Validation Types
interface FormValidation {
  isValid: boolean;
  errors: string[];
}

const CategoryManagement: React.FC = () => {
  const { t } = useTranslation("categoryManage");
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "updatedAt">("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ICategory | null>(
    null
  );
  const [formData, setFormData] = useState<ICategoryPayload>({
    name: "",
    description: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const [formValidation, setFormValidation] = useState<FormValidation>({
    isValid: true,
    errors: [],
  });

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    category?: ICategory;
  }>({ isOpen: false });

  const [saveModal, setSaveModal] = useState<{
    isOpen: boolean;
  }>({ isOpen: false });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const validateForm = useCallback(() => {
    const errors: string[] = [];
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      errors.push(t("validation_name_required"));
    } else if (trimmedName.length < 2) {
      errors.push(t("validation_name_min_length"));
    } else if (trimmedName.length > 100) {
      errors.push(t("validation_name_max_length"));
    }

    if (formData.description && formData.description.length > 255) {
      errors.push(t("validation_description_max_length"));
    }

    const isDuplicate = categories.some(
      (cat) =>
        cat.name &&
        trimmedName &&
        cat.name.toLowerCase() === trimmedName.toLowerCase() &&
        cat.ID !== editingCategory?.ID
    );

    if (isDuplicate) {
      errors.push(t("validation_name_duplicate"));
    }

    return errors;
  }, [formData, categories, editingCategory, t]);

  useEffect(() => {
    const errors = validateForm();
    setFormValidation({
      isValid: errors.length === 0,
      errors,
    });
  }, [validateForm]);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error(err);
      setError(t("toast_error_load_categories"));
      toast.error(t("toast_error_load_categories"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleSubmit = async () => {
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      validationErrors.forEach((error) => toast.error(error));
      return;
    }

    setIsProcessing(true);
    try {
      const trimmedData = {
        name: formData.name.trim(),
        description: (formData.description || "").trim() || "",
      };

      if (editingCategory) {
        const updated = await updateCategory(editingCategory.ID, trimmedData);
        setCategories((prev) =>
          prev.map((c) => (c.ID === editingCategory.ID ? updated : c))
        );
        toast.success(t("toast_success_category_updated"));
      } else {
        const created = await createCategory(trimmedData);
        setCategories((prev) => [created, ...prev]);
        toast.success(t("toast_success_category_created"));
      }

      setSaveModal({ isOpen: false });
      resetForm();
      await fetchCategories();
    } catch (err: any) {
      console.error(err);
      if (err.response?.status === 409) {
        toast.error(t("toast_error_duplicate_category"));
      } else if (err.response?.status === 422) {
        toast.error(t("toast_error_invalid_data"));
      } else if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      } else {
        toast.error(t("toast_error_generic_save"));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = (category: ICategory) => {
    setDeleteModal({ isOpen: true, category });
  };

  const performDelete = async () => {
    if (!deleteModal.category) return;
    setIsProcessing(true);
    try {
      await deleteCategory(deleteModal.category.ID);
      setCategories((prev) =>
        prev.filter((c) => c.ID !== deleteModal.category?.ID)
      );
      toast.success(t("toast_success_category_deleted"));
      await fetchCategories();
    } catch (err: any) {
      console.error(err);
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      } else {
        toast.error(t("toast_error_generic_delete"));
      }
    } finally {
      setIsProcessing(false);
      setDeleteModal({ isOpen: false });
    }
  };

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setEditingCategory(null);
    setShowForm(false);
  };

  const handleSaveClick = () => {
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      validationErrors.forEach((error) => toast.error(error));
      return;
    }
    setSaveModal({ isOpen: true });
  };

  const handleEditClick = (category: ICategory) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
    });
    setShowForm(true);
  };

  const filtered = categories
    .filter(
      (c) =>
        c &&
        c.name &&
        (c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (c.description &&
            c.description.toLowerCase().includes(searchTerm.toLowerCase())))
    )
    .sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      if (sortBy === "name") {
        aVal = (a.name || "").toLowerCase();
        bVal = (b.name || "").toLowerCase();
      } else {
        aVal = new Date(a.UpdatedAt || "").getTime() || 0;
        bVal = new Date(b.UpdatedAt || "").getTime() || 0;
      }
      return sortOrder === "asc"
        ? aVal > bVal
          ? 1
          : -1
        : aVal < bVal
        ? 1
        : -1;
    });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filtered.slice(startIndex, endIndex);

  const getSystemCategoryStyle = (categoryName: string) => {
    const isEmergency =
      categoryName?.includes("ฉุกเฉิน") ||
      categoryName?.toLowerCase().includes("emergency");

    if (isEmergency) {
      return {
        tagClass:
          "px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-700",
        protectedClass:
          "px-3 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-700",
        label: t("system_category_emergency"),
      };
    } else {
      return {
        tagClass:
          "px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-700",
        protectedClass:
          "px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-700",
        label: t("system_category_system"),
      };
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortBy, sortOrder]);

  return (
    <div className="p-4 lg:p-8 text-gray-900 dark:text-gray-100">
      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false })}
        onConfirm={performDelete}
        isLoading={isProcessing}
        title={t("delete_modal_title")}
        confirmText={t("delete_modal_confirm_text")}
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      >
        <p
          className="text-gray-700 dark:text-gray-300"
          dangerouslySetInnerHTML={{
            __html: t("delete_modal_body", {
              categoryName: deleteModal.category?.name,
            }),
          }}
        />
      </ConfirmationModal>

      <ConfirmationModal
        isOpen={saveModal.isOpen}
        onClose={() => setSaveModal({ isOpen: false })}
        onConfirm={handleSubmit}
        isLoading={isProcessing}
        title={
          editingCategory
            ? t("save_modal_update_title")
            : t("save_modal_create_title")
        }
        confirmText={
          editingCategory
            ? t("save_modal_update_confirm_text")
            : t("save_modal_create_confirm_text")
        }
        confirmButtonClass="bg-blue-600 hover:bg-blue-700"
      >
        <div className="text-gray-700 dark:text-gray-300">
          <p className="mb-3">
            {editingCategory
              ? t("save_modal_updating_body", {
                  categoryName: editingCategory.name,
                })
              : t("save_modal_creating_body")}
          </p>
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-sm">
            <p>
              <strong>{t("save_modal_name_label")}</strong>{" "}
              {formData.name.trim()}
            </p>
            {formData.description && formData.description.trim() && (
              <p>
                <strong>{t("save_modal_description_label")}</strong>{" "}
                {formData.description.trim()}
              </p>
            )}
          </div>
        </div>
      </ConfirmationModal>

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            {t("header_title")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {t("header_description")}
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl flex items-center gap-2 hover:opacity-90 transition"
        >
          {showForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showForm ? t("cancel_add") : t("add_category")}
        </button>
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 sm:p-6 mb-6 border border-blue-200 dark:border-blue-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">
              {t("total_categories")}
            </h3>
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {categories.length}
            </p>
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-800/50 px-3 py-1 rounded-full">
            {filtered.length} {t("showing")}
          </div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 mb-6 shadow-md border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold mb-4">
            {editingCategory
              ? t("edit_category_title")
              : t("new_category_title")}
          </h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t("category_name_label")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder={t("category_name_placeholder")}
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className={`w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
                  formData.name.length > 100
                    ? "border-red-500 focus:ring-red-500"
                    : ""
                }`}
                maxLength={100}
              />
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {!formData.name.trim() && t("required_field")}
                  {formData.name.trim() &&
                    formData.name.trim().length < 2 &&
                    t("min_2_chars")}
                </span>
                <span
                  className={`${
                    formData.name.length > 100
                      ? "text-red-500"
                      : formData.name.length > 80
                      ? "text-yellow-500"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {formData.name.length}/100
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t("description_label")}
              </label>
              <textarea
                placeholder={t("description_placeholder")}
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
                className={`w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none resize-vertical transition-colors ${
                  (formData.description || "").length > 255
                    ? "border-red-500 focus:ring-red-500"
                    : ""
                }`}
                maxLength={255}
              />
              <div className="text-xs text-right">
                <span
                  className={`${
                    (formData.description || "").length > 255
                      ? "text-red-500"
                      : (formData.description || "").length > 200
                      ? "text-yellow-500"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {(formData.description || "").length}/255
                </span>
              </div>
            </div>

            {!formValidation.isValid && formValidation.errors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <div className="flex items-start">
                  <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium text-red-800 dark:text-red-300 mb-1">
                      {t("validation_fix_issues")}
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
                {t("form_cancel")}
              </button>
              <button
                onClick={handleSaveClick}
                disabled={
                  isProcessing ||
                  !formValidation.isValid ||
                  !formData.name.trim()
                }
                className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed ${
                  formValidation.isValid && formData.name.trim()
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-gray-400 dark:bg-gray-600"
                }`}
              >
                {isProcessing ? (
                  <LoadingSpinner className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {t("save_category_button")}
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
              placeholder={t("search_placeholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-lg w-full bg-gray-50 dark:bg-gray-900 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">
                  <button
                    onClick={() => {
                      setSortBy("name");
                      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    }}
                    className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {t("table_header_name")}
                    {sortBy === "name" &&
                      (sortOrder === "asc" ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      ))}
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  {t("table_header_description")}
                </th>
                <th className="px-4 py-3 text-left font-semibold">
                  <button
                    onClick={() => {
                      setSortBy("updatedAt");
                      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    }}
                    className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {t("table_header_last_updated")}
                    {sortBy === "updatedAt" &&
                      (sortOrder === "asc" ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      ))}
                  </button>
                </th>
                <th className="px-4 py-3 text-center">
                  {t("table_header_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <LoadingSpinner className="w-8 h-8" />
                      <p className="text-gray-500 dark:text-gray-400">
                        {t("loading_categories")}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <AlertCircle className="w-8 h-8 text-red-500" />
                      <p className="text-red-600 dark:text-red-400">{error}</p>
                      <button
                        onClick={fetchCategories}
                        className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                      >
                        {t("try_again")}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Search className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                      <p className="text-gray-500 dark:text-gray-400">
                        {searchTerm
                          ? t("no_categories_found_search", { searchTerm })
                          : t("no_categories_found")}
                      </p>
                      {!searchTerm && (
                        <button
                          onClick={() => setShowForm(true)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                        >
                          {t("add_first_category")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((cat) => (
                  <tr
                    key={cat.ID}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {cat.name || t("untitled")}
                        </span>
                        {cat.IsSystemCategory && (
                          <span
                            className={
                              getSystemCategoryStyle(cat.name || "").tagClass
                            }
                          >
                            {getSystemCategoryStyle(cat.name || "").label}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div
                        className="text-gray-600 dark:text-gray-400 truncate"
                        title={cat.description || "-"}
                      >
                        {cat.description || "-"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-gray-600 dark:text-gray-400">
                        {cat.UpdatedAt
                          ? new Date(cat.UpdatedAt).toLocaleDateString(
                              "th-TH",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )
                          : "-"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        {cat.IsSystemCategory ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                getSystemCategoryStyle(cat.name || "")
                                  .protectedClass
                              }
                            >
                              {t("protected")}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400 italic">
                              ({getSystemCategoryStyle(cat.name || "").label})
                            </span>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditClick(cat)}
                              className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 transition"
                              title={t("edit_tooltip")}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(cat)}
                              className="p-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition"
                              title={t("delete_tooltip")}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden">
          {loading ? (
            <div className="py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <LoadingSpinner className="w-8 h-8" />
                <p className="text-gray-500 dark:text-gray-400">
                  {t("loading_categories")}
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <AlertCircle className="w-8 h-8 text-red-500" />
                <p className="text-red-600 dark:text-red-400">{error}</p>
                <button
                  onClick={fetchCategories}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  {t("try_again")}
                </button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <Search className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                <p className="text-gray-500 dark:text-gray-400">
                  {searchTerm
                    ? t("no_categories_found_search", { searchTerm })
                    : t("no_categories_found")}
                </p>
                {!searchTerm && (
                  <button
                    onClick={() => setShowForm(true)}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    {t("add_first_category")}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {currentItems.map((cat) => (
                <div
                  key={cat.ID}
                  className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-lg truncate">
                          {cat.name || t("untitled")}
                        </h3>
                        {cat.IsSystemCategory && (
                          <span
                            className={
                              getSystemCategoryStyle(cat.name || "").tagClass
                            }
                          >
                            {getSystemCategoryStyle(cat.name || "").label}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      {cat.IsSystemCategory ? (
                        <div className="flex flex-col items-end gap-1 pt-1">
                          <span
                            className={
                              getSystemCategoryStyle(cat.name || "")
                                .protectedClass
                            }
                          >
                            {t("protected")}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 italic">
                            ({getSystemCategoryStyle(cat.name || "").label})
                          </span>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEditClick(cat)}
                            className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 transition"
                            title={t("edit_tooltip")}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(cat)}
                            className="p-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition"
                            title={t("delete_tooltip")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("mobile_description_label")}
                      </span>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">
                        {cat.description || t("no_description")}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("mobile_last_updated_label")}
                      </span>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">
                        {cat.UpdatedAt
                          ? new Date(cat.UpdatedAt).toLocaleDateString(
                              "th-TH",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )
                          : t("unknown_date")}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-3 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 text-center sm:text-left">
                {t("pagination_showing")}{" "}
                <span className="font-semibold">{startIndex + 1}</span>{" "}
                {t("pagination_to")}{" "}
                <span className="font-semibold">
                  {Math.min(endIndex, filtered.length)}
                </span>{" "}
                {t("pagination_of")}{" "}
                <span className="font-semibold">{filtered.length}</span>{" "}
                {t("pagination_results")}
              </div>
              <div className="sm:hidden flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
                  {currentPage} {t("pagination_of")} {totalPages}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="hidden sm:flex items-center space-x-1">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  {t("pagination_previous")}
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2)
                    pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-2 text-sm rounded-lg transition ${
                        currentPage === pageNum
                          ? "bg-blue-600 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {t("pagination_next")}
                  <ChevronRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryManagement;
