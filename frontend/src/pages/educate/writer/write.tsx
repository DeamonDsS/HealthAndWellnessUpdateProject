import { GetCategories } from "../../../services/category";
import { GetTags } from "../../../services/tag";
import EditDetail from "../../../components/educate/editor/app";
import { useEffect, useState, ChangeEvent } from "react";
import {
  MdOutlineInsertPhoto,
  MdClose,
  MdAttachFile,
  MdDelete,
} from "react-icons/md";
import {
  UploadCover,
  CreateArticles,
  UploadFile,
  UpdateArticle,
} from "../../../services/articles";
import { useNavigate } from "react-router-dom";
import { ArticleData, Category, Tag } from "../../../interface/articles";
import { ArticleFile } from "../../../interface/articles";
import { CreateArticles_File } from "../../../services/article-files";
import { useUserID, useUserName } from "../../../components/pub/decodetoken";
import { toast } from "sonner";
import { CreateNotification } from "../../../services/notification";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

export type RoleType = "admin" | "other";

export interface RoleArticle {
  role: RoleType;
}

const Write = ({ role }: RoleArticle) => {
  const { t } = useTranslation(["write_article", "common"]); // 2. Initialize t function
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [detail, setDetail] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  const userId = useUserID();
  const currUsername = useUserName();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const categoriesData = await GetCategories();
        const tagsData = await GetTags();
        setCategories(categoriesData.data || []);
        setTags(tagsData.data || []);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error(t("toast_load_error"));
      }
    };
    fetchData();
  }, [t]);

  const handleCoverChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveCover = () => {
    setCoverPreview(null);
    setCoverFile(null);
    const coverInput = document.getElementById("cover") as HTMLInputElement;
    if (coverInput) coverInput.value = "";
  };

  const handleTagSelection = (tag: Tag) => {
    setSelectedTags((prevTags) => {
      const isSelected = prevTags.some((t) => t.ID === tag.ID);
      return isSelected
        ? prevTags.filter((t) => t.ID !== tag.ID)
        : prevTags.length < 5
        ? [...prevTags, tag]
        : prevTags;
    });
  };

  const removeTag = (tagId: number) => {
    setSelectedTags((prevTags) => prevTags.filter((tag) => tag.ID !== tagId));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newFiles = e.target.files ? Array.from(e.target.files) : [];
    setFiles((prevFiles) => [...prevFiles, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
  };

  const handleDescriptionChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value);
  };

  const handleSubmit = async (status: "draft" | "pending") => {
    try {
      setIsSubmitting(true);
      const titleElement = document.getElementById("title") as HTMLInputElement;
      const categoryElement = document.getElementById(
        "category"
      ) as HTMLSelectElement;

      const warnings: string[] = [];

      if (!titleElement?.value) warnings.push(t("toast_warn_title"));
      if (!categoryElement?.value) warnings.push(t("toast_warn_category"));
      if (!coverFile) warnings.push(t("toast_warn_cover"));
      if (!description) warnings.push(t("toast_warn_description"));
      if (!detail) warnings.push(t("toast_warn_content"));

      if (warnings.length > 0) {
        toast.warning(`${t("toast_incomplete_form")}\n${warnings.join("\n")}`);
        setIsSubmitting(false);
        return;
      }

      const articleData: ArticleData = {
        title: titleElement.value,
        description,
        contents: detail,
        cover_url: "",
        user_id: Number(userId),
        category_id: parseInt(categoryElement.value),
        status_id: status === "draft" ? 1 : 2,
        tags: selectedTags.map((tag) => tag.ID),
      };

      const articleResponse = await CreateArticles(articleData);
      if (!articleResponse || articleResponse.error) {
        throw new Error(articleResponse?.message || t("toast_create_error"));
      }

      const articleId = articleResponse.data.ID;

      let coverUrl = "";
      if (coverFile) {
        const coverFormData = new FormData();
        coverFormData.append("file", coverFile);
        const coverResponse = await UploadCover(articleId, coverFormData);
        coverUrl =
          coverResponse.data?.url ||
          coverResponse.url ||
          coverResponse.data?.file_url;

        if (!coverUrl) throw new Error(t("toast_upload_cover_error"));
        const params = new URLSearchParams({ saveLog: "false" });
        const updateResult = await UpdateArticle(
          articleId.toString(),
          {
            cover_url: coverUrl,
          },
          params
        );
        if (!updateResult || updateResult.error)
          throw new Error(t("toast_update_cover_error"));
      }

      if (files.length > 0) {
        for (const file of files) {
          try {
            const fileFormData = new FormData();
            fileFormData.append("file", file);
            const fileResponse = await UploadFile(articleId, fileFormData);

            const file_url =
              fileResponse.url ||
              fileResponse.data?.url ||
              fileResponse.data?.file_url ||
              fileResponse.path;
            if (!file_url) continue;

            const articleFile: ArticleFile = {
              file_url: file_url,
              article_id: Number(articleId),
            };

            await CreateArticles_File(articleFile);
          } catch (fileError) {
            console.error(`Error processing file ${file.name}:`, fileError);
          }
        }
      }
      const notificationContent = {
        key: "new_article_notification",
        options: { username: currUsername },
      };

      if (status == "pending") {
        await CreateNotification({
          content: JSON.stringify(notificationContent),
          target_id: Number(articleId),
          user_id: Number(userId),
          receiver_id: 1,
          target_type_id: 1,
          link: FNUrl + "/admin/dashboard/articles",
        });
      }

      toast.success(
        status === "draft"
          ? t("toast_draft_success")
          : t("toast_pending_success")
      );
      if (role !== "admin") {
        navigate("/myarticles");
      } else {
        navigate("/admin/dashboard/articles");
      }
    } catch (err) {
      console.error("Submission error:", err);
      const message =
        err instanceof Error ? err.message : t("toast_submission_error");
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-4 min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("title")}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">{t("subtitle")}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
          {/* Basic Information Section */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 px-8 py-6">
            <h2 className="text-xl font-semibold text-white">
              {t("basic_info")}
            </h2>
          </div>

          <div className="p-8 space-y-8">
            {/* Title and Category */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label
                  htmlFor="title"
                  className="block text-sm font-semibold text-gray-800 dark:text-gray-200"
                >
                  {t("article_title")} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  placeholder={t("article_title_placeholder")}
                  maxLength={50}
                  className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 bg-white dark:bg-gray-700"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="category"
                  className="block text-sm font-semibold text-gray-800 dark:text-gray-200"
                >
                  {t("category")} <span className="text-red-500">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 text-gray-900 dark:text-white bg-white dark:bg-gray-700"
                >
                  <option value="">{t("select_category")}</option>
                  {categories.map((category) => (
                    <option key={category.ID} value={category.ID}>
                      {category.category_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cover Image */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-gray-600 pb-2">
                {t("cover_image")}
              </h3>
              <div className="flex items-start gap-6">
                {coverPreview ? (
                  <div className="relative group">
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="w-32 h-32 object-cover rounded-xl shadow-lg border-2 border-gray-200 dark:border-gray-600"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveCover}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600 transition-colors duration-200 shadow-lg"
                    >
                      <MdClose className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="cover"
                    className="w-32 h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-200 group"
                  >
                    <MdOutlineInsertPhoto className="w-8 h-8 text-gray-400 dark:text-gray-500 group-hover:text-blue-500 transition-colors duration-200" />
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 group-hover:text-blue-600">
                      {t("select_image")}
                    </span>
                  </label>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    id="cover"
                    name="cover"
                    accept="image/*"
                    required
                    onChange={handleCoverChange}
                    className="hidden"
                  />
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <p className="font-medium">{t("cover_guidelines")}</p>
                    <ul className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                      <li>{t("recommended_size")}</li>
                      <li>{t("supported_formats")}</li>
                      <li>{t("max_file_size")}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-gray-600 pb-2">
                {t("tags")} ({selectedTags.length}/5)
              </h3>

              {selectedTags.length > 0 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-3">
                    {t("tags_selected")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedTags.map((tag) => (
                      <div
                        key={tag.ID}
                        className="bg-blue-500 text-white px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium shadow-sm"
                      >
                        {tag.name}
                        <button
                          type="button"
                          className="text-blue-200 hover:text-white transition-colors duration-200"
                          onClick={() => removeTag(tag.ID)}
                        >
                          <MdClose className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  {t("select_tags")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const isSelected = selectedTags.some(
                      (t) => t.ID === tag.ID
                    );
                    const isDisabled = !isSelected && selectedTags.length >= 5;
                    return (
                      <button
                        key={tag.ID}
                        type="button"
                        onClick={() => handleTagSelection(tag)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                          isSelected
                            ? "bg-blue-500 text-white shadow-md transform scale-105"
                            : isDisabled
                            ? "bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed"
                            : "bg-white dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 border-2 border-gray-200 dark:border-gray-500 hover:border-blue-300 shadow-sm hover:shadow-md"
                        }`}
                        disabled={isDisabled}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden mt-6">
          <div className="bg-gradient-to-r from-green-600 to-green-700 dark:from-green-700 dark:to-green-800 px-8 py-6">
            <h2 className="text-xl font-semibold text-white">
              {t("content_section")}
            </h2>
          </div>

          <div className="p-8 space-y-8">
            {/* Description */}
            <div className="space-y-2">
              <label
                htmlFor="description"
                className="block text-sm font-semibold text-gray-800 dark:text-gray-200"
              >
                {t("short_description")} <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                {t("short_description_helper")}
              </p>
              <textarea
                id="description"
                name="description"
                value={description}
                maxLength={200}
                onChange={handleDescriptionChange}
                rows={4}
                required
                placeholder={t("short_description_placeholder")}
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl shadow-sm focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 resize-none bg-white dark:bg-gray-700"
              />
              <div className="text-right">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {description.length} {t("characters")}
                </span>
              </div>
            </div>

            {/* Rich Text Editor */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">
                {t("article_content")} <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                {t("article_content_helper")}
              </p>
              <div className="border-2 border-gray-200 dark:border-gray-600 rounded-xl overflow-hidden focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-200 transition-all duration-200">
                <EditDetail value={detail} onChange={setDetail} />
              </div>
            </div>
          </div>
        </div>

        {/* Attachments Section */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden mt-6">
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 dark:from-purple-700 dark:to-purple-800 px-8 py-6">
            <h2 className="text-xl font-semibold text-white">
              {t("attachments_section")}
            </h2>
          </div>

          <div className="p-8 space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="attachments"
                className="block text-sm font-semibold text-gray-800 dark:text-gray-200"
              >
                {t("attachments_label")}
              </label>
              <div className="relative">
                <input
                  type="file"
                  id="attachments"
                  name="attachments"
                  multiple
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.xls,.xlsx"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-200">
                  <MdAttachFile className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-300 font-medium">
                    {t("attachments_prompt")}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {t("attachments_supported")}
                  </p>
                </div>
              </div>
            </div>

            {files.length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-6">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4">
                  {t("selected_files")} ({files.length})
                </h4>
                <div className="space-y-3">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-white dark:bg-gray-600 p-4 rounded-lg border border-gray-200 dark:border-gray-500 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                          <MdAttachFile className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-xs">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-all duration-200"
                        onClick={() => removeFile(index)}
                      >
                        <MdDelete className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <div className="flex flex-col sm:flex-row gap-4 justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() =>
                role !== "admin"
                  ? navigate("/myarticles")
                  : navigate("/admin/dashboard/articles")
              }
              className="px-8 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t("common:cancel")}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit("draft")}
              className="px-8 py-3 bg-gray-500 text-white rounded-xl hover:bg-gray-600 transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
            >
              {isSubmitting ? t("saving") : t("save_draft")}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit("pending")}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
            >
              {isSubmitting ? t("submitting") : t("submit_for_approval")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Write;
