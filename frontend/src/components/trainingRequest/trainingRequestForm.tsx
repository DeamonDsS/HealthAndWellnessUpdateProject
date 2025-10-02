import React, { useEffect, useState } from 'react';
import { Send, CheckCircle, Clock, XCircle, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { 
    TrainingRequestPayload, 
    TrainingRequestCreatePayload, 
    CreateTrainingRequest, 
    GetTrainingRequestByUserId 
} from '../../services/trainingrequest';
import { useUserID } from '../pub/decodetoken';
import { CreateNotification } from '../../services/notification';
import { useUserName } from '../pub/decodetoken';
import { useTheme } from '../../ThemeProvider'; // Hook สำหรับจัดการธีม

interface FormData {
  title: string;
  description: string;
}

interface FormErrors {
  title?: string;
  description?: string;
}

const TrainingRequestForm: React.FC = () => {
  const { theme } = useTheme(); // <-- ดึง theme มาใช้งาน
  const isDarkMode = theme === 'dark'; // <-- เช็คว่าเป็น Dark Mode หรือไม่

  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requests, setRequests] = useState<TrainingRequestPayload[]>([]);
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);
  const FNUrl = import.meta.env.VITE_FRONTEND_URL;
  const requestsPerPage = 3;

  const UserName = useUserName();
  const userId = useUserID() ?? "0";
    if (!userId) {
      alert("User ID is missing.");
      return null; 
    }
  const numericId = parseInt(userId);

  const handleReturn = () => {
    window.history.back();
  };

  useEffect(() => {
    const GetRequest = async () => {
      try {
        const data = await GetTrainingRequestByUserId(numericId);
        setRequests(data);
      } catch (error) {
        console.error("Failed to get requests:", error);
      }
    };

    if (numericId) {
      GetRequest();
    }
  }, [numericId]);

  const fetchRequests = async () => {
    try {
      const data = await GetTrainingRequestByUserId(numericId);
      setRequests(data);
    } catch (err) {
      console.error("Failed to fetch requests for user", err);
      setRequests([]);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    else if (formData.title.length < 3)
      newErrors.title = "Title must be at least 3 characters";

    if (!formData.description.trim())
      newErrors.description = "Description is required";
    else if (formData.description.length < 20)
      newErrors.description = "Description must be at least 20 characters";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);

    try {
      const payload: TrainingRequestCreatePayload = {
        title: formData.title,
        description: formData.description,
        user_id: numericId,
        status_id: 11,
      };

      const createdRequest = await CreateTrainingRequest(payload);
      await fetchRequests();
      setFormData({ title: "", description: "" });
      if (numericId != 1) {
        const notificationContent = {
          key: "project_request",
          options: {
            username: UserName,
          },
        };

        await CreateNotification({
          content: JSON.stringify(notificationContent),
          target_id: createdRequest.ID,
          user_id: numericId,
          receiver_id: 1,
          target_type_id: 9,
          link: FNUrl + "/admin/dashboard/request",
        });
      }
    } catch (err) {
      console.error("Failed to submit request", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const mapStatus = (status: { name: string; name_th: string }) => {
    switch (status.name) {
      case "training_pending":
        return "pending";
      case "training_approved":
        return "approved";
      case "training_rejected":
        return "rejected";
      default:
        return "pending";
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: {
        icon: Clock,
        class: isDarkMode 
          ? "bg-amber-900/50 text-amber-300 border-amber-700/50" 
          : "bg-amber-100 text-amber-800 border-amber-200",
        text: "Pending Review",
      },
      approved: {
        icon: CheckCircle,
        class: isDarkMode 
          ? "bg-emerald-900/50 text-emerald-300 border-emerald-700/50" 
          : "bg-emerald-100 text-emerald-800 border-emerald-200",
        text: "Approved",
      },
      rejected: {
        icon: XCircle,
        class: isDarkMode 
          ? "bg-red-900/50 text-red-300 border-red-700/50" 
          : "bg-red-100 text-red-800 border-red-200",
        text: "Rejected",
      },
    };
    const config = statusConfig[status as keyof typeof statusConfig];
    const IconComponent = config.icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${config.class}`}
      >
        <IconComponent className="w-3.5 h-3.5" />
        {config.text}
      </span>
    );
  };

  const filteredRequests = requests.filter((r) => {
    const mappedStatus = mapStatus(r.Status);
    return filter === "all" || mappedStatus === filter;
  });

  const totalPages = Math.ceil(filteredRequests.length / requestsPerPage);
  const startIndex = (currentPage - 1) * requestsPerPage;
  const endIndex = startIndex + requestsPerPage;
  const paginatedRequests = filteredRequests.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleFilterChange = (
    newFilter: "all" | "pending" | "approved" | "rejected"
  ) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  return (
    <div className={isDarkMode ? "bg-gray-900" : "bg-gradient-to-br from-blue-50 via-white to-purple-50"}>
      <div className="max-w-6xl mx-auto px-4 py-12">
        <button
          onClick={handleReturn}
          className={`mb-6 flex items-center gap-2 transition-colors duration-200 group ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-200" />
          <span className="font-medium">กลับไปหน้าหลัก</span>
        </button>

        <div className="text-center mb-12">
          <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            ส่งคำร้องสำหรับการจัดโครงการ
          </h1>
          <p className={`text-xl max-w-2xl mx-auto ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            ส่งคำขอโปรแกรมการฝึกสุขภาพและการออกกำลังกายเฉพาะบุคคลของคุณ
            เทรนเนอร์ผู้เชี่ยวชาญของเราจะตรวจสอบและอนุมัติโปรแกรมเฉพาะของคุณ
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Request Form */}
          <div className="space-y-8">
            <div className={`rounded-2xl shadow-xl p-8 ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'}`}>
              <h2 className={`text-2xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Submit New Request
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="title"
                    className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}
                  >
                    หัวข้อคำร้อง
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    placeholder="e.g., Weight Loss Program, Marathon Training"
                    className={`w-full px-4 py-3 rounded-lg border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.title
                        ? "border-red-500 bg-red-900/20 text-red-300 placeholder:text-red-400/70"
                        : isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder:text-gray-400 hover:border-gray-500"
                        : "border-gray-300 hover:border-gray-400 focus:border-blue-500"
                    }`}
                  />
                  {errors.title && (
                    <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                      <XCircle className="w-4 h-4" />
                      {errors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}
                  >
                    อธิบายเนื้อหาโครงการ
                  </label>
                  <textarea
                    id="description"
                    rows={6}
                    value={formData.description}
                    onChange={(e) =>
                      handleInputChange("description", e.target.value)
                    }
                    placeholder="Describe your fitness goals, current level, any limitations..."
                    className={`w-full px-4 py-3 rounded-lg border transition-all duration-200 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.description
                        ? "border-red-500 bg-red-900/20 text-red-300 placeholder:text-red-400/70"
                        : isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder:text-gray-400 hover:border-gray-500"
                        : "border-gray-300 hover:border-gray-400 focus:border-blue-500"
                    }`}
                  />
                  {errors.description && (
                    <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                      <XCircle className="w-4 h-4" />
                      {errors.description}
                    </p>
                  )}
                  <p className={`mt-2 text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                    Minimum 20 characters required
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting Request...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Submit Request
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Request History */}
          <div className="space-y-8">
            <div className={`rounded-2xl shadow-xl p-8 ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'}`}>
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Your Requests
                </h2>
                <div className="flex gap-2">
                  {(["all", "pending", "approved", "rejected"] as const).map(
                    (status) => (
                      <button
                        key={status}
                        onClick={() => handleFilterChange(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 capitalize ${
                          filter === status
                            ? "bg-blue-600 text-white shadow-md"
                            : isDarkMode
                            ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-4 min-h-[400px]">
                {paginatedRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                      <Clock className={`w-8 h-8 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                    </div>
                    <p className={isDarkMode ? 'text-gray-500' : 'text-gray-500'}>
                      No requests found for "{filter}" status
                    </p>
                  </div>
                ) : (
                  paginatedRequests.map((request) => {
                    const mappedStatus = mapStatus(request.Status);
                    return (
                      <div
                        key={request.ID}
                        className={`p-6 border rounded-xl hover:shadow-lg transition-all duration-200 ${isDarkMode ? 'border-gray-700 bg-gray-800/50 hover:bg-gray-700/80 hover:border-gray-600' : 'border-gray-200 bg-gray-50 hover:bg-white hover:border-gray-300'}`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <h3 className={`text-lg font-semibold line-clamp-1 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                            {request.title}
                          </h3>
                          {getStatusBadge(mappedStatus)}
                        </div>
                        <p className={`mb-4 line-clamp-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          {request.description}
                        </p>
                        <div className={`flex items-center justify-between text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                          <span>
                            Submitted on{" "}
                            {new Date(request.CreatedAt).toLocaleDateString()}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                            ID: #{request.ID}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pagination Controls */}
              {filteredRequests.length > requestsPerPage && (
                <div className={`flex items-center justify-between mt-6 pt-6 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Showing {startIndex + 1} to{" "}
                    {Math.min(endIndex, filteredRequests.length)} of{" "}
                    {filteredRequests.length} requests
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className={`p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ${isDarkMode ? 'border-gray-600 text-gray-400 hover:bg-gray-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                            currentPage === page
                              ? "bg-blue-600 text-white"
                              : isDarkMode
                              ? "text-gray-300 hover:bg-gray-700"
                              : "text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={`p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ${isDarkMode ? 'border-gray-600 text-gray-400 hover:bg-gray-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4">
              {(['pending', 'approved', 'rejected'] as const).map(status => {
                const count = requests.filter(r => mapStatus(r.Status) === status).length;
                const colorClass = {
                  pending: 'text-amber-500',
                  approved: 'text-emerald-400',
                  rejected: 'text-red-500'
                };
                return (
                  <div key={status} className={`rounded-lg p-4 text-center shadow-sm ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'}`}>
                    <div className={`text-2xl font-bold ${isDarkMode ? colorClass[status] : colorClass[status].replace('-400', '-600').replace('-500', '-600')}`}>
                      {count}
                    </div>
                    <div className={`text-xs uppercase tracking-wide ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {status}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrainingRequestForm;
