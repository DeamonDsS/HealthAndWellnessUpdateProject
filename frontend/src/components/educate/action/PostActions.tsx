import { useState } from "react";
import LikeButton from "./LikeButton";
import FavoriteButton from "./FavoriteButton";
import ArticleReportForm from "./ArticleReportForm";
import CommentBox from "./CommentBox";
import { ShareModal } from "./ShareBT";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { CreateReport } from "../../../services/report";
import { useTranslation } from "react-i18next";
import { Flag } from "lucide-react";
interface PostActionsProps {
  like_count?: number;
  articleOwnerId?: number;
  ownerId: number;
  articleName: string | undefined;
  shCout?:string;
}

const PostActions = ({
  like_count,
  articleOwnerId,
  ownerId,
  articleName,
  shCout,
}: PostActionsProps) => {
  const { t } = useTranslation("comment_box");
  const { articleId } = useParams();
  const [showReportForm, setShowReportForm] = useState(false);

  if (!articleId) {
    return (
      <div className="p-4 bg-white dark:bg-gray-900 rounded shadow">
        <p className="text-red-500">Invalid article ID</p>
      </div>
    );
  }

  const handleReportSubmit = async (
    articleId: string,
    reason: string,
    detail: string
  ) => {
    try {
      // Uncomment when ReportComment function is available
      const response = await CreateReport({
        target_id: Number(articleId),
        target_type_id: 1,
        reason: reason === "other" ? detail : reason,
      });

      if (response.status === 201) {
        toast.success(t("report_success"));
        handleReportCancel();
      } else {
        toast.error(t("login_required"));
      }
      handleReportCancel();
    } catch (error) {
      console.error("Error reporting comment:", error);
      toast.error(t("report_error"));
    }
  };

  const handleReportCancel = () => {
    setShowReportForm(false);
  };

  return (
    <div className="p-4 bg-white dark:bg-gray-900 rounded shadow space-y-4 mt-2 sm:mt-0">
      <div className="flex between items-center space-x-6 p-6">
        <div className="flex items-center space-x-4">
          <LikeButton
            articleId={articleId}
            like_count={like_count}
            ownerId={ownerId}
          />
          <FavoriteButton articleId={articleId} />

          <button
            onClick={() => setShowReportForm(!showReportForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-500 transition-all duration-300"
          >
            <Flag className="w-5 h-5" />
            <span className="hidden sm:inline">{t("report")}</span>
          </button>
        </div>
        <ShareModal articleId={articleId} shareCount={shCout}/>
      </div>

      {/* Report Modal */}
      <ArticleReportForm
        articleId={articleId}
        articleName={articleName}
        isOpen={showReportForm}
        onCancel={handleReportCancel}
        onSubmit={handleReportSubmit}
      />

      <CommentBox articleOwnerId={Number(articleOwnerId)} />
    </div>
  );
};

export default PostActions;
