import React from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
interface ReportResolveModalProps {
  visible: boolean;
  actionType: "resolve" | "report reject";
  reportDetails: {
    contentType: string;
    violationReason: string;
    customReason: string;
    actionType: string; // "delete" | "edit"
  };
  setReportDetails: (details: {
    contentType: string;
    violationReason: string;
    customReason: string;
    actionType: string;
  }) => void;
  onCancel: () => void;
  onSubmit: () => void;
  // แก้ไข type ให้รองรับทั้ง string และ array
  presetReason?: string | (undefined | string)[]; // รองรับทั้ง string และ array
  presetReportType?: string; // ประเภทการรายงานที่ส่งมา
}

const ReportResolveModal: React.FC<ReportResolveModalProps> = ({
  visible,
  actionType,
  reportDetails,
  setReportDetails,
  onCancel,
  onSubmit,
  presetReason = "",
  presetReportType = "",
}) => {
  if (!visible) return null;

  const isResolveAction = actionType === "resolve";
  const modalTitle = isResolveAction ? "ระบุการดำเนินการ" : "ปฏิเสธรายงาน";
  const submitButtonText = isResolveAction ? "ดำเนินการ" : "ปฏิเสธรายงาน";
  const submitButtonColor = isResolveAction
    ? "bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
    : "bg-gray-600 hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-800";

  // กำหนด content type จาก reportType ที่ส่งมา
  const contentType = presetReportType === "article" ? "บทความ" : "ความคิดเห็น";

  // จัดการ presetReason ให้เป็น string เสมอ
  const formattedPresetReason = Array.isArray(presetReason)
    ? presetReason.filter(Boolean).join(", ")
    : presetReason || "";

  const handleSubmit = () => {
    if (
      isResolveAction &&
      contentType === "บทความ" &&
      !reportDetails.actionType
    ) {
      toast.error("กรุณาเลือกการดำเนินการ");
      return;
    }
    if (
      reportDetails.violationReason === "custom" &&
      !reportDetails.customReason.trim()
    ) {
      toast.error("กรุณาระบุเหตุผลการแจ้งเตือน");
      return;
    }
    onSubmit();
  };

  return (
    <div className="fixed inset-[-15px] bg-black bg-opacity-50 flex flex-wrap items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 overflow-hidden break-words border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{modalTitle}</h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* แสดงข้อมูลที่ส่งมา */}
          <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-md border border-blue-200 dark:border-blue-900">
            <h4 className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-2">
              ข้อมูลการรายงาน
            </h4>
            <div className="text-sm text-blue-800 dark:text-blue-300">
              <p>
                <strong>ประเภทเนื้อหา:</strong> {contentType}
              </p>
              <p>
                <strong>เหตุผลการรายงาน:</strong> {formattedPresetReason}
              </p>
            </div>
          </div>

          {/* Action Type Selection - เฉพาะ resolve และ เป็นบทความ */}
          {isResolveAction && contentType === "บทความ" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                การดำเนินการ <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="actionType"
                    value="delete"
                    checked={reportDetails.actionType === "delete"}
                    onChange={(e) =>
                      setReportDetails({
                        ...reportDetails,
                        actionType: e.target.value,
                      })
                    }
                    className="mr-2 text-red-600 focus:ring-red-500 dark:text-red-400 dark:focus:ring-red-400"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-200">
                    <strong className="text-red-600 dark:text-red-400">ลบบทความ</strong> -
                    บทความมีเนื้อหาไม่เหมาะสมและจะถูกลบทิ้ง
                  </span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="actionType"
                    value="edit"
                    checked={reportDetails.actionType === "edit"}
                    onChange={(e) =>
                      setReportDetails({
                        ...reportDetails,
                        actionType: e.target.value,
                      })
                    }
                    className="mr-2 text-yellow-600 focus:ring-yellow-500 dark:text-yellow-400 dark:focus:ring-yellow-400"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-200">
                    <strong className="text-yellow-600 dark:text-yellow-400">อนุญาตให้แก้ไข</strong>{" "}
                    - ให้เจ้าของแก้ไขเนื้อหาและส่งกลับมาใหม่
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Custom Notification Option */}
          {isResolveAction && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                การแจ้งเตือน
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="notificationType"
                    value="preset"
                    checked={reportDetails.violationReason !== "custom"}
                    onChange={() =>
                      setReportDetails({
                        ...reportDetails,
                        violationReason: "preset",
                        customReason: "",
                      })
                    }
                    className="mr-2 text-blue-600 focus:ring-blue-500 dark:text-blue-400 dark:focus:ring-blue-400"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-200">
                    ใช้เหตุผลจากการรายงาน:{" "}
                    <strong>"{formattedPresetReason}"</strong>
                  </span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="notificationType"
                    value="custom"
                    checked={reportDetails.violationReason === "custom"}
                    onChange={() =>
                      setReportDetails({
                        ...reportDetails,
                        violationReason: "custom",
                      })
                    }
                    className="mr-2 text-purple-600 focus:ring-purple-500 dark:text-purple-400 dark:focus:ring-purple-400"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-200">
                    <strong className="text-purple-600 dark:text-purple-400">กำหนดข้อความเอง</strong>
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Custom Notification Input */}
          {isResolveAction && reportDetails.violationReason === "custom" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                ข้อความแจ้งเตือน <span className="text-red-500">*</span>
              </label>
              <textarea
                value={reportDetails.customReason}
                onChange={(e) =>
                  setReportDetails({
                    ...reportDetails,
                    customReason: e.target.value,
                  })
                }
                placeholder="กรุณาระบุข้อความที่จะแจ้งเตือน..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                rows={3}
                required
              />
            </div>
          )}

          {/* Information Text */}
          <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md border border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-normal break-words">
              {isResolveAction ? (
                <>
                  <strong>การดำเนินการ:</strong>{" "}
                  ระบบจะส่งการแจ้งเตือนไปยังผู้รายงานเพื่อแจ้งผลการตรวจสอบ
                  {contentType === "บทความ" &&
                    reportDetails.actionType === "delete" && (
                      <span className="block mt-1 text-red-600 dark:text-red-400">
                        • บทความจะถูกลบและเจ้าของจะได้รับแจ้งเตือน
                      </span>
                    )}
                  {contentType === "บทความ" &&
                    reportDetails.actionType === "edit" && (
                      <span className="block mt-1 text-yellow-600 dark:text-yellow-400">
                        • เจ้าของจะได้รับแจ้งให้แก้ไขเนื้อหาและส่งกลับมาใหม่
                      </span>
                    )}
                  {contentType === "ความคิดเห็น" && (
                    <span className="block mt-1 text-red-600 dark:text-red-400">
                      • ความคิดเห็นจะถูกลบและเจ้าของจะได้รับแจ้งเตือน
                    </span>
                  )}
                </>
              ) : (
                <>
                  <strong>การปฏิเสธ:</strong>{" "}
                  ระบบจะส่งการแจ้งเตือนไปยังผู้รายงานว่าไม่พบการกระทำผิดและเจ้าของเนื้อหาจะได้รับแจ้งว่ามีการรายงานแต่ไม่มีปัญหา
                </>
              )}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            className={`flex-1 px-4 py-2 rounded-md text-white transition-colors ${submitButtonColor}`}
          >
            {submitButtonText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportResolveModal;