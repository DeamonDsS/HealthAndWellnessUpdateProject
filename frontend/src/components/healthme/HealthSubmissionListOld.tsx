import React, { useState, useMemo, useEffect } from 'react';
import { GetDailysubmissionByUserId, DeleteDailysubmissionById, DailysubmissionPayload } from '../../services/dailysubmission';
import { useUserID } from '../pub/decodetoken';
import {
    Calendar,
    Filter,
    Search,
    Eye,
    Clock,
    CheckCircle,
    XCircle,
    Dumbbell,
    Apple,
    ChevronDown,
    MoreVertical,
    Trash2,
    Loader,
    AlertCircle,
    X,
    MessageSquare
} from 'lucide-react';
import { useTheme } from '../../ThemeProvider';

const getStatusColorAdvanced = (status: string): { background: string; text: string } => {
    switch (status.toLowerCase()) {
        case 'approved':
            return {
                background: '#10B981', // Green
                text: '#FFFFFF'
            };
        case 'rejected':
            return {
                background: '#EF4444', // Red
                text: '#FFFFFF'
            };
        case 'pending':
            return {
                background: '#F59E0B', // Amber
                text: '#FFFFFF'
            };
        case 'under_review':
        case 'reviewing':
            return {
                background: '#3B82F6', // Blue
                text: '#FFFFFF'
            };
        case 'draft':
            return {
                background: '#6B7280', // Gray
                text: '#FFFFFF'
            };
        default:
            return {
                background: '#6B7280', // Default gray
                text: '#FFFFFF'
            };
    }
};

const getStatusName = (status: string) => {
    switch (status.toLowerCase()) {
        case 'submission_approved':
            return 'approved';
        case 'submission_rejected':
            return 'rejected';
        case 'submission_pending':
           return 'pending';
        default:
           return 'pending';
    }
};

interface SubmissionListProps {
    // Removed onEdit as requested
    onView?: (submission: DailysubmissionPayload) => void;
}

// Detail Modal Component
interface DetailModalProps {
    submission: DailysubmissionPayload | null;
    isOpen: boolean;
    onClose: () => void;
}

const DetailModal: React.FC<DetailModalProps> = ({ submission, isOpen, onClose }) => {
    if (!isOpen || !submission) return null;

    const statusName = getStatusName(submission.Status.name);
    const statusColors = getStatusColorAdvanced(statusName);
    const hasReason = submission.reason && submission.reason.trim() !== '';
    const isReviewed = statusName === 'approved' || statusName === 'rejected';

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'submission_approved': return <CheckCircle className="w-5 h-5" />;
            case 'submission_rejected': return <XCircle className="w-5 h-5" />;
            default: return <Clock className="w-5 h-5" />;
        }
    };

    const getTypeIcon = (type: string) => (
        type === 'exercise' ? <Dumbbell className="w-5 h-5" /> : <Apple className="w-5 h-5" />
    );

    const getTypeColor = (type: string) => (
        type === 'exercise' ? 'text-orange-600 bg-orange-100' : 'text-green-600 bg-green-100'
    );

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric', 
            month: 'long', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit'
        });
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div 
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={onClose}
            ></div>
            
            {/* Modal */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                    {/* Header */}
                    <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                        <h2 className="text-2xl font-bold text-gray-900">Submission Details</h2>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="w-6 h-6 text-gray-500" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {/* Image */}
                        <div className="relative mb-6">
                            <img
                                src={submission.image_url}
                                alt={`${submission.type} submission`}
                                className="w-full h-64 object-cover rounded-xl"
                            />
                            <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2 ${getTypeColor(submission.type)}`}>
                                {getTypeIcon(submission.type)}
                                {submission.type.charAt(0).toUpperCase() + submission.type.slice(1)}
                            </div>
                            <div 
                                className="absolute top-4 right-4 px-3 py-1 rounded-full text-sm font-semibold text-white flex items-center gap-2"
                                style={{ 
                                    backgroundColor: statusColors.background, 
                                    color: statusColors.text 
                                }}
                            >
                                {getStatusIcon(submission.Status.name)}
                                {statusName.charAt(0).toUpperCase() + statusName.slice(1)}
                            </div>
                        </div>

                        {/* Basic Information */}
                        <div className="space-y-4 mb-6">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                                <p className="text-gray-700 leading-relaxed">{submission.description}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <h4 className="font-medium text-gray-900 mb-1">Submitted</h4>
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <Calendar className="w-4 h-4" />
                                        {formatDate(submission.CreatedAt)}
                                    </div>
                                </div>
                                {submission.reviewed_at && (
                                    <div>
                                        <h4 className="font-medium text-gray-900 mb-1">Reviewed</h4>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Calendar className="w-4 h-4" />
                                            {formatDate(submission.reviewed_at)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Admin Reason Section */}
                        {isReviewed && (
                            <div className="bg-gray-50 rounded-xl p-4 border">
                                <div className="flex items-center gap-2 mb-3">
                                    <MessageSquare className="w-5 h-5 text-gray-600" />
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        {statusName === 'approved' ? 'Approval Note' : 'Rejection Reason'}
                                    </h3>
                                </div>
                                
                                {hasReason ? (
                                    <div className="bg-white rounded-lg p-4 border">
                                        <p className="text-gray-700 leading-relaxed">{submission.reason}</p>
                                    </div>
                                ) : (
                                    <div className="bg-white rounded-lg p-4 border">
                                        <p className="text-gray-500 italic">
                                            {statusName === 'approved' 
                                                ? 'No additional notes provided for this approval.'
                                                : 'No specific reason provided for this rejection.'
                                            }
                                        </p>
                                    </div>
                                )}
                                
                                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                                    <div 
                                        className="w-3 h-3 rounded-full"
                                        style={{ backgroundColor: statusColors.background }}
                                    ></div>
                                    Status: {statusName.charAt(0).toUpperCase() + statusName.slice(1)}
                                    {submission.reviewed_at && (
                                        <span className="ml-2">• {formatDate(submission.reviewed_at)}</span>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Pending Status Message */}
                        {statusName === 'pending' && (
                            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                                <div className="flex items-center gap-2 mb-2">
                                    <Clock className="w-5 h-5 text-amber-600" />
                                    <h3 className="text-lg font-semibold text-amber-800">Pending Review</h3>
                                </div>
                                <p className="text-amber-700">
                                    Your submission is currently being reviewed by an administrator. 
                                    You'll receive feedback once the review is complete.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end rounded-b-2xl">
                        <button
                            onClick={onClose}
                            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const SubmissionList: React.FC<SubmissionListProps> = ({ onView }) => {
    const [submissions, setSubmissions] = useState<DailysubmissionPayload[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState<'all' | 'exercise' | 'food'>('all');
    const [selectedStatus, setSelectedStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'status'>('newest');
    const [showFilters, setShowFilters] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
    const { theme } = useTheme();
    const isDarkMode = theme === 'dark';

    // Modal state
    const [selectedSubmission, setSelectedSubmission] = useState<DailysubmissionPayload | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const userId = useUserID();

    // Fetch real data from the API
   useEffect(() => {
    if (!userId) {
        setIsLoading(false);
        setError("User not authenticated. Please log in.");
        return;
    }

    const fetchSubmissions = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // 1. เรียก Service และรับค่า Array มาโดยตรง
            const submissionsArray = await GetDailysubmissionByUserId(userId);

            // 2. ตรวจสอบว่าค่าที่ได้เป็น Array จริงๆ (เป็นการป้องกันที่ดี)
            if (Array.isArray(submissionsArray)) {
                // 3. ตั้งค่า state ด้วย Array ที่ได้รับมาโดยตรง
                setSubmissions(submissionsArray);
            } else {
                // ถ้า API คืนค่าที่ไม่ใช่ Array หรือ null/undefined
                setSubmissions([]);
                console.warn("API did not return a valid array for submissions.");
            }
        } catch (err) {
            console.error("Failed to fetch submissions:", err);
            setError("Failed to load submissions. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    fetchSubmissions();
}, [userId]);

    // Handle deletion of a submission
    const handleDelete = async (submissionId: number) => {
        if (window.confirm('Are you sure you want to delete this submission?')) {
            try {
                await DeleteDailysubmissionById(submissionId);
                // Filter out the deleted submission from the state
                setSubmissions(prev => prev.filter(sub => sub.ID !== submissionId));
            } catch (err) {
                console.error("Failed to delete submission:", err);
                alert("Failed to delete submission. Please try again.");
            }
        }
    };

    // Handle view details
    const handleViewDetails = (submission: DailysubmissionPayload) => {
        setSelectedSubmission(submission);
        setIsModalOpen(true);
        setActiveDropdown(null); // Close dropdown if open
        
        // Call the original onView callback if provided
        onView?.(submission);
    };

    // Close modal
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedSubmission(null);
    };

    const filteredAndSortedSubmissions = useMemo(() => {
        let filtered = submissions.filter(submission => {
            const matchesSearch = submission.description.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesType = selectedType === 'all' || submission.type === selectedType;
            const matchesStatus = selectedStatus === 'all' || submission.Status.name === selectedStatus;
            return matchesSearch && matchesType && matchesStatus;
        });

        filtered.sort((a, b) => {
            switch (sortBy) {
                case 'newest':
                    return new Date(b.CreatedAt).getTime() - new Date(a.CreatedAt).getTime();
                case 'oldest':
                    return new Date(a.CreatedAt).getTime() - new Date(b.CreatedAt).getTime();
                case 'status':
                    return a.Status.name.localeCompare(b.Status.name);
                default:
                    return 0;
            }
        });

        return filtered;
    }, [submissions, searchTerm, selectedType, selectedStatus, sortBy]);

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'submission_approved': return <CheckCircle className="w-4 h-4" />;
            case 'submission_rejected': return <XCircle className="w-4 h-4" />;
            default: return <Clock className="w-4 h-4" />;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    };

    const getTypeIcon = (type: string) => (
        type === 'exercise' ? <Dumbbell className="w-4 h-4" /> : <Apple className="w-4 h-4" />
    );

    const getTypeColor = (type: string) => (
        type === 'exercise' ? 'text-orange-600 bg-orange-100' : 'text-green-600 bg-green-100'
    );

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader className="w-12 h-12 animate-spin text-blue-600" />
                <p className="ml-4 text-lg text-gray-600">Loading Submissions...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-7xl mx-auto p-6 text-center">
                 <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-12 h-12 text-red-500" />
                </div>
                <h3 className="text-xl font-semibold text-red-700 mb-2">An Error Occurred</h3>
                <p className="text-gray-500">{error}</p>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-6">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Health Submissions</h1>
                <p className="text-gray-600">Track and manage your daily exercise and food submissions</p>
            </div>

            {/* Search and Filters */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search submissions..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                    >
                        <Filter className="w-5 h-5" />
                        Filters
                        <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                    </button>
                </div>

                {showFilters && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                                <select value={selectedType} onChange={(e) => setSelectedType(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="all">All Types</option>
                                    <option value="exercise">Exercise</option>
                                    <option value="food">Food</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="all">All Status</option>
                                    <option value="pending">Pending</option>
                                    <option value="approved">Approved</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="newest">Newest First</option>
                                    <option value="oldest">Oldest First</option>
                                    <option value="status">By Status</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Submissions Grid or Empty State */}
            {submissions.length === 0 ? (
                 <div className="text-center py-12">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Dumbbell className="w-10 h-10 text-gray-400" />
                        <Apple className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No Submissions Yet</h3>
                    <p className="text-gray-500">Start by adding your first exercise or food submission.</p>
                </div>
            ) : filteredAndSortedSubmissions.length === 0 ? (
                <div className="text-center py-12">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No submissions found</h3>
                    <p className="text-gray-500 mb-6">Try adjusting your search or filter criteria</p>
                    <button onClick={() => { setSearchTerm(''); setSelectedType('all'); setSelectedStatus('all'); }} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        Clear Filters
                    </button>
                </div>
            ) : (
                <>
                    <div className="mb-6">
                        <p className="text-gray-600">Showing {filteredAndSortedSubmissions.length} of {submissions.length} submissions</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredAndSortedSubmissions.map((submission) => (
                            <div key={submission.ID} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 group">
                                <div className="relative h-48 overflow-hidden">
                                    <img src={submission.image_url} alt={`${submission.type} submission`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                    <div className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getTypeColor(submission.type)}`}>
                                        {getTypeIcon(submission.type)}
                                        {submission.type.charAt(0).toUpperCase() + submission.type.slice(1)}
                                    </div>
                                    <div className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold text-white flex items-center gap-1" style={{ backgroundColor: getStatusColorAdvanced(getStatusName(submission.Status.name)).background, color: getStatusColorAdvanced(getStatusName(submission.Status.name)).text }}>
                                        {getStatusIcon(submission.Status.name)}
                                        {getStatusName(submission.Status.name).charAt(0).toUpperCase() + getStatusName(submission.Status.name).slice(1)}
                                    </div>
                                </div>
                                <div className="p-6">
                                    <p className="text-gray-800 text-sm mb-4 line-clamp-3">{submission.description}</p>
                                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                                        <div className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(submission.CreatedAt)}</div>
                                        {submission.reviewed_at && (<div className="text-green-600">Reviewed {formatDate(submission.reviewed_at)}</div>)}
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <button onClick={() => handleViewDetails(submission)} className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
                                            <Eye className="w-4 h-4" /> View Details
                                        </button>
                                        <div className="relative">
                                            <button onClick={() => setActiveDropdown(activeDropdown === submission.ID ? null : submission.ID)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                                                <MoreVertical className="w-4 h-4 text-gray-500" />
                                            </button>
                                            {activeDropdown === submission.ID && (
                                                <div className="absolute right-0 top-full mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                                                    <button onClick={() => { handleDelete(submission.ID); setActiveDropdown(null); }} className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                                        <Trash2 className="w-3 h-3" /> Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* Detail Modal */}
            <DetailModal 
                submission={selectedSubmission}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />
        </div>
    );
};

export default SubmissionList;