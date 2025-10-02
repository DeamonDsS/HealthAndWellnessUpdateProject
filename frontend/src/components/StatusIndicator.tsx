// src/components/StatusIndicator.tsx

import { Loader, CheckCircle, AlertCircle } from "lucide-react";

interface StatusIndicatorProps {
  status: "loading" | "success" | "error";
  message: string;
  title?: string;
}

/**
 * A reusable component to display loading, success, or error states
 * with consistent styling, extracted from the LoginSuccess page.
 */
export function StatusIndicator({
  status,
  message,
  title = "กำลังตรวจสอบสิทธิ์",
}: StatusIndicatorProps) {
  const getIcon = () => {
    switch (status) {
      case "loading":
        return (
          <div className="relative">
            <Loader className="h-16 w-16 animate-spin text-blue-500" />
            <div className="absolute inset-0 h-16 w-16 animate-pulse rounded-full border-4 border-blue-200 dark:border-blue-800"></div>
          </div>
        );
      case "success":
        return <CheckCircle className="h-16 w-16 text-green-500" />;
      case "error":
        return <AlertCircle className="h-16 w-16 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "loading":
        return "text-blue-600 dark:text-blue-400";
      case "success":
        return "text-green-600 dark:text-green-400";
      case "error":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
      <div className="relative w-full max-w-md rounded-2xl bg-white/80 p-8 shadow-2xl backdrop-blur-lg dark:bg-gray-800/80">
        <div className="mb-8 text-center">
          <h1 className="bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-3xl font-bold text-transparent dark:from-white dark:to-gray-300">
            {title}
          </h1>
          <div className="mx-auto mt-2 h-1 w-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>
        </div>

        <div className="mb-8 flex justify-center">
          <div className="relative">{getIcon()}</div>
        </div>

        <div className="text-center">
          <p className={`text-lg font-medium ${getStatusColor()}`}>{message}</p>
          {status === "loading" && (
            <div className="mt-4 flex justify-center space-x-1">
              <div className="h-2 w-2 animate-bounce rounded-full bg-blue-500"></div>
              <div
                className="h-2 w-2 animate-bounce rounded-full bg-blue-500"
                style={{ animationDelay: "0.1s" }}
              ></div>
              <div
                className="h-2 w-2 animate-bounce rounded-full bg-blue-500"
                style={{ animationDelay: "0.2s" }}
              ></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
