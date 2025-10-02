import { useState, useEffect } from "react";
import PaginationBar from "../../chatbotdashboard/Chatbotdashboard/PaginationBar";
import { useNavigate } from "react-router-dom";
import { useUserID } from "../../pub/decodetoken";
import { XMarkIcon } from "@heroicons/react/24/solid";
import {
  DeleteArticleById,
  SearchArticle,
  UpdateArticle,
} from "../../../services/articles";
import DeletePopUp from "../../pub/deletePopUP";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { IoIosInformationCircleOutline } from "react-icons/io";
import { GetStatusLogs } from "../../../services/articles";
import { Trash, Pen } from "lucide-react";
import ArticlePipeline from "../pipeline/userpip";
import { ArticleData } from "../../../interface/articles";
import { useTranslation } from "react-i18next";

type StatusLog = {
  ID: number;
  from_status_id: number;
  to_status_id: number;
  CreatedAt: string;
  FromStatus: { name: string };
  ToStatus: { name: string };
  reason: string;
};

interface ApiResponse {
  data: ArticleData[];
  page: number;
  page_size: number;
  total_count: number;
  totalPages: number;
  summary?: DataSummary;
}



interface DataSummary {
  total_articles: number;
  total_likes: number;
  total_views: number;
  total_comments: number;
  status_distribution: { [key: string]: number };
  top_articles: {
    ID: number;
    title: string;
    views_count: number;
    status_id: number;
  }[];
  monthly_views: { month: string; views: number }[];
  Props: {  
    onRemove: (id: number) => void;
  };
}

const CardWriter = ({
  searchText,
  statusFilter,
  onSummaryChange,
}: {
  searchText: string;
  statusFilter: string;
  onSummaryChange?: (summary: DataSummary | undefined) => void;
}) => {
  const { t } = useTranslation(["card_writer", "db_content"]);
  const userID = useUserID();
  const navigate = useNavigate();
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [selectedArticleID, setSelectedArticleID] = useState<number | undefined>();
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [pipelineLogs, setPipelineLogs] = useState<StatusLog[]>([]);
  const [articles, setArticles] = useState<ArticleData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
  });

  const fetchArticles = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        page_size: pagination.pageSize.toString(),
        self_only: "true",
      });
      if (searchText) params.append("search", searchText);
      if (statusFilter !== "all") params.append("status_id", statusFilter);

      const response = await SearchArticle(params);
      const result: ApiResponse = response.data;

      setArticles(result.data || []);
      if (onSummaryChange) onSummaryChange(result.summary);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.totalPages,
      }));
    } catch (err) {
      console.error("Error fetching articles:", err);
      setError(t("loading_error"));
      setArticles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const refetch = () => fetchArticles();

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (pagination.page === 1) fetchArticles();
      else setPagination((prev) => ({ ...prev, page: 1 }));
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchText, statusFilter]);

  useEffect(() => {
    fetchArticles();
  }, [pagination.page, pagination.pageSize]);

  const handleShowPipeline = async (articleID: number) => {
    const logs = await GetStatusLogs(articleID);
    setPipelineLogs(logs);
    setPipelineOpen(true);
  };

  const handleConfirmDelete = (ID: number | undefined) => {
    if (ID) {
      setSelectedArticleID(ID);
      setConfirmId(ID);
    }
  };

  const handleDelete = async () => {
    const ID = selectedArticleID;
    const article = articles.find((item) => item.ID === ID);

    if (article && article.user_id === Number(userID)) {
      try {
        const params = new URLSearchParams({ actionType: "archive" });
        await UpdateArticle(ID?.toString(), { status_id: 5 });
        await DeleteArticleById(ID, params);
        setConfirmId(null);
        setSelectedArticleID(undefined);
        toast.success(t("delete_success"));
        refetch();
      } catch (error) {
        console.error("Error deleting:", error);
        toast.error(t("delete_error"));
      }
    } else {
      toast.error(t("unauthorized_delete"));
      setConfirmId(null);
      setSelectedArticleID(undefined);
    }
  };

  const handleCancel = () => {
    setConfirmId(null);
    setSelectedArticleID(undefined);
  };
  
  const handleEditClick = (ID: number | undefined) => {
    const article = articles.find((item) => item.ID === ID);
    if (article && article.user_id === Number(userID)) {
      if (ID) navigate(`/edit-article/${ID}`);
    } else {
      toast.error(t("unauthorized_edit"));
      navigate("/");
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
    }
  };

  const renderEditActions = (ID: number | undefined) => (
    <div className="flex space-x-2 mt-2">
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleConfirmDelete(ID);
        }}
        className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-600 transition-colors"
        title={t("delete_tooltip")}
      >
        <Trash className="w-4 h-4" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleEditClick(ID);
        }}
        className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-600 transition-colors"
        title={t("edit_tooltip")}
      >
        <Pen className="w-4 h-4" />
      </button>
    </div>
  );


const renderArticleContent = (item: ArticleData) => (
    <>
      <div className="flex justify-between items-start mb-1 gap-2">
        <h4 className="font-bold text-sm text-gray-900 dark:text-white flex-grow line-clamp-2">
          {item.title}
        </h4>
        <div className="flex space-x-2 flex-shrink-0">

          <IoIosInformationCircleOutline
            className="text-gray-400 dark:text-gray-500 cursor-pointer hover:text-blue-500 dark:hover:text-blue-400 transition-colors w-5 h-5"
            onClick={(e) => {
              e.stopPropagation();
              handleShowPipeline(Number(item.ID));
            }}
            title={t("view_status_tooltip")}
          />
        </div>
      </div>
      <div className="flex justify-between mt-8">
        <p className="text-xs text-gray-500 dark:text-gray-500">
          {(item.views_count ?? 0).toLocaleString()} {t("views")}
        </p>
        {renderEditActions(item.ID)}
      </div>
    </>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
        <span className="ml-2 text-gray-600 dark:text-gray-400">
          {t("loading")}
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center mt-10 text-red-500 bg-red-50 dark:bg-red-950 p-4 rounded-lg">
        <p className="dark:text-red-400">
          {t("loading_error")}: {error}
        </p>
        <button
          onClick={refetch}
          className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white rounded transition-colors"
        >
          {t("retry_button")}
        </button>
      </div>
    );
  }

  if (!Array.isArray(articles) || articles.length === 0) {
    return (
      <div className="text-center mt-10 mx-auto max-w-xl text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-8 rounded-lg shadow">
        <p className="text-lg mb-2">
          {searchText
            ? t("no_articles_found_search", { searchText })
            : t("no_articles_found")}
        </p>
        <p className="text-sm">
          {searchText ? t("try_another_keyword") : t("no_articles_on_page")}
        </p>
      </div>
    );
  }

  return (
    <>
      {confirmId && (
        <DeletePopUp
          onCancel={handleCancel}
          onConfirm={handleDelete}
          message={t("delete_confirm_description")}
        />
      )}

      <Dialog.Root open={pipelineOpen} onOpenChange={setPipelineOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 dark:bg-black/60 z-[50000]" />
          <Dialog.Content className="fixed z-[99999] top-1/2 left-1/2 w-[90%] max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white dark:bg-gray-900 p-6 shadow-xl">
            <button
              onClick={() => setPipelineOpen(false)}
              className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
              aria-label={t("close_button_aria")}
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <Dialog.Title className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              {t("pipeline_modal_title")}
            </Dialog.Title>
            <ArticlePipeline logs={pipelineLogs} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 sm:gap-4 mx-3 my-6 sm:mx-16 sm:my-6">
        {articles.map((item, index) => (
          <div
            key={item.ID || index}
            className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden h-32 flex w-full items-center shadow-sm hover:shadow-md transition-all duration-300 hover:scale-[1.02] border border-gray-200 dark:border-gray-700"
          >
            <div className="w-1/3 h-full overflow-hidden">
              {item.cover_url && (
                <img
                  src={item.cover_url}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 ease-in-out hover:scale-110"
                />
              )}
            </div>
            <div className="w-2/3 px-4 py-4 flex flex-col justify-center relative">
              {renderArticleContent(item)}
            </div>
          </div>
        ))}
      </div>

      <PaginationBar
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={handlePageChange}
        totalCount={pagination.totalCount}
        itemCount={articles.length}
      />
    </>
  );
};

export default CardWriter;
