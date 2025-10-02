import React, { useState, useEffect } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Tag,
  FolderOpen,
  X,
  Save,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { UploadIcon, UploadCover } from "../../services/articles";
import { GetTags, CreateTag, UpdateTag, DeleteTag } from "../../services/tag";
import {
  GetCategories,
  CreateCategory,
  UpdateCategory,
  DeleteCategory,
} from "../../services/category";
import { ATags, ACategory } from "../../interface/Tags&Category";
import { Headdashbord } from "../../components/pub/headdashbord";
import { useTranslation } from "react-i18next";
import DeletePopUp from "../../components/pub/deletePopUP";

interface TagFormData {
  name: string;
}
interface CategoryFormData {
  category_name: string;
  icon_path?: string;
  cover?: string;
}

const ManageTagAndCategory = () => {
  const { t } = useTranslation("category_tag_admin");
  const [activeTab, setActiveTab] = useState<"tags" | "categories">("tags");
  const [tags, setTags] = useState<ATags[]>([]);
  const [categories, setCategories] = useState<ACategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [tagCurrentPage, setTagCurrentPage] = useState(1);
  const [categoryCurrentPage, setCategoryCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [showTagModal, setShowTagModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingTag, setEditingTag] = useState<ATags | null>(null);
  const [editingCategory, setEditingCategory] = useState<ACategory | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "tag" | "category";
    item: ATags | ACategory;
  } | null>(null);
  const [tagForm, setTagForm] = useState<TagFormData>({ name: "" });
  const [categoryForm, setCategoryForm] = useState<CategoryFormData>({
    category_name: "",
  });
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tagsData, categoriesData] = await Promise.all([
        GetTags(),
        GetCategories(),
      ]);
      setTags(tagsData.data || []);
      setCategories(categoriesData.data || []);
      setTagCurrentPage(1);
      setCategoryCurrentPage(1);
    } catch (error) {
      console.error(t("error_loading_data"), error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "icon" | "cover"
  ) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (type === "icon") {
        setIconFile(file);
        setIconPreview(URL.createObjectURL(file));
      } else {
        setCoverFile(file);
        setCoverPreview(URL.createObjectURL(file));
      }
    }
  };

  const handleSaveTag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTag) await UpdateTag(editingTag.ID, tagForm);
      else await CreateTag(tagForm);
      await loadData();
      resetTagForm();
      toast.success(t("tag_update_successfully"));
    } catch (error) {
      console.error(t("error_saving_tag"), error);
      toast.error(t("error_saving_tag"));
    }
  };

  const handleEditTag = (tag: ATags) => {
    setEditingTag(tag);
    setTagForm({ name: tag.name || "" });
    setShowTagModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    // เรียกใช้ฟังก์ชันลบที่ถูกต้องตาม type
    if (deleteTarget.type === "tag") {
      await handleDeleteTag();
    } else {
      await handleDeleteCategory();
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setDeleteTarget(null);
  };

  const handleDeleteTag = async () => {
    if (deleteTarget?.type === "tag") {
      try {
        await DeleteTag((deleteTarget.item as ATags).ID);
        await loadData();
        setShowDeleteModal(false);
        setDeleteTarget(null);
        toast.success(t("tag_deleted_successfully"));
      } catch (error) {
        console.error(t("error_deleting_tag"), error);
        toast.error(t("error_deleting_tag"));
      } finally {
        handleCancelDelete();
      }
    }
  };
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();

    // ✅ Basic validation
    if (!categoryForm.category_name?.trim()) {
      alert(t("category_name_required"));
      return;
    }

    // ถ้าเป็นการสร้างใหม่ ต้องมีไฟล์ icon และ cover
    const isCreating = !editingCategory;
    if (isCreating && !iconFile) {
      toast.error(t("icon_required"));
      return;
    }
    if (isCreating && !coverFile) {
      toast.error(t("cover_required"));
      return;
    }

    try {
      const initialCategoryData = {
        category_name: categoryForm.category_name.trim(),
        icon_path: editingCategory?.icon_path || "",
        cover: editingCategory?.cover || "",
      };

      let categoryId: number | null = editingCategory
        ? editingCategory.ID
        : null;

      if (editingCategory) {
        const updateRes = await UpdateCategory(
          editingCategory.ID.toString(),
          initialCategoryData
        );
        if (!updateRes || updateRes.error)
          throw new Error("Initial update failed.");
        toast.success(t("category_updated_successfully"));
      } else {
        const categoryRes = await CreateCategory(initialCategoryData);
        categoryId =
          categoryRes?.ID ||
          categoryRes?.data?.ID ||
          categoryRes?.data?.category?.ID;

        if (!categoryId)
          throw new Error("Category ID not found after creation.");
        toast.success(t("category_created_successfully"));
      }

      // ✅ Upload icon
      let finalIconPath = initialCategoryData.icon_path;
      if (iconFile) {
        const iconData = new FormData();
        iconData.append("file", iconFile);
        const iconRes = await UploadIcon(categoryId!, iconData);
        finalIconPath =
          iconRes?.icon_path ||
          iconRes?.url ||
          iconRes?.data?.icon_path ||
          iconRes?.data?.url ||
          "";
        if (!finalIconPath) throw new Error("Failed to upload icon.");
      }

      // ✅ Upload cover
      let finalCoverPath = initialCategoryData.cover;
      if (coverFile) {
        const coverData = new FormData();
        coverData.append("file", coverFile);
        const coverRes = await UploadCover(categoryId!, coverData);
        finalCoverPath =
          coverRes?.cover ||
          coverRes?.url ||
          coverRes?.data?.cover ||
          coverRes?.data?.url ||
          "";
        if (!finalCoverPath) throw new Error("Failed to upload cover image.");
      }

      // ✅ Final update with uploaded paths
      const finalUpdateRes = await UpdateCategory(categoryId!.toString(), {
        category_name: categoryForm.category_name.trim(),
        icon_path: finalIconPath,
        cover: finalCoverPath,
      });
      if (!finalUpdateRes || finalUpdateRes.error)
        throw new Error("Failed to update category with final data.");

      await loadData();
      resetCategoryForm();
    } catch (error: any) {
      console.error(t("error_saving_category"), error);
      alert(
        `${t("error_saving_category")} ${error.message || "Unknown error"}`
      );
    }
  };

  const handleEditCategory = (category: ACategory) => {
    setEditingCategory(category);
    setCategoryForm({ category_name: category.category_name || "" });
    setIconPreview(category.icon_path || null);
    setCoverPreview(category.cover || null);
    setShowCategoryModal(true);
  };

  const handleDeleteCategory = async () => {
    if (deleteTarget?.type === "category") {
      try {
        await DeleteCategory((deleteTarget.item as ACategory).ID.toString());
        await loadData();
        setShowDeleteModal(false);
        setDeleteTarget(null);
        toast.success(t("category_deleted_successfully"));
      } catch (error) {
        console.error(t("error_deleting_category"), error);
      } finally {
        handleCancelDelete();
      }
    }
  };

  const resetTagForm = () => {
    setTagForm({ name: "" });
    setEditingTag(null);
    setShowTagModal(false);
  };
  const resetCategoryForm = () => {
    setCategoryForm({ category_name: "" });
    setEditingCategory(null);
    setShowCategoryModal(false);
    setIconFile(null);
    setCoverFile(null);
    setIconPreview(null);
    setCoverPreview(null);
  };
  const openDeleteModal = (
    type: "tag" | "category",
    item: ATags | ACategory
  ) => {
    setDeleteTarget({ type, item });
    setShowDeleteModal(true);
  };
  const filteredTags = Array.isArray(tags)
    ? tags.filter((tag) =>
        tag.name?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];
  const filteredCategories = Array.isArray(categories)
    ? categories.filter((category) =>
        category.category_name?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];
  const getItemName = (item: ATags | ACategory) =>
    "name" in item ? item.name : item.category_name;
  const tagTotalPages = Math.ceil(filteredTags.length / itemsPerPage);
  const categoryTotalPages = Math.ceil(
    filteredCategories.length / itemsPerPage
  );
  const getPaginatedData = (data: any[], currentPage: number) =>
    data.slice(
      (currentPage - 1) * itemsPerPage,
      (currentPage - 1) * itemsPerPage + itemsPerPage
    );
  const paginatedTags = getPaginatedData(filteredTags, tagCurrentPage);
  const paginatedCategories = getPaginatedData(
    filteredCategories,
    categoryCurrentPage
  );

  const renderPaginationControls = (
    totalPages: number,
    currentPage: number,
    setCurrentPage: (page: number) => void
  ) => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center mt-6 gap-2 dark:text-gray-300">
        <button
          onClick={() => setCurrentPage(currentPage - 1)}
          disabled={currentPage === 1}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed dark:text-gray-400 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-slate-700 font-medium dark:text-gray-300">
          {t("pagination_page")} {currentPage} {t("pagination_of")} {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed dark:text-gray-400 dark:hover:bg-slate-700"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:bg-gray-900 dark:from-gray-900 dark:to-slate-800">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <Headdashbord
          icon={<FolderOpen />}
          head={t("header_title")}
          des={t("header_description")}
        />

        {/* Tab Navigation */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex border-b border-slate-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab("tags")}
              className={`flex items-center gap-2 px-6 py-4 font-semibold transition-colors ${
                activeTab === "tags"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:text-blue-400 dark:border-blue-400 dark:bg-gray-700"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700"
              }`}
            >
              <Tag className="w-5 h-5" />
              {t("tab_tags")} ({tags.length})
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`flex items-center gap-2 px-6 py-4 font-semibold transition-colors ${
                activeTab === "categories"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:text-blue-400 dark:border-blue-400 dark:bg-gray-700"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-700"
              }`}
            >
              <FolderOpen className="w-5 h-5" />
              {t("tab_categories")} ({categories.length})
            </button>
          </div>

          {/* Search and Add Button */}
          <div className="p-6 border-b border-slate-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5 dark:text-gray-500" />
                <input
                  type="text"
                  placeholder={t(
                    activeTab === "tags"
                      ? "search_tags_placeholder"
                      : "search_categories_placeholder"
                  )}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-400"
                />
              </div>
              <button
                onClick={() =>
                  activeTab === "tags"
                    ? setShowTagModal(true)
                    : setShowCategoryModal(true)
                }
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-2.5 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg dark:from-blue-700 dark:to-blue-800 dark:hover:from-blue-800 dark:hover:to-blue-900"
              >
                <Plus className="w-5 h-5" />
                {t(activeTab === "tags" ? "add_tag" : "add_category")}
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
              </div>
            ) : (
              <>
                {/* Tags Content */}
                {activeTab === "tags" && (
                  <div className="space-y-4">
                    {paginatedTags.length === 0 ? (
                      <div className="text-center py-12 text-slate-500 dark:text-gray-400">
                        <Tag className="w-12 h-12 mx-auto mb-4 text-slate-400 dark:text-gray-600" />
                        <p className="text-lg font-medium">
                          {t("no_tags_title")}
                        </p>
                        <p className="text-sm">{t("no_tags_subtitle")}</p>
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {paginatedTags.map((tag) => (
                          <div
                            key={tag.ID}
                            className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg hover:shadow-md transition-shadow dark:bg-gray-700 dark:border-gray-600"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-4 h-4 bg-blue-500 rounded-full dark:bg-blue-400"></div>
                              <div>
                                <h3 className="font-semibold text-slate-800 dark:text-white">
                                  {tag.name}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-gray-400">
                                  ID: {tag.ID}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditTag(tag)}
                                className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors dark:text-gray-400 dark:hover:text-blue-400 dark:hover:bg-gray-600"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openDeleteModal("tag", tag)}
                                className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-gray-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {renderPaginationControls(
                      tagTotalPages,
                      tagCurrentPage,
                      setTagCurrentPage
                    )}
                  </div>
                )}

                {/* Categories Content */}
                {activeTab === "categories" && (
                  <div className="space-y-4">
                    {paginatedCategories.length === 0 ? (
                      <div className="text-center py-12 text-slate-500 dark:text-gray-400">
                        <FolderOpen className="w-12 h-12 mx-auto mb-4 text-slate-400 dark:text-gray-600" />
                        <p className="text-lg font-medium">
                          {t("no_categories_title")}
                        </p>
                        <p className="text-sm">{t("no_categories_subtitle")}</p>
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {paginatedCategories.map((category) => (
                          <div
                            key={category.ID}
                            className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg hover:shadow-md transition-shadow dark:bg-gray-700 dark:border-gray-600"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg flex items-center justify-center overflow-hidden dark:from-amber-500 dark:to-amber-700">
                                {category.icon_path ? (
                                  <img
                                    src={category.icon_path}
                                    alt="icon"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (
                                        e.target as HTMLImageElement
                                      ).style.display = "none";
                                    }}
                                  />
                                ) : (
                                  <FolderOpen className="w-6 h-6 text-white" />
                                )}
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-slate-800 dark:text-white">
                                  {category.category_name}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-gray-400">
                                  ID: {category.ID}
                                </p>
                                {category.cover && (
                                  <div className="mt-2">
                                    <img
                                      src={category.cover}
                                      alt="cover"
                                      className="w-24 h-16 object-cover rounded border dark:border-gray-600"
                                      onError={(e) => {
                                        (
                                          e.target as HTMLImageElement
                                        ).style.display = "none";
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditCategory(category)}
                                className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors dark:text-gray-400 dark:hover:text-blue-400 dark:hover:bg-gray-600"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  openDeleteModal("category", category)
                                }
                                className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-gray-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {renderPaginationControls(
                      categoryTotalPages,
                      categoryCurrentPage,
                      setCategoryCurrentPage
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Tag Modal */}
        {showTagModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md dark:bg-gray-800">
              <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                  {t(editingTag ? "modal_edit_tag" : "modal_add_tag")}
                </h3>
                <button
                  onClick={resetTagForm}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors dark:hover:bg-gray-700"
                >
                  <X className="w-5 h-5 text-slate-500 dark:text-gray-400" />
                </button>
              </div>
              <form onSubmit={handleSaveTag} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2 dark:text-gray-300">
                    {t("modal_tag_name_label")}
                  </label>
                  <input
                    type="text"
                    required
                    value={tagForm.name}
                    onChange={(e) =>
                      setTagForm({ ...tagForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-400"
                    placeholder={t("modal_tag_name_placeholder")}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={resetTagForm}
                    className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    {t("modal_cancel")}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center justify-center gap-2 dark:from-blue-700 dark:to-blue-800 dark:hover:from-blue-800 dark:hover:to-blue-900"
                  >
                    <Save className="w-4 h-4" />
                    {t("modal_save")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Category Modal */}
        {showCategoryModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md dark:bg-gray-800">
              <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                  {t(
                    editingCategory
                      ? "modal_edit_category"
                      : "modal_add_category"
                  )}
                </h3>
                <button
                  onClick={resetCategoryForm}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors dark:hover:bg-gray-700"
                >
                  <X className="w-5 h-5 text-slate-500 dark:text-gray-400" />
                </button>
              </div>
              <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2 dark:text-gray-300">
                    {t("modal_category_name_label")}
                  </label>
                  <input
                    type="text"
                    required
                    value={categoryForm.category_name}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        category_name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-400"
                    placeholder={t("modal_category_name_placeholder")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2 dark:text-gray-300">
                    {t("modal_upload_icon")}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, "icon")}
                    className="hidden"
                    id="icon-upload"
                  />
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="icon-upload"
                      className="w-full cursor-pointer bg-slate-100 border border-slate-300 rounded-lg py-2.5 px-4 flex items-center justify-center gap-2 text-slate-600 hover:bg-slate-200 transition-colors dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-600"
                    >
                      <UploadCloud className="w-5 h-5" />
                      {t("modal_select_icon")}
                    </label>
                    {iconPreview && (
                      <div className="w-12 h-12 flex-shrink-0 border border-slate-300 rounded-lg flex items-center justify-center bg-slate-50 overflow-hidden dark:border-gray-600 dark:bg-gray-700">
                        <img
                          src={iconPreview}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2 dark:text-gray-300">
                    {t("modal_upload_cover")}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, "cover")}
                    className="hidden"
                    id="cover-upload"
                  />
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="cover-upload"
                      className="w-full cursor-pointer bg-slate-100 border border-slate-300 rounded-lg py-2.5 px-4 flex items-center justify-center gap-2 text-slate-600 hover:bg-slate-200 transition-colors dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-600"
                    >
                      <UploadCloud className="w-5 h-5" />
                      {t("modal_select_cover")}
                    </label>
                    {coverPreview && (
                      <div className="w-24 h-16 flex-shrink-0 border border-slate-300 rounded-lg flex items-center justify-center bg-slate-50 overflow-hidden dark:border-gray-600 dark:bg-gray-700">
                        <img
                          src={coverPreview}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    {t("modal_cancel")}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center justify-center gap-2 dark:from-blue-700 dark:to-blue-800 dark:hover:from-blue-800 dark:hover:to-blue-900"
                  >
                    <Save className="w-4 h-4" />
                    {t("modal_save")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showDeleteModal && deleteTarget && (
          <DeletePopUp
            onCancel={handleCancelDelete}
            onConfirm={handleConfirmDelete}
            message={
              t(
                deleteTarget.type === "tag"
                  ? "delete_confirm_text_tag"
                  : "delete_confirm_text_category"
              ) + getItemName(deleteTarget.item)
            }
          />
        )}
      </div>
    </div>
  );
};

export default ManageTagAndCategory;
