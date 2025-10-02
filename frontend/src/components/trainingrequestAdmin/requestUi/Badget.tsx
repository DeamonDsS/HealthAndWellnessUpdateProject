// file: statusUtils.tsx
import { Clock, CheckCircle, XCircle } from "lucide-react";

const statusConfig = {
  training_pending: { icon: Clock, class: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300', text: 'รออนุมัติ' },
  training_approved: { icon: CheckCircle, class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300', text: 'อนุมัติแล้ว' },
  training_rejected: { icon: XCircle, class: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300', text: 'ปฏิเสธ' },
};

export const getStatusBadge = (statusName: string) => {
  const config = statusConfig[statusName as keyof typeof statusConfig] || statusConfig.training_pending;
  const IconComponent = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.class}`}>
      <IconComponent className="w-3.5 h-3.5" />
      {config.text}
    </span>
  );
};
