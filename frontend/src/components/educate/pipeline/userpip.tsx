import React from "react";
import {
  XCircleIcon,
  ArchiveBoxIcon,
  TrashIcon,
  CheckIcon,
} from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";

const statusColorMap: Record<string, string> = {
  draft: "bg-gray-500",
  pending_approval: "bg-blue-500",
  published: "bg-green-500",
  rejected: "bg-red-500",
  archived: "bg-yellow-600",
  deleted: "bg-gray-400",
  revision_requested: "bg-orange-500",
};

type StatusLog = {
  ID: number;
  from_status_id: number;
  to_status_id: number;
  CreatedAt: string;
  FromStatus: {
    name: string;
  };
  ToStatus: {
    name: string;
  };
  reason: string;
};

type Props = {
  logs: StatusLog[];
};

export default function ArticlePipeline({ logs }: Props) {
  const {t} = useTranslation("card_writer");
  if (!logs || logs.length === 0) {
    return <div className="text-gray-500 dark:text-gray-400 p-4 text-center">ไม่มีข้อมูล</div>;
  }

  const sortedLogs = [...logs].sort(
    (a, b) => new Date(a.CreatedAt).getTime() - new Date(b.CreatedAt).getTime()
  );

  const actualChanges = sortedLogs.filter(
    (log) => log.from_status_id !== log.to_status_id
  );

  const steps =
    actualChanges.length > 0
      ? [
          actualChanges[0]?.from_status_id,
          ...actualChanges.map((log) => log.to_status_id),
        ]
      : [sortedLogs[0]?.from_status_id];

  return (
    <div className="w-full max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row items-center sm:items-center space-y-4 sm:space-y-0 sm:space-x-4 md:space-x-6 overflow-x-auto p-4 no-scrollbar">
        {steps.map((statusId, index) => {
          let statusName = "";
          let timestamp = "";

          if (actualChanges.length === 0) {
            statusName = sortedLogs[0]?.FromStatus?.name || "";
          } else if (index === 0) {
            statusName = actualChanges[0]?.FromStatus?.name || "";
          } else {
            statusName = actualChanges[index - 1]?.ToStatus?.name || "";
            timestamp = actualChanges[index - 1]?.CreatedAt || "";
          }
          const thaiStatusName =  t(`card_writer:status_${statusId}`);
      
          const statusColor = statusColorMap[statusName] || "bg-blue-500";
          const isCurrentStatus = index === steps.length - 1;

          // สถานะที่กำลังรออยู่ (ให้หมุน)
          const shouldSpin =
            isCurrentStatus &&
            ["pending_approval", "revision_requested"].includes(statusName);

          // สถานะที่เสร็จแล้ว (ให้แสดงติ๊ก)
          const shouldShowCheck =
            !isCurrentStatus &&
            !["rejected", "archived", "deleted", "published"].includes(
              statusName
            );

          // สถานะพิเศษที่แสดงไอคอนเฉพาะ
          const shouldShowIcon = ["rejected", "archived", "deleted"].includes(
            statusName
          );

          return (
            <React.Fragment key={index}>
              <div className="flex flex-col items-center min-w-[60px] sm:min-w-[80px] max-w-[120px] space-y-1 relative">
                <div className="relative flex items-center justify-center">
                  <div
                    className={`w-8 h-8 rounded-full text-white flex items-center justify-center text-sm font-medium ${statusColor}`}
                  >
                    {shouldShowIcon && statusName === "rejected" ? (
                      <XCircleIcon className="w-4 h-4" />
                    ) : shouldShowCheck ||
                      (!isCurrentStatus && !shouldShowIcon) ? (
                      <CheckIcon className="w-4 h-4" />
                    ) : shouldSpin ? (
                      <div className="w-3 h-3 border-2 border-white dark:border-gray-200 border-t-transparent animate-spin rounded-full" />
                    ) : (
                      <div className="w-2 h-2 bg-white dark:bg-gray-200 rounded-full" />
                    )}
                  </div>

                  {shouldShowIcon && statusName !== "rejected" && (
                    <div className="absolute -top-2 -right-2 w-4 h-4">
                      {statusName === "archived" && (
                        <ArchiveBoxIcon className="text-yellow-600 dark:text-yellow-400" />
                      )}
                      {statusName === "deleted" && (
                        <TrashIcon className="text-gray-500 dark:text-gray-400" />
                      )}
                    </div>
                  )}
                </div>

                <div className="text-xs sm:text-sm text-center max-w-full line-clamp-2 break-words text-gray-800 dark:text-gray-200">
                  {thaiStatusName}
                </div>

                {timestamp ? (
                  <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                    {new Date(timestamp).toLocaleString("th-TH", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                ) : (
                  <div className="text-xs invisible">00/00/0000 00:00</div>
                )}

                <div
                  className="text-[11px] text-gray-700 dark:text-gray-300 text-center italic max-w-[120px] line-clamp-2 overflow-hidden sm:min-h-[2.75rem]"
                  title={actualChanges[index - 1]?.reason}
                >
                  {actualChanges[index - 1]?.reason?.trim() ? (
                    actualChanges[index - 1].reason
                  ) : (
                    <span className="hidden sm:invisible ">
                      บรรทัดที่หนึ่ง
                      <br />
                      บรรทัดที่สอง
                    </span>
                  )}
                </div>
              </div>

              {index !== steps.length - 1 && (
                <div className="w-1 sm:w-12 h-4 sm:h-1 bg-gray-300 dark:bg-gray-600 rounded mt-2 sm:mt-4 mx-auto sm:mx-0"></div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}