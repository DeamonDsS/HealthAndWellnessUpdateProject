import { useState, useEffect } from "react";
import {
  CreateComment,
  GetCommentsByArticleID,
  DeleteComment,
} from "../../../services/comment";
import { CreateNotification } from "../../../services/notification";
import { CreateReport } from "../../../services/report";
import { Comment } from "../../../interface/comment";
import { useUserID, useUserName } from "../../pub/decodetoken";
import { useParams } from "react-router-dom";
import { formatDate2 } from "../admin/base";
import { toast } from "sonner";
import { useProfileUrl } from "../../pub/getProfile";
import CommentReportModal from "./CommentReportModal";
import { useTranslation } from "react-i18next"; 
const CommentBox = ({ articleOwnerId }: { articleOwnerId: number }) => {
  const { t } = useTranslation("comment_box"); 
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{
    commentId: number;
    parentId?: number | null;
    userName?: string;
    UserID?: number;
  } | null>(null);
  const [reportingComment, setReportingComment] = useState<number | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const userId = useUserID();
  const currUsername = useUserName();
  const avatar = useProfileUrl();
  const url = window.location.href;
  const { articleId } = useParams();

  useEffect(() => {
    fetchComments();
  }, [articleId]);

  const buildCommentTree = (rawComments: Comment[]): Comment[] => {
    const commentMap = new Map<number, Comment>();
    const topLevelComments: Comment[] = [];

    rawComments.forEach((comment) => {
      commentMap.set(comment.ID, { ...comment, Replies: [] });
    });

    rawComments.forEach((comment) => {
      const commentWithReplies = commentMap.get(comment.ID)!;

      if (comment.parent_id === null) {
        topLevelComments.push(commentWithReplies);
      } else {
        const parent = commentMap.get(Number(comment.parent_id));
        if (parent) {
          if (!parent.Replies) {
            parent.Replies = [];
          }
          parent.Replies.push(commentWithReplies);
        }
      }
    });

    const sortReplies = (comment: Comment) => {
      if (comment.Replies && comment.Replies.length > 0) {
        comment.Replies.sort(
          (a, b) =>
            new Date(a.CreatedAt).getTime() - new Date(b.CreatedAt).getTime()
        );
        comment.Replies.forEach(sortReplies);
      }
    };

    topLevelComments.forEach(sortReplies);

    return topLevelComments.sort(
      (a, b) =>
        new Date(a.CreatedAt).getTime() - new Date(b.CreatedAt).getTime()
    );
  };

  const fetchComments = async () => {
    setLoading(true);
    try {
      const response = await GetCommentsByArticleID(Number(articleId));
      if (response.status === 200) {
        const rawComments: Comment[] = response.data.data || [];
        const organizedComments = buildCommentTree(rawComments);
        setComments(organizedComments);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoading(false);
    }
  };

  const submitComment = async () => {
    if (newComment.trim() === "") return;

    setSubmitting(true);
    try {
      let finalContent = newComment;
      if (replyingTo && replyingTo.userName) {
        finalContent = `**@${replyingTo.userName}** ${newComment}`;
      }

      const commentData = {
        content: finalContent,
        article_id: Number(articleId),
        user_id: Number(userId),
        parent_id: replyingTo?.parentId || replyingTo?.commentId || null,
      };

      const response = await CreateComment(commentData);

      if (response.status >= 200 && response.status < 300) {
        const isReply = Boolean(replyingTo && replyingTo.UserID);
        const isReplyToArticleOwner =
          isReply && replyingTo?.UserID === articleOwnerId;
        const isCommentOwnerNotArticleOwner = articleOwnerId !== Number(userId);

        if (!isReply && isCommentOwnerNotArticleOwner) {
          const notificationContent = {
            key: "comment_notification",
            options: {
              username: currUsername,
            },
          };

          await CreateNotification({
            content: JSON.stringify(notificationContent),
            target_id: Number(articleId),
            user_id: Number(userId),
            receiver_id: articleOwnerId,
            target_type_id: 6,
            link: url,
          });
        }

        if (isReplyToArticleOwner && isCommentOwnerNotArticleOwner) {
          const notificationContent = {
            key: "reply_to_owner_notification",
            options: {
              username: currUsername,
            },
          };

          await CreateNotification({
            content: JSON.stringify(notificationContent),
            target_id: Number(articleId),
            user_id: Number(userId),
            receiver_id: articleOwnerId,
            target_type_id: 6,
            link: url,
          });
        }

        if (isReply && !isReplyToArticleOwner) {
          const notificationContent = {
            key: "reply_notification",
            options: {
              username: currUsername,
            },
          };

          await CreateNotification({
            content: JSON.stringify(notificationContent),
            target_id: Number(articleId),
            user_id: Number(userId),
            receiver_id: Number(replyingTo?.UserID),
            target_type_id: 6,
            link: url,
          });
        }

        setNewComment("");
        setReplyingTo(null);
        fetchComments();

        if (replyingTo) {
          toast.success(t("reply_success"));
        } else {
          toast.success(t("comment_success"));
        }
      } else {
        toast.error(t("login_required"));
      }
    } catch (error) {
      console.error("Error creating comment:", error);
      toast.error(replyingTo ? t("reply_error") : t("comment_error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm(t("delete_confirm"))) return;

    try {
      const params = new URLSearchParams({ actionType: "archive" });
      const response = await DeleteComment(commentId, params);
      if (response.status === 200) {
        toast.success(t("delete_success"));
        fetchComments();
      } else {
        toast.error(t("delete_fail"));
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error(t("delete_error"));
    }
  };

  const handleOpenReportModal = (commentId: number) => {
    setReportingComment(commentId);
    setShowReportModal(true);
  };

  const handleCloseReportModal = () => {
    setShowReportModal(false);
    setReportingComment(null);
  };

  const handleReportComment = async (
    commentId: string,
    reason: string,
    detail: string
  ) => {
    try {
      const response = await CreateReport({
        target_id: Number(commentId),
        target_type_id: 6,
        reason: reason === "other" ? detail : reason,
      });

      if (response.status === 201) {
        toast.success(t("report_success"));
        handleCloseReportModal();
      } else {
        toast.error(t("login_required"));
      }
      handleCloseReportModal();
    } catch (error) {
      console.error("Error reporting comment:", error);
      toast.error(t("report_error"));
    }
  };

  const renderContentWithMentions = (content?: string) => {
    if (!content) return null;

    const mentionRegex = /(\*\*@[^*]+\*\*)/g;
    const parts = content.split(mentionRegex);

    return parts.map((part, index) => {
      if (part && part.match(mentionRegex)) {
        const mentionText = part.replace(/\*\*/g, "");
        return (
          <span key={index} className="text-blue-500 font-medium">
            {mentionText}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  const canDeleteComment = (comment: Comment) => {
    return Number(userId) === comment.user_id;
  };

  const renderReplyForm = (parentComment: Comment) => {
    if (replyingTo?.commentId !== parentComment.ID) return null;

    return (
      <div className="mt-4">
        <div className="flex gap-2 sm:gap-3">
          <div className="w-10 h-10 sm:w-8 sm:h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
            {avatar ? (
              <img
                src={avatar}
                alt={currUsername}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-xs font-semibold">
                {currUsername?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-blue-500 mb-2">
              {t("replying_to", { username: replyingTo?.userName })}
            </div>
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={t("reply_placeholder", {
                username: replyingTo?.userName,
              })}
              className="w-full border-0 border-b-2 border-gray-200 dark:border-gray-600 bg-transparent p-0 pb-2 focus:outline-none focus:border-blue-500 dark:text-white resize-none text-sm"
              rows={3}
            />
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 mt-3">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {t("character_count", { count: newComment.length })}
              </span>
              <div className="flex gap-2 w-full sm:w-auto">
                <button
                  onClick={() => {
                    setNewComment("");
                    setReplyingTo(null);
                  }}
                  className="flex-1 sm:flex-none px-3 py-2 sm:px-4 text-xs sm:text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={submitComment}
                  disabled={
                    submitting ||
                    newComment.trim() === "" ||
                    newComment.length > 500
                  }
                  className="flex-1 sm:flex-none px-3 py-2 sm:px-4 text-xs sm:text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? t("posting") : t("reply")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCommentItem = (comment: Comment, isReply: boolean = false) => {
    return (
      <div key={comment.ID} className={isReply ? "ml-6 sm:ml-12" : ""}>
        <div className="flex gap-2 sm:gap-3">
          <div
            className={
              (isReply ? "w-6 h-6" : "w-10 h-10") +
              "  bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
            }
          >
            {comment.User?.avatar_url ? (
              <img
                src={comment.User?.avatar_url}
                alt={comment.User?.user_name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-xs font-semibold">
                {comment.User?.user_name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-2">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                {comment.User?.user_name}
              </h4>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatDate2(comment.CreatedAt)}
              </span>
            </div>

            <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed  whitespace-pre-wrap break-words">
              {renderContentWithMentions(comment.content)}
            </p>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                onClick={() => {
                  setReplyingTo({
                    commentId: comment.ID,
                    parentId: isReply ? comment.parent_id : comment.ID,
                    userName: comment.User?.user_name,
                    UserID: comment.user_id,
                  });
                }}
                className="text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 px-2 py-1.5 sm:px-3 sm:py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {t("reply")}
              </button>

              {canDeleteComment(comment) ? (
                <button
                  onClick={() => handleDeleteComment(comment.ID)}
                  className="text-xs font-medium text-red-500 hover:text-red-700 px-2 py-1.5 sm:px-3 sm:py-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  {t("delete")}
                </button>
              ) : (
                <button
                  onClick={() => handleOpenReportModal(comment.ID)}
                  className="text-xs font-medium text-gray-500 hover:text-gray-700 px-2 py-1.5 sm:px-3 sm:py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  {t("report")}
                </button>
              )}
            </div>
          </div>
        </div>
        {renderReplyForm(comment)}
      </div>
    );
  };

  const flattenReplies = (replies: Comment[]): Comment[] => {
    const flattened: Comment[] = [];

    const processReplies = (replyList: Comment[]) => {
      replyList.forEach((reply) => {
        flattened.push(reply);
        if (reply.Replies && reply.Replies.length > 0) {
          processReplies(reply.Replies);
        }
      });
    };

    processReplies(replies);
    return flattened;
  };

  const countAllComments = (comments: Comment[]): number => {
    let count = comments.length;
    comments.forEach((comment) => {
      if (comment.Replies && comment.Replies.length > 0) {
        count += countAllComments(comment.Replies);
      }
    });
    return count;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          <span className="text-gray-600 dark:text-gray-400">
            {t("loading_comments")}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-2 py-4 bg-white dark:bg-gray-900">
      <div className="mb-6">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2">
          {t("comments_header", { count: countAllComments(comments) })}
        </h3>
      </div>

      {!replyingTo && (
        <div className="mb-8">
          <div className="flex gap-2 sm:gap-3">
            <div className="w-10 h-10  bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
              {avatar ? (
                <img
                  src={avatar}
                  alt={currUsername}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white text-xs font-semibold">
                  {currUsername?.charAt(0)?.toUpperCase() || "U"}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t("add_public_comment")}
                className="w-full border-0 border-b-2 border-gray-200 dark:border-gray-600 bg-transparent p-0 pb-2 focus:outline-none focus:border-blue-500 dark:text-white resize-none"
                rows={1}
                disabled={submitting}
                onFocus={(e) => (e.target.rows = 3)}
                onBlur={(e) => newComment.trim() === "" && (e.target.rows = 1)}
              />
              {newComment.trim() !== "" && (
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-3">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {t("character_count", { count: newComment.length })}
                  </span>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => setNewComment("")}
                      className="flex-1 sm:flex-none px-3 py-2 sm:px-4 text-xs sm:text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      onClick={submitComment}
                      disabled={
                        submitting ||
                        newComment.trim() === "" ||
                        newComment.length > 500
                      }
                      className="flex-1 sm:flex-none px-3 py-2 sm:px-4 text-xs sm:text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {submitting ? t("posting") : t("post_comment")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {comments.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              {t("no_comments_title")}
            </p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
              {t("no_comments_subtitle")}
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const allReplies = comment.Replies
              ? flattenReplies(comment.Replies)
              : [];

            return (
              <div key={comment.ID} className="space-y-4">
                {renderCommentItem(comment, false)}
                {allReplies.map((reply) => renderCommentItem(reply, true))}
              </div>
            );
          })
        )}
      </div>

      <CommentReportModal
        commentId={reportingComment}
        isOpen={showReportModal}
        onCancel={handleCloseReportModal}
        onSubmit={handleReportComment}
      />
    </div>
  );
};

export default CommentBox;
