import React, { useState, useEffect } from 'react';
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
  Eye,
  Users,
  BarChart3,
  Upload,
  Link
} from 'lucide-react';
import { GetAllQuest, CreateQuest, UpdateQuestById, DeleteQuestById, UploadVideo } from '../../services/quest';
import { UploadCover } from '../../services/articles';
import { useUserID } from '../../components/pub/decodetoken';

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

interface AdminStats {
  totalQuests: number;
  totalUsers: number;
  completedQuests: number;
  totalPointsAwarded: number;
}
import { Headdashbord } from '../../components/pub/headdashbord';

const HealthAdminDashboard: React.FC = () => {

  const [quests, setQuests] = useState<Quest[]>([]);

  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'quests' | 'analytics'>('quests');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const userId = useUserID() ?? "0";
  if (!userId) {
    alert("User ID is missing.");
    return null;
  }
  const numericUserId = parseInt(userId);

  // Mock admin stats
  const [adminStats] = useState<AdminStats>({
    totalQuests: 7,
    totalUsers: 1247,
    completedQuests: 8934,
    totalPointsAwarded: 892340
  });


  // สร้างฟังก์ชัน fetchQuests ไว้ข้างนอก เพื่อให้เรียกใช้ซ้ำได้
const fetchQuests = async () => {
  // ไม่ต้อง setIsLoading ที่นี่ เพื่อไม่ให้หน้าจอกระพริบหลัง Add
  try {
    const res = await GetAllQuest();
    setQuests(res.data || []);
  } catch (error) {
    console.error("Refetching quests failed:", error);
    setMessage('Failed to refresh quest list. ❌');
  }
};

// useEffect ยังคงเหมือนเดิม
useEffect(() => {
  setIsLoading(true);
  fetchQuests().finally(() => setIsLoading(false));
}, []);

  const getDayName = (dayOfWeek: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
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
      // 1. สร้าง "สำเนา" ของข้อมูลปัจจุบันขึ้นมาเพื่อเตรียมอัปเดต
      // เราจะไม่แก้ไข state `editingQuest` โดยตรง
      let dataToUpdate = { ...editingQuest };

      // 2. ตรวจสอบว่ามีการเลือกไฟล์ thumbnail ใหม่หรือไม่
      if (thumbnailFile) {
        console.log("New thumbnail file detected. Uploading...");
        
        const formData = new FormData();
        formData.append('file', thumbnailFile);
        
        const response = await UploadCover(numericUserId, formData);
        
        const newUrl = response?.data?.url || response?.url;
        if (newUrl) {
          // 3. ถ้าอัปโหลดสำเร็จ ให้นำ URL ใหม่มาใส่ใน "สำเนา" ข้อมูลของเรา
          dataToUpdate.thumbnail = newUrl;
          console.log("Upload successful. New URL:", dataToUpdate.thumbnail);
        } else {
          // ถ้ามีปัญหา ให้หยุดการทำงานเพื่อป้องกันการบันทึกข้อมูลผิด
          throw new Error("Upload succeeded but no URL was returned from the server.");
        }
      }

      // 4. Log ข้อมูลชุดสุดท้ายที่จะถูกส่งเข้าไปใน UpdateQuestById
      console.log("Data being passed to UpdateQuestById:", dataToUpdate);

      // 5. เรียกใช้ UpdateQuestById พร้อมกับข้อมูลที่ใหม่ล่าสุดและสมบูรณ์ที่สุด
      await UpdateQuestById(dataToUpdate.ID, dataToUpdate);

      // 6. อัปเดต UI ในฝั่ง Frontend ด้วยข้อมูลชุดเดียวกันนี้
      setQuests(prev => prev.map(q =>
        q.ID === dataToUpdate.ID ? dataToUpdate : q
      ));
      
      setMessage('Quest updated successfully! ✅');
      setEditingQuest(null);
      setThumbnailFile(null); // Reset file state

    } catch (error) {
      console.error("An error occurred during the save process:", error);
      setMessage('Failed to update quest. Please try again. ❌');
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(null), 3000);
    }
};

  // --- นี่คือส่วนที่แก้ไข ---
const handleAddQuest = async (newQuestData: Omit<Quest, 'ID'>, newThumbnailFile: File | null) => {
    setIsLoading(true);
    
    try {
        // 1. สร้างสำเนาข้อมูลที่จะสร้างขึ้นมา
        let dataToCreate = { ...newQuestData };

        // 2. ตรวจสอบว่ามีไฟล์ใหม่หรือไม่ (เหมือนกับ handleSaveQuest)
        if (newThumbnailFile) {
            console.log("New thumbnail file detected for Add. Uploading...");
            const formData = new FormData();
            formData.append('file', newThumbnailFile);
            
            const response = await UploadCover(numericUserId, formData);
            
            // 3. ใช้ Logic การดึง URL แบบเดียวกับ handleSaveQuest ที่ทำงานได้ผล
            const newUrl = response?.data?.url || response?.url;
            if (newUrl) {
                dataToCreate.thumbnail = newUrl;
                console.log("Upload successful. New URL:", dataToCreate.thumbnail);
            } else {
                throw new Error("Upload for Add succeeded but no URL was returned.");
            }
        }

        // 4. Log ข้อมูลก่อนส่งไปสร้าง
        console.log("Submitting data to create quest:", dataToCreate);

        // 5. เรียกใช้ CreateQuest
        const created = await CreateQuest(dataToCreate);
        
        // 6. ตรวจสอบข้อมูลที่ได้กลับมา และอัปเดต UI หรือโหลดใหม่
        if (created && created.data && created.data.ID) {
            setQuests(prev => [...prev, created.data]);
        } else {
            console.warn("CreateQuest did not return complete data. Refetching all quests as a fallback.");
            await fetchQuests(); // โหลดใหม่ทั้งหมดถ้าข้อมูลกลับมาไม่สมบูรณ์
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
      
      setQuests(prev => prev.filter(q => q.ID !== questId));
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
      const quest = quests.find(q => q.ID === questId);
      if (!quest) throw new Error('Quest not found');

      const updatedQuest = { ...quest, is_active: !quest.is_active };
      await UpdateQuestById(questId, updatedQuest);

      setQuests(prev => prev.map(q =>
        q.ID === questId ? updatedQuest : q
      ));
      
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

    // UploadVideo should return the backend JSON response
    const response = await UploadVideo(userId, formData);

    // Update editingQuest state with new video url
    setEditingQuest(prev =>
      prev ? { ...prev, video_url: response.url } : prev
    );
  } catch (err) {
    console.error(err);
    alert('Failed to upload video');
  } finally {
    setUploadingVideo(false);
  }
};

 const [thumbnailInputType, setThumbnailInputType] = useState<'url' | 'upload'>('url');

  return (
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
      {/* Header */}
      <Headdashbord icon={<Settings/>} head="ระบบจัดการภารกิจ" des="ชูมือขึ้นแล้วหมุนๆ ยกมือขึ้นโบกไปมา"/>
      <div className="flex items-center justify-between mb-8">
 
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          <Plus className="w-4 h-4" />
          <span>Add Quest</span>
        </button>
      </div>

      {/* Message Display */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg font-medium ${
          message.includes('successfully') || message.includes('✅')
            ? 'bg-green-100 text-green-800 border border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-700' 
            : 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-900 dark:text-red-200 dark:border-red-700'
        }`}>
          {message}
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit dark:bg-gray-800">
        <button
          onClick={() => setActiveTab('quests')}
          className={`px-4 py-2 rounded-md font-medium transition-all duration-200 ${
            activeTab === 'quests'
              ? 'bg-white text-purple-600 shadow-sm dark:bg-gray-700 dark:text-purple-400'
              : 'text-gray-600 hover:text-purple-600 dark:text-gray-400 dark:hover:text-purple-400'
          }`}
        >
          <Video className="w-4 h-4 inline mr-2" />
          Quest Management
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 rounded-md font-medium transition-all duration-200 ${
            activeTab === 'analytics'
              ? 'bg-white text-purple-600 shadow-sm dark:bg-gray-700 dark:text-purple-400'
              : 'text-gray-600 hover:text-purple-600 dark:text-gray-400 dark:hover:text-purple-400'
          }`}
        >
          <BarChart3 className="w-4 h-4 inline mr-2" />
          Analytics
        </button>
      </div>

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total Quests</p>
                <p className="text-3xl font-bold">{adminStats.totalQuests}</p>
              </div>
              <Video className="w-8 h-8 text-blue-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
                <div>
                <p className="text-green-100 text-sm">Total Users</p>
                <p className="text-3xl font-bold">{adminStats.totalUsers.toLocaleString()}</p>
              </div>
              <Users className="w-8 h-8 text-green-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Completed Quests</p>
                <p className="text-3xl font-bold">{adminStats.completedQuests.toLocaleString()}</p>
              </div>
              <Eye className="w-8 h-8 text-purple-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Points Awarded</p>
                <p className="text-3xl font-bold">{adminStats.totalPointsAwarded.toLocaleString()}</p>
              </div>
              <Star className="w-8 h-8 text-orange-200" />
            </div>
          </div>
        </div>
      )}

      {/* Quests Tab */}
      {activeTab === 'quests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {quests.map((quest) => (
            <div
              key={quest.ID}
              className={`bg-white rounded-xl shadow-lg border-2 transition-all duration-200 hover:shadow-xl dark:bg-gray-800 ${
                quest.is_active ? 'border-green-200' : 'border-red-200'
              }`}
            >
              {/* Quest Image */}
              <div className="relative">
                <img
                  src={quest.thumbnail}
                  alt={quest.title}
                  className="w-full h-48 object-cover rounded-t-xl"
                />
                <div className="absolute top-3 left-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    quest.is_active 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                  }`}>
                    {quest.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="absolute top-3 right-3 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                  {getDayName(quest.day_of_week)}
                </div>
              </div>

              {/* Quest Content */}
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

                {/* Action Buttons */}
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEditQuest(quest)}
                    className="flex-1 flex items-center justify-center space-x-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  
                  <button
                    onClick={() => toggleQuestStatus(quest.ID)}
                    disabled={isLoading}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                      quest.is_active
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-green-500 hover:bg-green-600 text-white'
                    } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {quest.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  
                  <button
                    onClick={() => handleDeleteQuest(quest.ID)}
                    disabled={isLoading}
                    className={`p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200 ${
                      isLoading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Quest Modal */}
      {editingQuest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:bg-gray-800">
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

                {/* Thumbnail Section (URL or Upload) */}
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

              {/* Video Upload */}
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

{/*               <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Thumbnail URL</label>
                <input
                  type="url"
                  value={editingQuest.thumbnail}
                  onChange={(e) => setEditingQuest({ ...editingQuest, thumbnail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div> */}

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
          </div>
        </div>
      )}

      {/* Add Quest Modal */}
      {showAddModal && (
        <AddQuestModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddQuest}
          isLoading={isLoading} // Added this line to pass isLoading prop
        />
      )}
    </div>
  );
};

// --- MODIFIED Add Quest Modal Component ---
interface AddQuestModalProps {
  onClose: () => void;
  onAdd: (quest: Omit<Quest, 'ID'>, thumbnailFile: File | null) => void; // Modified to pass file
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

    // UploadVideo should return the backend JSON response
    const response = await UploadVideo(userId, formData);

    // Use only the URL for your quest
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
    // Pass both quest data and the file to the handler
    onAdd(newQuest, thumbnailFile);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto dark:bg-gray-800">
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
          {/* Title */}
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

          {/* Description */}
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

          {/* Day of Week & Points */}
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

          {/* Thumbnail Section (URL or Upload) */}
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
          
          {/* Video Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Upload Video *</label>
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="w-full text-gray-400 dark:text-gray-500"
            />
            {uploadingVideo && <p className="text-sm text-gray-500 mt-1 dark:text-gray-400">Uploading...</p>}
            {newQuest.video_url && (
              <video src={newQuest.video_url} controls className="mt-2 w-full rounded-lg" />
            )}
          </div>

{/*           Thumbnail URL
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Thumbnail URL *</label>
            <input
              type="url"
              value={newQuest.thumbnail}
              onChange={(e) => setNewQuest({ ...newQuest, thumbnail: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div> */}

          {/* Duration */}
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

          {/* Footer */}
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
      </div>
    </div>
  );
};


export default HealthAdminDashboard;