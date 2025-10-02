import { useState } from "react";
import {
  XCircle,
  RefreshCw,
  Trash2,
  Archive,
  RotateCcw,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";
import { reportData } from "../../../interface/report";
import { UpdateStatusReportById } from "../../../services/report";
import { DeleteComment } from "../../../services/comment";
import { UpdateArticle, DeleteArticleById } from "../../../services/articles";
import RejectModal from "./ReasonModal";
import ReportResolveModal from "./ReportResolveModal";
import { ArticleDataPost } from "../../../interface/articles";
import { useUserID } from "../../pub/decodetoken";
import { CreateNotification } from "../../../services/notification";
import { useTranslation } from "react-i18next";
import DeletePopUp from "../../pub/deletePopUP";

type Props = {
  targetId?: string | string[];
  nexttargetId?: number | (undefined | number)[] | undefined;
  ownerID?: number | (undefined | number)[] | undefined;
  reporterID?: number | (undefined | number)[] | undefined;
  articleName?: string | (undefined | string)[] | undefined;
  reasonReport?: string | (undefined | string)[];
  reportType?: string;
  actionType:
    | "reject"
    | "need revision"
    | "archive"
    | "delete"
    | "archive2"
    | "delete2"
    | "restore"
    | "restore2"
    | "publish"
    | "report reject"
    | "resolve";
  isButton: boolean;
};

export default function ChangeStatusButton({
  targetId,
  reportType,
  nexttargetId,
  ownerID,
  reporterID,
  articleName,
  actionType,
  isButton,
  reasonReport,
}: Props) {
  const { t } = useTranslation("change_status_button");
  const [showConfirmModal, setShowConfirmModal] = useState(false); 
  const [open, setOpen] = useState(false);
  const [reportResolveOpen, setReportResolveOpen] = useState(false)
 const isConfirmRequired = ["delete", "delete2"].includes(actionType);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;

  const getReasonString = (
    reason?: string | (undefined | string)[]
  ): string => {
    if (!reason) return t("no_reason_provided");
    if (Array.isArray(reason)) {
      const filtered = reason.filter(
        (r): r is string => typeof r === "string" && r.trim() !== ""
      );
      return filtered.length > 0
        ? [...new Set(filtered)].join(", ")
        : t("no_reason_provided");
    }
    return reason || t("no_reason_provided");
  };

  const reasonString = getReasonString(reasonReport);

  const [reportDetails, setReportDetails] = useState({
    contentType:
      reportType === "article"
        ? "content_type_article"
        : "content_type_comment",
    violationReason: "preset",
    customReason: "",
    actionType: "",
  });

  const [reason, setReason] = useState("");
  const currUserId = useUserID();
  const isReasonRequired =
    actionType === "reject" || actionType === "need revision";
  const isReportAction =
    actionType === "resolve" || actionType === "report reject";

  const onSubmit = async () => {
    if (isReasonRequired && !reason.trim())
      return toast.error(t("reason_required"));

    try {
      if (Array.isArray(targetId)) {
        await handleBulkAction(targetId);
      } else {
        await handleAction(targetId);
      }
      toast.success(getSuccessMessage(actionType));

      setOpen(false);
      setReportResolveOpen(false);
      setReportDetails({
        contentType:
          reportType === "article"
            ? "content_type_article"
            : "content_type_comment",
        violationReason: "preset",
        customReason: "",
        actionType: "",
      });
      setShowConfirmModal(false);
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error: any) {
      toast.error(t("error_prefix", { error: error.message }));
    }
  };

  async function handleAction(id?: string | number | null) {
    if (!id) throw new Error(t("missing_id_error"));
    return processAction(
      id,
      nexttargetId && !Array.isArray(nexttargetId) ? nexttargetId : undefined,
      ownerID && !Array.isArray(ownerID) ? ownerID : undefined,
      reporterID && !Array.isArray(reporterID) ? reporterID : undefined,
      articleName && !Array.isArray(articleName) ? articleName : undefined,
      reasonString
    );
  }

  async function handleBulkAction(ids: (string | number | null)[]) {
    const filteredIds = [
      ...new Set(ids.filter(Boolean).map((v) => String(v).trim())),
    ];
    await Promise.allSettled(
      filteredIds.map((id, index) =>
        processAction(
          id,
          Array.isArray(nexttargetId) ? nexttargetId[index] : nexttargetId,
          Array.isArray(ownerID) ? ownerID[index] : ownerID,
          Array.isArray(reporterID) ? reporterID[index] : reporterID,
          Array.isArray(articleName) ? articleName[index] : articleName,
          Array.isArray(reasonReport) ? reasonReport[index] : reasonString
        )
      )
    );
  }

  async function processAction(
    id: string | number,
    nexttargetId?: string | number,
    currentOwnerID?: number,
    currentReporterID?: number,
    currentArticleName?: string,
    currentReason?: string
  ) {
    const validId = String(id).trim();
    const validTargetId = nexttargetId ? String(nexttargetId).trim() : validId;
    const data: ArticleDataPost = { status_id: getStatusId(actionType) };
    const dataReport: reportData = { status_id: getStatusId(actionType) };

    if (isReasonRequired) {
      const params = new URLSearchParams({
        reject_reason: reason,
        saveLog: "false",
      });
      params.append(
        "Action",
        actionType === "need revision" ? "revision" : "reject"
      );
      const notificationContent = {
        key:
          actionType === "need revision"
            ? "notification_revision"
            : "notification_reject",
        options: {
          articleName: currentArticleName,
          reason,
        },
      };

      await CreateNotification({
        content: JSON.stringify(notificationContent),
        target_id: Number(validTargetId),
        user_id: Number(currUserId),
        receiver_id: Number(currentOwnerID),
        target_type_id: 1,
        link: FNUrl + "/myarticles",
      });
      return UpdateArticle(validTargetId, data, params);
    }

    if (["archive", "delete"].includes(actionType)) {
      await UpdateArticle(validTargetId, data);
      return DeleteArticleById(
        Number(validTargetId),
        new URLSearchParams({ actionType })
      );
    }
    if (actionType === "restore") {
      await DeleteArticleById(
        Number(validTargetId),
        new URLSearchParams({ actionType })
      );
      return UpdateArticle(validTargetId, data);
    }

    if (["resolve", "report reject"].includes(actionType)) {
      const {
        contentType,
        violationReason,
        customReason,
        actionType: selectedAction,
      } = reportDetails;
      const finalReason =
        violationReason === "custom"
          ? customReason
          : currentReason || reasonString;
      const statusText = actionType === "resolve" ? "_resolved" : "_rejected";

      const notificationContent = {
        key: contentType + "_notification_report_status" + statusText,
      };
      await CreateNotification({
        content: JSON.stringify(notificationContent),
        target_id: Number(validTargetId),
        user_id: Number(currUserId),
        receiver_id: Number(currentReporterID),
        target_type_id: 4,
        link: "",
      });

      if (actionType === "resolve") {
        if (contentType === "content_type_article") {
          if (selectedAction === "delete") {
            await UpdateArticle(validTargetId, { status_id: 5 });
            await DeleteArticleById(
              Number(validTargetId),
              new URLSearchParams({ actionType: "archive" })
            );

            const notificationContent = {
              key: contentType + "_notification_content_deleted",
              options: {
                reason: finalReason,
              },
            };

            await CreateNotification({
              content: JSON.stringify(notificationContent),
              target_id: Number(id),
              user_id: Number(currUserId),
              receiver_id: Number(currentOwnerID),
              target_type_id: 4,
              link: "",
            });
          } else if (selectedAction === "edit") {
            await UpdateArticle(
              validTargetId,
              { status_id: 7 },
              new URLSearchParams({ actionType: "need revision" })
            );

            const notificationContent = {
              key: contentType + "_notification_content_revision",
              options: {
                reason: finalReason,
              },
            };

            await CreateNotification({
              content: JSON.stringify(notificationContent),
              target_id: Number(id),
              user_id: Number(currUserId),
              receiver_id: Number(currentOwnerID),
              target_type_id: 4,
              link: FNUrl + "/myarticles",
            });
          }
        } else if (contentType === t("content_type_comment")) {
          await DeleteComment(
            Number(validTargetId),
            new URLSearchParams({ actionType: "archive" })
          );

          await CreateNotification({
            content: contentType + "_notification_comment_no_violation",
            target_id: Number(id),
            user_id: Number(currUserId),
            receiver_id: Number(currentOwnerID),
            target_type_id: 4,
            link: "",
          });
        }

        const notificationContent = {
          key: contentType + "_notification_content_action_taken",
          options: {
            reason: finalReason,
          },
        };

        await CreateNotification({
          content: JSON.stringify(notificationContent),
          target_id: Number(validTargetId),
          user_id: Number(currUserId),
          receiver_id: Number(currentOwnerID),
          target_type_id: 4,
          link: FNUrl + "/myarticles",
        });
      }
      return UpdateStatusReportById(validId, dataReport);
    }

    if (["archive2", "delete2", "restore2"].includes(actionType)) {
      const cleanedActionType = actionType.slice(0, -1);
      return DeleteComment(
        Number(validTargetId),
        new URLSearchParams({ actionType: cleanedActionType })
      );
    }

    if (actionType === "publish") {
      const notificationContent = {
        key: "notification_publish",
        options: {
          articleName: currentArticleName,
        },
      };

      await CreateNotification({
        content: JSON.stringify(notificationContent),
        target_id: Number(validTargetId),
        user_id: Number(currUserId),
        receiver_id: Number(currentOwnerID),
        target_type_id: 1,
        link: FNUrl + "/myarticles",
      });
      const params = new URLSearchParams({
        reject_reason: reason,
        saveLog: "false",
        Action: "approve",
      });
      return UpdateArticle(validTargetId, data, params);
    }
  }

  const getStatusId = (type: Props["actionType"]) => {
    switch (type) {
      case "reject":
        return 4;
      case "need revision":
        return 7;
      case "archive":
        return 5;
      case "delete":
        return 6;
      case "restore":
        return 1;
      case "publish":
        return 3;
      case "resolve":
        return 9;
      case "report reject":
        return 10;
      default:
        return 0;
    }
  };
  const getSuccessMessage = (type: Props["actionType"]) => {
    const keyMap: { [key: string]: string } = {
      reject: "success_reject",
      "need revision": "success_need_revision",
      archive: "success_archive",
      delete: "success_delete",
      restore: "success_restore",
      publish: "success_publish",
      resolve: "success_resolve",
      "report reject": "success_report_reject",
    };
    return t(keyMap[type] || "success_generic");
  };

  const getButtonLabel = (type: Props["actionType"]) => {
    const keyMap: { [key: string]: string } = {
      reject: "button_reject",
      "need revision": "button_need_revision",
      archive: "button_archive",
      archive2: "button_archive",
      delete: "button_delete",
      delete2: "button_delete",
      restore: "button_restore",
      restore2: "button_restore",
      publish: "button_publish",
      resolve: "button_resolve",
      "report reject": "button_report_reject",
    };
    return t(keyMap[type] || type);
  };

  const getIcon = () => {
    const iconClass = "dark:text-white";
    switch (actionType) {
      case "reject":
      case "report reject":
        return <XCircle size={18} className={iconClass} />;
      case "need revision":
        return <RefreshCw size={18} className={iconClass} />;
      case "archive":
      case "archive2":
        return <Archive size={18} className={iconClass} />;
      case "delete":
      case "delete2":
        return <Trash2 size={18} className={iconClass} />;
      case "restore":
      case "restore2":
        return <RotateCcw size={18} className={iconClass} />;
      case "publish":
      case "resolve":
        return <CheckCircle size={18} className={iconClass} />;
      default:
        return null;
    }
  };

  const handleConfirmAction = () => {
    setShowConfirmModal(false); // ปิด PopUp
    onSubmit(); // เรียกใช้ onSubmit เพื่อดำเนินการต่อ
  };

  const handleCancelConfirm = () => {
    setShowConfirmModal(false); // ยกเลิกการยืนยัน
  };

  return (
    <>
      {!isButton && (
        <button
          onClick={() => {
            if (isReasonRequired) setOpen(true);
            else if (isReportAction) setReportResolveOpen(true);
            else if (isConfirmRequired) setShowConfirmModal(true);
            else onSubmit();
          }}
          className={`
            p-1 rounded transition-colors
            bg-transparent border-none
            ${
              actionType === "reject" ||
              actionType === "delete" ||
              actionType === "delete2"
                ? "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900"
                : actionType === "need revision"
                ? "text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900"
                : actionType === "publish" || actionType === "resolve"
                ? "text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          aria-label={actionType}
          title={getButtonLabel(actionType)}
        >
          {getIcon()}
        </button>
      )}

      {isButton && (
        <button
          onClick={() => {
            if (isReasonRequired) setOpen(true);
            else if (isReportAction) setReportResolveOpen(true);
            else if (isConfirmRequired) setShowConfirmModal(true);
            else onSubmit();
          }}
          className={`px-4 py-2 rounded-lg text-white text-sm transition-colors ${
            actionType === "reject"
              ? "bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
              : actionType === "need revision"
              ? "bg-yellow-600 hover:bg-yellow-700 dark:bg-yellow-700 dark:hover:bg-yellow-800"
              : actionType === "publish"
              ? "bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
              : actionType === "delete" || actionType === "delete2"
              ? "bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
              : actionType === "resolve"
              ? "bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
              : actionType === "report reject"
              ? "bg-gray-600 hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-800"
              : "bg-gray-600 hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-800"
          }`}
        >
          {getButtonLabel(actionType)}
        </button>
      )}

      {isReasonRequired && (
        <RejectModal
          visible={open}
          reason={reason}
          setReason={setReason}
          onCancel={() => setOpen(false)}
          onSubmit={onSubmit}
        />
      )}

      {isReportAction && (
        <ReportResolveModal
          visible={reportResolveOpen}
          actionType={actionType}
          reportDetails={reportDetails}
          setReportDetails={setReportDetails}
          onCancel={() => setReportResolveOpen(false)}
          onSubmit={onSubmit}
          presetReason={reasonString}
          presetReportType={reportType}
        />
      )}

    {showConfirmModal && (
        <DeletePopUp
          onCancel={handleCancelConfirm} 
          onConfirm={handleConfirmAction}    
          message={actionType == "delete" ? t("delete_confirm_article") : t("delete_confirm_comment")} 
        />
      )}
      
    </>
  );
}
