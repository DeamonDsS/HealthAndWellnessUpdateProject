import React, { useState, useEffect, useMemo } from 'react';
import { 
  Settings, 
  Video, 
  Edit3, 
  Save, 
  X, 
  Plus, 
  Trash2, 
  Star,
  Clock,
  Upload,
  Link,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { GetAllQuest, CreateQuest, UpdateQuestById, DeleteQuestById, UploadVideo } from '../../services/quest';
import { UploadCover } from '../../services/articles';
import { useUserID } from '../../components/pub/decodetoken';
import { Headdashbord } from '../../components/pub/headdashbord';
import { motion, AnimatePresence } from 'framer-motion'; // <-- Import framer-motion
import { AnimatedNumber } from '../../components/quizAdmin/AnimatedNumber';
import { useTranslation } from 'react-i18next';

interface Quest {
  ID: number;
  title: string;
  description: string;
  video_url: string;
  duration: number;
  quest_points: number;
  day_of_week: number;
  thumbnail: string;
  is_active: boolean;
  user_id: number;
}

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 }
};

// --- จุดแก้ไขที่สำคัญ ---
const modalContentVariants = {
  hidden: { y: -50, opacity: 0, scale: 0.95 },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring", // <-- ไม่ต้องเปลี่ยนอะไรที่นี่
      stiffness: 300,
      damping: 30,
    },
  },
  exit: { y: 50, opacity: 0, scale: 0.95 },
} as const; // <-- เพิ่ม 'as const' ที่ท้าย object

const messageVariants = {
  hidden: { opacity: 0, y: -20 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } }
};

const HealthAdminDashboard: React.FC = () => {
  // States สำหรับข้อมูลและ Filter
  const [allQuests, setAllQuests] = useState<Quest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDay, setSelectedDay] = useState<string>('all');

  // State สำหรับ Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [questsPerPage] = useState(6); // แสดง 6 quests ต่อหน้า

  // States สำหรับ UI และ Modal
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailInputType, setThumbnailInputType] = useState<'url' | 'upload'>('url');
  const listKey = `${currentPage}-${searchTerm}-${selectedDay}`;
  const { t } = useTranslation("quest_admin")
  // วิธีใช้ t("quiz_header") แทนตรงคำที่เป็น text

  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return null;
  }
  const numericUserId = parseInt(userId);

  const fetchQuests = async () => {
    try {
      const res = await GetAllQuest();
      setAllQuests(res.data || []);
    } catch (error) {
      console.error("Refetching quests failed:", error);
      setMessage('Failed to refresh quest list. ❌');
    }
  };

  useEffect(() => {
    // ไม่ต้อง setIsLoading(true) ที่นี่แล้ว เพราะเราตั้งค่าเริ่มต้นไว้แล้ว
    fetchQuests().finally(() => setIsLoading(false));
  }, []);

  // --- จุดแก้ไขที่ 1: สร้าง useEffect ใหม่เพื่อจัดการ Side Effect ---
  // useEffect นี้จะทำงานเมื่อมีการ filter หรือ search เท่านั้น
  useEffect(() => {
    setCurrentPage(1); // Reset หน้ากลับไปที่ 1 เมื่อมีการค้นหาหรือฟิลเตอร์
  }, [searchTerm, selectedDay]);

  const getDayName = (dayOfWeek: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  };

  const filteredQuests = useMemo(() => {
    // ไม่มีการเรียก setCurrentPage(1) ที่นี่แล้ว
    return allQuests.filter(quest => {
      const matchesSearchTerm = quest.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDay = selectedDay === 'all' || quest.day_of_week === parseInt(selectedDay);
      return matchesSearchTerm && matchesDay;
    });
  }, [allQuests, searchTerm, selectedDay]);

  // คำนวณข้อมูลสำหรับแสดงผลในหน้าปัจจุบัน
  const indexOfLastQuest = currentPage * questsPerPage;
  const indexOfFirstQuest = indexOfLastQuest - questsPerPage;
  const currentQuests = filteredQuests.slice(indexOfFirstQuest, indexOfLastQuest);
  const totalPages = Math.ceil(filteredQuests.length / questsPerPage);

  const paginate = (pageNumber: number) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEditQuest = (quest: Quest) => {
    setEditingQuest({ ...quest });
  };

  const handleSaveQuest = async () => {
    if (!editingQuest) return;
    setIsLoading(true);
    try {
      let dataToUpdate = { ...editingQuest };
      if (thumbnailFile) {
        const formData = new FormData();
        formData.append('file', thumbnailFile);
        const response = await UploadCover(numericUserId, formData);
        const newUrl = response?.data?.url || response?.url;
        if (newUrl) {
          dataToUpdate.thumbnail = newUrl;
        } else {
          throw new Error("Upload succeeded but no URL was returned from the server.");
        }
      }
      await UpdateQuestById(dataToUpdate.ID, dataToUpdate);
      setAllQuests(prev => prev.map(q => q.ID === dataToUpdate.ID ? dataToUpdate : q));
      setMessage('Quest updated successfully! ✅');
      setEditingQuest(null);
      setThumbnailFile(null);
    } catch (error) {
      console.error("An error occurred during the save process:", error);
      setMessage('Failed to update quest. Please try again. ❌');
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleAddQuest = async (newQuestData: Omit<Quest, 'ID'>, newThumbnailFile: File | null) => {
    setIsLoading(true);
    try {
      let dataToCreate = { ...newQuestData };
      if (newThumbnailFile) {
        const formData = new FormData();
        formData.append('file', newThumbnailFile);
        const response = await UploadCover(numericUserId, formData);
        const newUrl = response?.data?.url || response?.url;
        if (newUrl) {
          dataToCreate.thumbnail = newUrl;
        } else {
          throw new Error("Upload for Add succeeded but no URL was returned.");
        }
      }
      const created = await CreateQuest(dataToCreate);
      if (created && created.data && created.data.ID) {
        setAllQuests(prev => [...prev, created.data]);
      } else {
        await fetchQuests();
      }
      setMessage('Quest added successfully! ✅');
      setShowAddModal(false);
    } catch (error) {
      console.error("An error occurred during the add process:", error);
      setMessage('Failed to add quest. Please try again. ❌');
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleDeleteQuest = async (questId: number) => {
    if (!confirm('Are you sure you want to delete this quest?')) return;
    setIsLoading(true);
    try {
      await DeleteQuestById(questId);
      setAllQuests(prev => prev.filter(q => q.ID !== questId));
      setMessage('Quest deleted successfully! ✅');
    } catch (error) {
      setMessage('Failed to delete quest. Please try again. ❌');
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const toggleQuestStatus = async (questId: number) => {
    setIsLoading(true);
    try {
      const quest = allQuests.find(q => q.ID === questId);
      if (!quest) throw new Error('Quest not found');
      const updatedQuest = { ...quest, is_active: !quest.is_active };
      await UpdateQuestById(questId, updatedQuest);
      setAllQuests(prev => prev.map(q => q.ID === questId ? updatedQuest : q));
      setMessage('Quest status updated! ✅');
    } catch (error) {
      setMessage('Failed to update quest status. ❌');
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const [uploadingVideo, setUploadingVideo] = useState(false);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await UploadVideo(userId, formData);
      setEditingQuest(prev => prev ? { ...prev, video_url: response.url } : prev);
    } catch (err) {
      console.error(err);
      alert('Failed to upload video');
    } finally {
      setUploadingVideo(false);
    }
  };

  return (
    <div className="min-h-full max-w-7xl mx-auto p-6  text-gray-800  dark:text-gray-200">
      
      <Headdashbord icon={<Settings/>} head= {t("header_title")} des={t("header_description")}/>
      <motion.div 
        className="mb-8"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div 
          className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white max-w-xs shadow-lg"
          whileHover={{ scale: 1.05, y: -5 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">{t("total_quests_label")}</p>
              <AnimatedNumber to={allQuests.length} className="text-3xl font-bold" />
            </div>
            <Video className="w-8 h-8 text-blue-200" />
          </div>
        </motion.div>
      </motion.div>

      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
        <div className="relative w-full md:w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <label htmlFor="day-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300">Filter by day:</label>
          <select
            id="day-filter"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="all">All Days</option>
            {[...Array(7).keys()].map(day => (
              <option key={day} value={day}>{getDayName(day)}</option>
            ))}
          </select>
        </div>
        <motion.button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-lg font-semibold shadow-lg w-full md:w-auto"
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Quest</span>
        </motion.button>
      </div>


      <AnimatePresence>
      {message && (
        <div className={`mb-6 p-4 rounded-lg font-medium ${
          message.includes('successfully') || message.includes('✅')
            ? 'bg-green-100 text-green-800 border border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-700' 
            : 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-900 dark:text-red-200 dark:border-red-700'
        }`}>
          {message}
        </div>
      )}
      </AnimatePresence>
      {/* --- จุดแก้ไขที่ 2: เพิ่มเงื่อนไขการ Render --- */}
      {isLoading ? (
        // แสดง Loading Skeleton หรือ Spinner ขณะรอข้อมูล
        <div className="text-center py-10">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500 dark:text-gray-400">Loading Quests...</p>
        </div>
      ) : (
      <>
        <motion.div 
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          key={listKey} // <-- จุดแก้ไข: เปลี่ยนจาก currentPage เป็น listKey
        >
        {currentQuests.map((quest) => (
          <motion.div
            key={quest.ID}
            variants={itemVariants}
            className={`bg-white rounded-xl shadow-lg border-2 transition-all duration-200 hover:shadow-xl dark:bg-gray-800 ${quest.is_active ? 'border-green-200 dark:border-green-700' : 'border-red-200 dark:border-red-700'}`}
          >
            <div className="relative">
              <img src={quest.thumbnail} alt={quest.title} className="w-full h-48 object-cover rounded-t-xl" onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/300'; e.currentTarget.onerror = null; }}/>
              <div className="absolute top-3 left-3">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${quest.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                  {quest.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="absolute top-3 right-3 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                {getDayName(quest.day_of_week )}
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-2 dark:text-white">{quest.title}</h3>
              <p className="text-gray-600 text-sm mb-4 dark:text-gray-400">{quest.description}</p>
              <div className="flex items-center justify-between text-sm text-gray-500 mb-4 dark:text-gray-400">
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>{formatDuration(quest.duration)}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span>{quest.quest_points} pts</span>
                </div>
              </div>
              <div className="flex space-x-2">
                <button onClick={() => handleEditQuest(quest)} className="flex-1 flex items-center justify-center space-x-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200">
                  <Edit3 className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button onClick={() => toggleQuestStatus(quest.ID)} disabled={isLoading} className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${quest.is_active ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-green-500 hover:bg-green-600 text-white'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  {quest.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button onClick={() => handleDeleteQuest(quest.ID)} disabled={isLoading} className={`p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center mt-8 space-x-2">
          <button
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-md bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => paginate(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-md bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
      </>
      )}
    <AnimatePresence>
      {editingQuest && (
        <motion.div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" variants={modalBackdropVariants} initial="hidden" animate="visible" exit="hidden">
            <motion.div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:bg-gray-800" variants={modalContentVariants} initial="hidden" animate="visible" exit="exit">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Edit Quest</h3>
              <button
                onClick={() => setEditingQuest(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5 dark:text-gray-300" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Title</label>
                <input
                  type="text"
                  value={editingQuest.title}
                  onChange={(e) => setEditingQuest({ ...editingQuest, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Description</label>
                <textarea
                  value={editingQuest.description}
                  onChange={(e) => setEditingQuest({ ...editingQuest, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Day of Week</label>
                  <select
                    value={editingQuest.day_of_week}
                    onChange={(e) => setEditingQuest({ ...editingQuest, day_of_week: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map(day => (
                      <option key={day} value={day}>{getDayName(day)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Points</label>
                  <input
                    type="number"
                    value={editingQuest.quest_points}
                    onChange={(e) => setEditingQuest({ ...editingQuest, quest_points: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Thumbnail</label>
                <div className="flex space-x-1 mb-2 bg-gray-100 p-1 rounded-lg w-fit dark:bg-gray-700">
                  <button type="button" onClick={() => setThumbnailInputType('url')} className={`px-3 py-1 text-sm rounded-md flex items-center gap-2 ${thumbnailInputType === 'url' ? 'bg-white shadow-sm dark:bg-gray-600' : ''}`}> <Link size={16}/> URL</button>
                  <button type="button" onClick={() => setThumbnailInputType('upload')} className={`px-3 py-1 text-sm rounded-md flex items-center gap-2 ${thumbnailInputType === 'upload' ? 'bg-white shadow-sm dark:bg-gray-600' : ''}`}> <Upload size={16}/> Upload</button>
                </div>
                {thumbnailInputType === 'url' ? (
                  <input type="url" placeholder="https://example.com/image.png" value={editingQuest.thumbnail} onChange={(e ) => setEditingQuest({ ...editingQuest, thumbnail: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                ) : (
                  <input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files ? e.target.files[0] : null)} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 dark:file:bg-purple-900 dark:file:text-purple-200 dark:hover:file:bg-purple-800" />
                )}
                <div className="mt-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Preview:</p>
                  <img src={thumbnailFile ? URL.createObjectURL(thumbnailFile) : editingQuest.thumbnail} alt="Thumbnail Preview" className="w-48 h-auto object-cover rounded-lg bg-gray-200 dark:bg-gray-700" onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/150'; e.currentTarget.onerror = null; }} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Upload Video *</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="w-full text-gray-400 dark:text-gray-500"
                />
                {uploadingVideo && <p className="text-sm text-gray-500 mt-1 dark:text-gray-400">Uploading...</p>}
                {editingQuest.video_url && (
                  <video src={editingQuest.video_url} controls className="mt-2 w-full rounded-lg" />
                 )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Duration (seconds)</label>
                <input
                  type="number"
                  value={editingQuest.duration}
                  onChange={(e) => setEditingQuest({ ...editingQuest, duration: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setEditingQuest(null)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition-colors dark:text-gray-400 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveQuest}
                disabled={isLoading}
                className={`flex items-center space-x-2 bg-purple-500 hover:bg-purple-600 text-white px-6 py-2 rounded-lg font-medium transition-colors ${
                  isLoading ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
           </motion.div>
          </motion.div>
      )}
      </AnimatePresence>

       <AnimatePresence>
        {showAddModal && (
          <AddQuestModal
            onClose={() => setShowAddModal(false)}
            onAdd={handleAddQuest}
            isLoading={isLoading}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

interface AddQuestModalProps {
  onClose: () => void;
  onAdd: (quest: Omit<Quest, 'ID'>, thumbnailFile: File | null) => void;
  isLoading: boolean;
}

const AddQuestModal: React.FC<AddQuestModalProps> = ({ onClose, onAdd, isLoading }) => {
  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return null;
  }
  const numericId = parseInt(userId);

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailInputType, setThumbnailInputType] = useState<'url' | 'upload'>('url');
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [newQuest, setNewQuest] = useState<Omit<Quest, 'ID'>>({
    title: '',
    description: '',
    video_url: '',
    duration: 0,
    quest_points: 100,
    day_of_week: 1,
    thumbnail: '',
    is_active: true,
    user_id: numericId ?? 0 
  });

  useEffect(() => {
    if (numericId) {
      setNewQuest(prev => ({ ...prev, user_id: numericId }));
    }
  }, [numericId]);

  const getDayName = (dayOfWeek: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await UploadVideo(userId, formData);
      setNewQuest(prev => ({ ...prev, video_url: response.url }));
    } catch (err) {
      console.error(err);
      alert('Failed to upload video');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(newQuest, thumbnailFile);
  };

  return (
     <motion.div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" variants={modalBackdropVariants} initial="hidden" animate="visible" exit="hidden">
      <motion.div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:bg-gray-800" variants={modalContentVariants} initial="hidden" animate="visible" exit="exit">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">Add New Quest</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors dark:hover:bg-gray-700"
          >
            <X className="w-5 h-5 dark:text-gray-300" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Title *</label>
            <input
              type="text"
              value={newQuest.title}
              onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Description *</label>
            <textarea
              value={newQuest.description}
              onChange={(e) => setNewQuest({ ...newQuest, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Day of Week *</label>
              <select
                value={newQuest.day_of_week}
                onChange={(e) => setNewQuest({ ...newQuest, day_of_week: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                required
              >
                {[0, 1, 2, 3, 4, 5, 6].map(day => (
                  <option key={day} value={day}>{getDayName(day)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Points *</label>
              <input
                type="number"
                value={newQuest.quest_points}
                onChange={(e) => setNewQuest({ ...newQuest, quest_points: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                min="1"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Thumbnail *</label>
            <div className="flex space-x-1 mb-2 bg-gray-100 p-1 rounded-lg w-fit dark:bg-gray-700">
              <button type="button" onClick={() => setThumbnailInputType('url')} className={`px-3 py-1 text-sm rounded-md flex items-center gap-2 ${thumbnailInputType === 'url' ? 'bg-white shadow-sm dark:bg-gray-600' : ''}`}> <Link size={16}/> URL</button>
              <button type="button" onClick={() => setThumbnailInputType('upload')} className={`px-3 py-1 text-sm rounded-md flex items-center gap-2 ${thumbnailInputType === 'upload' ? 'bg-white shadow-sm dark:bg-gray-600' : ''}`}> <Upload size={16}/> Upload</button>
            </div>
            {thumbnailInputType === 'url' ? (
              <input type="url" placeholder="https://example.com/image.png" value={newQuest.thumbnail} onChange={(e ) => setNewQuest({ ...newQuest, thumbnail: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white" required={!thumbnailFile} />
            ) : (
              <input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files ? e.target.files[0] : null)} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 dark:file:bg-purple-900 dark:file:text-purple-200 dark:hover:file:bg-purple-800" required={!newQuest.thumbnail} />
            )}
            {(thumbnailFile || newQuest.thumbnail) && (
              <div className="mt-2">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Preview:</p>
                <img src={thumbnailFile ? URL.createObjectURL(thumbnailFile) : newQuest.thumbnail} alt="Thumbnail Preview" className="w-48 h-auto object-cover rounded-lg bg-gray-200 dark:bg-gray-700" onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/150'; e.currentTarget.onerror = null; }} />
              </div>
             )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Upload Video *</label>
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="w-full text-gray-400 dark:text-gray-500"
              required={!newQuest.video_url}
            />
            {uploadingVideo && <p className="text-sm text-gray-500 mt-1 dark:text-gray-400">Uploading...</p>}
            {newQuest.video_url && (
              <video src={newQuest.video_url} controls className="mt-2 w-full rounded-lg" />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Duration (seconds) *</label>
            <input
              type="number"
              value={newQuest.duration}
              onChange={(e) => setNewQuest({ ...newQuest, duration: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              min="1"
              required
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition-colors dark:text-gray-400 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || uploadingVideo}
              className={`flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-lg font-medium transition-colors ${
                isLoading || uploadingVideo ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add Quest</span>
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default HealthAdminDashboard;

