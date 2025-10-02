import { useState, useEffect, ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GetCategories } from "../services/category";
import { GetTags } from "../services/tag";
import { CreateNotification } from "../services/notification";
import {
  UploadCover,
  UpdateArticle,
  UploadFile,
  GetArticleByIdforUpdate,
} from "../services/articles";
import { CreateArticles_File, DeleteFileById } from "../services/article-files";
import {
  useRoleID,
  useUserID,
  useUserName,
} from "../components/pub/decodetoken";
import {
  Category,
  Tag,
  ArticleDataPost,
} from "../interface/articles";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

export type RoleType = "admin" | "other";

export interface RoleArticle {
  role: RoleType;
}

export const useEditArticle = ({ role }: RoleArticle) => {
  const { t } = useTranslation("use_edit_article");
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const currUsername = useUserName();
  const userId = useUserID();
  const roleId = useRoleID();

  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [detail, setDetail] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [existingArticle, setExistingArticle] = useState<any>(null);
  const [existingFiles, setExistingFiles] = useState<any[]>([]);
  const [filesToDelete, setFilesToDelete] = useState<number[]>([]);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  const currentUserId = Number(userId);
  const currentRoleId = Number(roleId);

  useEffect(() => {
    if (!userId || isNaN(currentUserId)) return;

    const fetchData = async () => {
      try {
        const [categoriesData, tagsData, articleData] = await Promise.all([
          GetCategories(),
          GetTags(),
          GetArticleByIdforUpdate(Number(id)),
        ]);

        const articleOwnerId = Number(articleData.data.user_id);
        const notMatch =
          currentUserId !== articleOwnerId && currentRoleId !== 1;

        if (notMatch) {
          console.warn(t("unauthorized_access"));
          navigate("/myarticles");
          return;
        }

        const categoriesArray = categoriesData.data || [];
        const tagsArray = tagsData.data || [];
        setCategories(categoriesArray);
        setTags(tagsArray);

        const article = articleData.data;
        setExistingArticle(article);

        const titleElement = document.getElementById(
          "title"
        ) as HTMLInputElement;
        const categoryElement = document.getElementById(
          "category"
        ) as HTMLSelectElement;

        if (titleElement) titleElement.value = article.title;
        if (categoryElement) categoryElement.value = article.category_id;

        setDescription(article.description);
        setDetail(article.contents);
        if (article.cover_url) setCoverPreview(article.cover_url);
        if (article.Tags?.length > 0 && tagsArray.length > 0)
          setSelectedTags(article.Tags.filter(Boolean));
        if (article.Files?.length > 0) setExistingFiles(article.Files);
      } catch (error) {
        console.error(t("error_fetching_data"), error);
        setError(t("error_load_article"));
      }
    };

    fetchData();
  }, [id, userId, t, navigate, currentUserId, currentRoleId]);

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

  const removeTag = (tagId: number) =>
    setSelectedTags((prevTags) => prevTags.filter((tag) => tag.ID !== tagId));
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) =>
    setFiles((prevFiles) => [
      ...prevFiles,
      ...(e.target.files ? Array.from(e.target.files) : []),
    ]);
  const removeFile = (index: number) =>
    setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
  const removeExistingFile = (fileId: number) => {
    setExistingFiles((prevFiles) =>
      prevFiles.filter((file) => file.ID !== fileId)
    );
    setFilesToDelete((prevIds) => [...prevIds, fileId]);
  };
  const handleDescriptionChange = (e: ChangeEvent<HTMLTextAreaElement>) =>
    setDescription(e.target.value);

  const handleSubmit = async (status: "draft" | "pending") => {
    try {
      setIsSubmitting(true);
      setError("");

      const titleElement = document.getElementById("title") as HTMLInputElement;
      const categoryElement = document.getElementById(
        "category"
      ) as HTMLSelectElement;

      const warnings: string[] = [];
      if (!titleElement?.value) warnings.push(t("validation_article_title"));
      if (!categoryElement?.value) warnings.push(t("validation_category"));
      if (!description) warnings.push(t("validation_description"));
      if (!detail) warnings.push(t("validation_content"));
      if (!coverPreview && !coverFile)
        warnings.push(t("validation_cover_image"));

      if (warnings.length > 0) {
        toast.warning(
          `${t("validation_warning_title")}\n${warnings.join("\n")}`
        );
        setIsSubmitting(false);
        return;
      }

      const uploadedFiles: string[] = [];
      if (files.length > 0) {
        for (const file of files) {
          try {
            const fileFormData = new FormData();
            fileFormData.append("file", file);
            const fileResponse = await UploadFile(id, fileFormData);
            if (fileResponse) {
              const file_url =
                fileResponse.url ||
                fileResponse.data?.url ||
                fileResponse.data?.file_url ||
                fileResponse.path;
              if (file_url) uploadedFiles.push(file_url);
            }
          } catch (fileError) {
            console.error(t("error_uploading_file"), fileError);
          }
        }
      }

      let finalCoverUrl = coverPreview || "";
      if (coverFile) {
        try {
          const coverFormData = new FormData();
          coverFormData.append("file", coverFile);
          const coverResponse = await UploadCover(Number(id), coverFormData);
          if (coverResponse) {
            const coverUrl =
              coverResponse.data?.url ||
              coverResponse.url ||
              coverResponse.data?.file_url;
            if (coverUrl) finalCoverUrl = coverUrl;
          }
        } catch (err) {
          console.error(t("error_uploading_cover"), err);
        }
      }

      if (filesToDelete.length > 0) {
        for (const fileId of filesToDelete) {
          try {
            await DeleteFileById(fileId.toString());
          } catch (fileError) {
            console.error(t("error_deleting_file", { fileId }), fileError);
          }
        }
      }

      const articleData: ArticleDataPost = {
        title: titleElement.value,
        description,
        contents: detail,
        cover_url: finalCoverUrl,
        category_id: parseInt(categoryElement.value),
        status_id: status === "draft" ? 1 : 2,
        tags: selectedTags.map((tag) => tag.ID),
      };
      const params = new URLSearchParams({ saveLog: "true" });
      const articleResponse = await UpdateArticle(id, articleData, params);
      if (!articleResponse || articleResponse.error)
        throw new Error(articleResponse?.message || t("error_update_article"));

      if (uploadedFiles.length > 0) {
        for (const file_url of uploadedFiles) {
          try {
            await CreateArticles_File({ file_url, article_id: Number(id) });
          } catch (fileError) {
            console.error(t("error_create_file_record"), fileError);
          }
        }
      }
      const notificationContent = {
        key: "notification_pending_approval", 
        options: { username: currUsername }, 
      };

      if (status === "pending") {
        await CreateNotification({
        content: JSON.stringify(notificationContent),
          target_id: Number(id),
          user_id: Number(userId),
          receiver_id: 1,
          target_type_id: 1,
          link: `${FNUrl}/admin/dashboard/articles`,
        });
      }

      toast.success(t("success_update"));
      navigate(role !== "admin" ? "/myarticles" : "/admin/dashboard/articles");
    } catch (err) {
      console.error(t("error_submission"), err);
      const errorMessage =
        err instanceof Error ? err.message : t("error_save_article");
      toast.error(errorMessage);
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    categories,
    tags,
    selectedTags,
    detail,
    setDetail,
    description,
    files,
    coverPreview,
    isSubmitting,
    error,
    existingArticle,
    existingFiles,
    filesToDelete,
    handleCoverChange,
    handleRemoveCover,
    handleTagSelection,
    removeTag,
    handleFileChange,
    removeFile,
    removeExistingFile,
    handleDescriptionChange,
    handleSubmit,
  };
};
