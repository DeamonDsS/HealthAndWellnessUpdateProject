// file: RequestModal.tsx

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { getStatusBadge } from "./Badget";

interface RequestModalProps {
  request: any;
  onClose: () => void;
  onApprove: (id: number, request: any) => Promise<void>;
  onReject: (id: number, request: any) => Promise<void>;
}

export const RequestModal: React.FC<RequestModalProps> = ({ request, onClose, onApprove, onReject }) => {
  const [actionLoading, setActionLoading] = useState<'approving' | 'rejecting' | null>(null);

  const handleAction = async (action: 'approving' | 'rejecting') => {
    if (!request) return;
    setActionLoading(action);
    try {
      if (action === 'approving') await onApprove(request.ID, request);
      if (action === 'rejecting') await onReject(request.ID, request);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">รายละเอียดคำขอ</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"><X className="w-6 h-6" /></button>
            </div>

            {/* Content */}
            <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">หัวข้อ</label>
                <p className="text-gray-900 dark:text-gray-100 font-semibold text-lg">{request.title}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">รายละเอียด</label>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{request.description}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div><label className="text-sm text-gray-500 dark:text-gray-400">สถานะ</label>{getStatusBadge(request.Status.name)}</div>
                <div><label className="text-sm text-gray-500 dark:text-gray-400">ผู้ขอ</label><p className="font-medium">User #{request.user_id}</p></div>
                <div><label className="text-sm text-gray-500 dark:text-gray-400">วันที่ขอ</label><p className="font-medium">{new Date(request.CreatedAt).toLocaleString('th-TH')}</p></div>
                <div><label className="text-sm text-gray-500 dark:text-gray-400">รหัสคำขอ</label><p className="font-medium">#{request.ID}</p></div>
              </div>
            </div>

            {/* Footer Actions */}
            {request.Status.name === 'training_pending' && (
              <div className="p-4 sm:p-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <button onClick={() => handleAction('approving')} disabled={!!actionLoading} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60">
                  {actionLoading === 'approving' ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />} อนุมัติ
                </button>
                <button onClick={() => handleAction('rejecting')} disabled={!!actionLoading} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60">
                  {actionLoading === 'rejecting' ? <RefreshCw className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />} ปฏิเสธ
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
