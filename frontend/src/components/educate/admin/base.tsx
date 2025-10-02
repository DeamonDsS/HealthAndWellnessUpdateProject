import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Archive,
  RefreshCw,
} from "lucide-react";

import {
  FileText,
  FileImage,
  FileVideo,
  FileArchive,
  FileAudio,
  File,
} from "lucide-react";
import i18n from "../../../i18n";



export const getStatusColor = (statusId: number) => {
  switch (statusId) {
    case 3:
    case 9:
      return "bg-green-100 text-green-800"; // published
    case 1:
      return "bg-yellow-100 text-yellow-800"; // draft
    case 2:
      return "bg-blue-100 text-blue-800"; // review
    case 4:
      return "bg-gray-100 text-gray-800"; // archived
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getStatusIcon = (statusId: number) => {
  switch (statusId) {
    case 1:
      return <Clock className="w-4 h-4" />; // draft
    case 2:
      return <AlertCircle className="w-4 h-4" />; // review
    case 3:
      return <CheckCircle className="w-4 h-4" />; // published
    case 4:
      return <XCircle className="w-4 h-4" />; //reject
    case 5:
      return <Archive className="w-4 h-4" />; // archived
    case 7:
      return <RefreshCw className="w-4 h-4" />; //need vison
    case 8:
      return <AlertCircle className="w-4 h-4" />; //report peding
    case 9:
      return <CheckCircle className="w-4 h-4" />; //report done
    case 10:
      return <XCircle className="w-4 h-4" />; //report reject
    default:
      return <Clock className="w-4 h-4" />;
  }
};

export const getStatusText = (statusId: number) => {
  switch (statusId) {
    case 3:
      return "Published";
    case 1:
      return "Draft";
    case 2:
      return "Review";
    case 4:
      return "Rejected";
    case 5:
      return "Archived";
    case 7:
      return "Pending Revison";
    case 8:
      return "Pending";
    case 9:
      return "Done";
    case 10:
      return "Rejected";
    default:
      return "Unknown";
  }
};

export  const formatDate = (dateString: string | undefined) => {
  const DateString = dateString ?? "";
  if (!DateString) return "-"; 
    return new Date(DateString).toLocaleDateString(
      i18n.language === "th" ? "th-TH" : "en-US",
      {
        year: "numeric",
        month: "short",
        day: "numeric",
      }
    );
  };

export const formatDate2 = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diff < 60) return "เมื่อสักครู่";
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ชั่วโมงที่แล้ว`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} วันที่แล้ว`;
  return date.toLocaleDateString('th-TH');
};

export const formatNumber = (num: number): string => {
  if (num >= 1000) {
    return Intl.NumberFormat("en", {
      notation: "compact",
      compactDisplay: "short",
    }).format(num);
  }
  return num.toString();
};

export const getFileName = (file_url?: string): string => {
  try {
    const segments = file_url?.split("_");
    return decodeURIComponent(segments[segments.length - 1]);
  } catch {
    return "ไม่สามารถอ่านชื่อไฟล์ได้";
  }
};

export const getFileIcon = (file_url: string) => {
  if (!file_url) return <File className="w-6 h-6 text-gray-400" />;

  const extension = file_url.split(".").pop()?.toLowerCase() || "";

  if (extension === "pdf") return <FileText className="w-6 h-6 text-red-500" />;
  if (["doc", "docx","pptx"].includes(extension))
    return <FileText className="w-6 h-6 text-blue-600" />;
  if (["xls", "xlsx"].includes(extension))
    return <FileText className="w-6 h-6 text-green-600" />;
  if (["jpg", "jpeg", "png", "gif", "svg"].includes(extension))
    return <FileImage className="w-6 h-6 text-yellow-500" />;
  if (["mp4", "avi", "mov"].includes(extension))
    return <FileVideo className="w-6 h-6 text-purple-500" />;
  if (["zip", "rar", "7z"].includes(extension))
    return <FileArchive className="w-6 h-6 text-gray-500" />;
  if (["mp3", "wav", "aac"].includes(extension))
    return <FileAudio className="w-6 h-6 text-pink-500" />;
  return <File className="w-6 h-6 text-gray-400" />;
};

export const getFileTypeColor = (file_url: string): string => {
  if (!file_url) return "border-gray-300 bg-white dark:bg-gray-800";

  const extension = file_url.split(".").pop()?.toLowerCase() || "";

  if (extension === "pdf") return "border-red-500 bg-red-50";
  if (["doc", "docx","pptx"].includes(extension)) return "border-blue-500 bg-blue-50";
  if (["xls", "xlsx"].includes(extension))
    return "border-green-500 bg-green-50";
  if (["jpg", "jpeg", "png", "gif"].includes(extension))
    return "border-yellow-500 bg-yellow-50";
  if (["mp4", "avi", "mov"].includes(extension))
    return "border-purple-500 bg-purple-50";
  if (["zip", "rar", "7z"].includes(extension))
    return "border-gray-500 bg-gray-50";
  if (["mp3", "wav", "aac"].includes(extension))
    return "border-pink-500 bg-pink-50";

  return "border-gray-300 bg-white dark:bg-gray-800";
};