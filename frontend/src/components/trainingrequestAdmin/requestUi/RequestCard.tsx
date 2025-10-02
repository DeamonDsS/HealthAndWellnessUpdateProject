// file: RequestCard.tsx
import React, { useState } from "react";
import { motion } from "framer-motion";
import { User, Calendar, Eye, Trash2, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { getStatusBadge } from "./Badget";

interface RequestCardProps {
  request: any;
  onViewDetails: () => void;
  onApprove: () => void;
  onReject: () => void;
  onDelete: () => void;
  showActions: boolean;
  isManageTab: boolean;
}

export const RequestCard: React.FC<RequestCardProps> = ({ request, onViewDetails, onApprove, onReject, onDelete, showActions, isManageTab }) => {
  const [actionLoading, setActionLoading] = useState<'approving' | 'rejecting' | 'deleting' | null>(null);

  const handleAction = async (action: 'approving' | 'rejecting' | 'deleting') => {
    if (!request || typeof request.ID !== 'number') {
      console.error("Invalid request ID");
      return;
    }

    setActionLoading(action);
    try {
      if (action === 'approving') await onApprove();
      if (action === 'rejecting') await onReject();
      if (action === 'deleting') await onDelete();
    } finally {
      setActionLoading(null);
    }
  };

  const ActionButton = ({ icon, text, className, loading, actionType }: any) => (
    <button
      onClick={() => handleAction(actionType)}
      disabled={!!loading || !request || typeof request.ID !== 'number'}
      // Added w-full mb-1 for better mobile stacking/wrapping
      className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors disabled:opacity-60 disabled:cursor-wait w-full ${className}`}
    >
      {loading === actionType ? <RefreshCw className="w-4 h-4 animate-spin" /> : icon}
      <span>{text}</span>
    </button>
  );

    return (
        <motion.div
          layout
          variants={{ hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1 } }}
          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 sm:p-5 hover:shadow-md transition-shadow duration-200"
        >
          {/* Main container: stack vertically on mobile, row on sm screens */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
            
            {/* Left Side (Text Content) - CRITICAL FIX: flex-1 min-w-0 */}
            <div className="flex-1 min-w-0"> 
              <div className="flex items-center gap-3 mb-2">
                {getStatusBadge(request.Status.name)}
                <h3 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-100 line-clamp-1">
                  {request.title}
                </h3>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">
                {request.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /><span>User: #{request.user_id}</span></div>
                <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /><span>{new Date(request.CreatedAt).toLocaleDateString('th-TH')}</span></div>
              </div>
            </div>
    
            {/* Right Side - Actions - FIX: Ensure buttons use full width on mobile */}
            {/* Changed container to flex-col on mobile and flex-row on sm screens for better stacking */}
            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-end sm:items-center gap-2 pt-2 sm:pt-0 border-t sm:border-none border-gray-100 dark:border-gray-700">
              
              {/* View Details Button */}
              <button onClick={onViewDetails} className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors">
                <Eye className="w-4 h-4" />
                <span>ดู</span>
              </button>

              {showActions && !isManageTab && (
                <>
                    {/* Wrap Approve/Reject in a separate container to force them to the same line if possible, or stack. */}
                    {/* Flex row on mobile, full width */}
                    <div className="w-full flex gap-2">
                        <ActionButton actionType="approving" loading={actionLoading} icon={<CheckCircle className="w-4 h-4" />} text="อนุมัติ" className="bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/50 dark:text-green-300 dark:hover:bg-green-900" />
                        <ActionButton actionType="rejecting" loading={actionLoading} icon={<XCircle className="w-4 h-4" />} text="ปฏิเสธ" className="bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/50 dark:text-red-300 dark:hover:bg-red-900" />
                    </div>
                </>
              )}
              {isManageTab && (
                <ActionButton actionType="deleting" loading={actionLoading} icon={<Trash2 className="w-4 h-4" />} text="ลบ" className="bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/50 dark:text-red-300 dark:hover:bg-red-900" />
              )}
            </div>
          </div>
        </motion.div>
      );
};