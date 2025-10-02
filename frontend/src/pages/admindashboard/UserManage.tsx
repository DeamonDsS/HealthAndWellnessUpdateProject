import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Edit,
  Trash2,
  Mail,
  X,
  Save,
  AlertCircle,
  User2Icon,
  RefreshCw,
  Users,
  UserCheck,
  UserX,
  Shield,
} from "lucide-react";
import {
  GetUsers,
  DeleteUsersById,
  UpdateUserByAdmin,
} from "../../services/auth";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Headdashbord } from "../../components/pub/headdashbord";
import { formatDate } from "../../components/educate/admin/base";
import PaginationBar from "../../components/chatbotdashboard/Chatbotdashboard/PaginationBar";
import DeletePopUp from "../../components/pub/deletePopUP";

interface User {
  ID: number;
  user_name: string;
  email: string;
  avatar_url: string;
  is_online: boolean;
  is_email_verified: boolean;
  role_id: number;
  Roles?: { ID: number; name: string };
  CreatedAt: string;
  UpdatedAt: string;
}
interface Role {
  ID: number;
  name: string;
}
interface EditUserData {
  role_id: number;
}
interface SummaryStats {
  total_users: number;
  total_online: number;
  total_offline: number;
  total_admins: number;
}

export interface ApiResUser {
  data: User[];
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
  summary: SummaryStats;
}

const UserManage: React.FC = () => {
  const { t } = useTranslation("user_manage");

  // --- State Management ---
  const [users, setUsers] = useState<User[]>([]);
  const [roles] = useState<Role[]>([
    { ID: 1, name: "Admin" },
    { ID: 2, name: "Staff" },
    { ID: 3, name: "User" },
  ]);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<number[] | null>(null)
  // Filters and Search
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRole, setFilterRole] = useState("all");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  // Pagination and Summary Data
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState<SummaryStats>({
    total_users: 0,
    total_online: 0,
    total_offline: 0,
    total_admins: 0,
  });

  // UI State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editData, setEditData] = useState<EditUserData>({
    role_id: 3,
  });
  const [updateLoading, setUpdateLoading] = useState(false);

  // --- Data Fetching ---
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        pageSize: pagination.pageSize.toString(),
      });

      if (debouncedSearchTerm) {
        params.append("search", debouncedSearchTerm);
      }
      if (filterStatus !== "all") {
        if (["online", "offline"].includes(filterStatus)) {
          params.append("is_online", (filterStatus === "online").toString());
        } else if (["verified", "unverified"].includes(filterStatus)) {
          params.append(
            "is_email_verified",
            (filterStatus === "verified").toString()
          );
        }
      }
      if (filterRole !== "all") {
        const role = roles.find(
          (r) => r.name.toLowerCase() === filterRole.toLowerCase()
        );
        if (role) {
          params.append("role_id", role.ID.toString());
        }
      }

      const res = await GetUsers(params);
      const result: ApiResUser = res.data;
      setUsers(result.data || []);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.total_count,
        totalPages: result.total_pages,
      }));
      setSummary(result.summary);
    } catch (err: any) {
      setUsers([]);
      setError(t("fetch_error", { error: err.message || "Unknown error" }));
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.pageSize,
    debouncedSearchTerm,
    filterStatus,
    filterRole,
    roles,
    t,
  ]);

  // ** useEffect สำหรับ Debounce Search **
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 3000);
    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  // ** useEffect สำหรับเรียกข้อมูลเมื่อ dependencies เปลี่ยนแปลง **
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // ** useEffect สำหรับรีเซ็ตหน้าเมื่อมีการเปลี่ยนฟิลเตอร์หรือค้นหา **
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearchTerm, filterStatus, filterRole]);

  // --- Handlers ---
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const handleSelectUser = (userId: number) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    const allSelected =
      selectedUsers.length === users.length && users.length > 0;
    setSelectedUsers(allSelected ? [] : users.map((u) => u.ID));
  };

  const handleDeleteUser = (userId: number) => {
    setUserToDelete([userId]); 
    setShowConfirmModal(true); 
  };

  const handleBulkDelete = () => {
    if (selectedUsers.length === 0) return;
    setUserToDelete([...selectedUsers]); 
    setShowConfirmModal(true); 
  };

  const handleConfirmAction = async () => {
    if (!userToDelete) return;

    const isBulk = userToDelete.length > 1;
    const count = userToDelete.length;

    try {
      await Promise.all(
        userToDelete.map((id) => DeleteUsersById(id.toString()))
      );

      toast.success(
        isBulk
          ? t("bulk_delete_success", { count })
          : t("delete_user_success")
      );
      
      setSelectedUsers([]); 
      fetchUsers();

    } catch (err: any) {
      toast.error(
        isBulk
          ? t("bulk_delete_fail", { error: err.message || "Unknown error" })
          : t("delete_user_fail", { error: err.message || "Unknown error" })
      );
    } finally {
      setShowConfirmModal(false);
      setUserToDelete(null);
    }
  };


  const handleCancelConfirm = () => {
    setShowConfirmModal(false);
    setUserToDelete(null);
  };
  
  const openEditModal = (user: User) => {
    setEditingUser(user);
    setEditData({
      role_id: user.role_id,
    });
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditingUser(null);
    setEditData({ role_id: 3 });
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    try {
      setUpdateLoading(true);
      await UpdateUserByAdmin(editingUser.ID.toString(), editData);
      toast.success(t("update_user_success"));
      closeEditModal();
      fetchUsers();
    } catch (err: any) {
      toast.error(
        t("update_user_fail", { error: err.message || "Unknown error" })
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  const getRoleColor = (roleName: string) => {
    switch (roleName?.toLowerCase()) {
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "staff":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "user":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getStatusColor = (isOnline: boolean) => {
    return isOnline
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
  };

  const getInitials = (name: string) => {
    if (!name) return "";
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-gray-50 dark:bg-gray-900">
        <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-300 mr-2" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
          <button
            onClick={fetchUsers}
            className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-800 dark:text-gray-200">
      <Headdashbord
        icon={<User2Icon />}
        head={t("title")}
        des={t("description")}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {/* Total Users */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                {t("total_users")}
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {summary.total_users.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900 rounded-lg">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-300" />
            </div>
          </div>
        </div>
        {/* Online Users */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                {t("online_users")}
              </p>
              <p className="text-2xl font-bold text-green-600">
                {summary.total_online.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-900 rounded-lg">
              <UserCheck className="w-6 h-6 text-green-600 dark:text-green-300" />
            </div>
          </div>
        </div>
        {/* Offline Users */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                {t("offline_users")}
              </p>
              <p className="text-2xl font-bold text-gray-600 dark:text-gray-300">
                {summary.total_offline.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <UserX className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </div>
          </div>
        </div>
        {/* Admins */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                {t("admins")}
              </p>
              <p className="text-2xl font-bold text-purple-600">
                {summary.total_admins.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-purple-50 dark:bg-purple-900 rounded-lg">
              <Shield className="w-6 h-6 text-purple-600 dark:text-purple-300" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
              <input
                type="text"
                placeholder={t("search_placeholder")}
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">{t("all_status")}</option>
              <option value="online">{t("online")}</option>
              <option value="offline">{t("offline")}</option>
      
            </select>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">{t("all_roles")}</option>
              {roles.map((role) => (
                <option key={role.ID} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => fetchUsers()}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-gray-800 dark:text-gray-200" />
              <span>{t("refresh")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedUsers.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-700 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <p className="text-blue-800 dark:text-blue-200 font-medium">
              {selectedUsers.length > 1
                ? t("users_selected", { count: selectedUsers.length })
                : t("user_selected")}
            </p>
            <div className="flex space-x-3">
              <button
                onClick={handleBulkDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
              >
                {t("delete_selected")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            {t("users_list_header", { count: users.length })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={
                      selectedUsers.length === users.length && users.length > 0
                    }
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-gray-700"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("table_header_user")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("table_header_contact")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("table_header_role")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("table_header_status")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("table_header_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {users.map((user) => (
                <tr
                  key={user.ID}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.ID)}
                      onChange={() => handleSelectUser(user.ID)}
                      className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-gray-800"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.user_name}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <span className="text-white text-sm font-semibold">
                            {getInitials(user.user_name)}
                          </span>
                        )}
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {user.user_name}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {t("joined_date", {
                            date: formatDate(user.CreatedAt),
                          })}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      <div className="flex items-center text-sm text-gray-900 dark:text-gray-100">
                        <Mail className="w-4 h-4 mr-2 text-gray-400 dark:text-gray-500" />
                        {user.email}
                      </div>
                      <div className="flex items-center text-sm">
                        {user.is_email_verified ? (
                          <span className="text-green-600 dark:text-green-300 text-xs">
                            ✓ {t("verified")}
                          </span>
                        ) : (
                          <span className="text-red-600 dark:text-red-300 text-xs">
                            ✗ {t("unverified")}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleColor(
                        user.Roles?.name || "user"
                      )}`}
                    >
                      {user.Roles?.name || "user"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                        user.is_online
                      )}`}
                    >
                      {user.is_online ? t("online") : t("offline")}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditModal(user)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-200 transition-colors p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.ID)}
                        className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-200 transition-colors p-1 rounded hover:bg-red-50 dark:hover:bg-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <PaginationBar
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
            totalCount={pagination.totalCount}
            itemCount={users.length}
          />
        </div>
      </div>

      {/* Edit Modal */}
      {editModalOpen && editingUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-80 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg max-w-md w-full text-gray-800 dark:text-gray-200">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold">{t("edit_user_title")}</h3>
              <button
                onClick={closeEditModal}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("role_label")}
                </label>
                <select
                  value={editData.role_id}
                  onChange={(e) =>
                    setEditData({
                      ...editData,
                      role_id: parseInt(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700"
                >
                  {roles.map((role) => (
                    <option key={role.ID} value={role.ID}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={closeEditModal}
                disabled={updateLoading}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                onClick={handleUpdateUser}
                disabled={updateLoading}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {updateLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{t("update_permissions")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmModal && (
        <DeletePopUp
          onCancel={handleCancelConfirm}
          onConfirm={handleConfirmAction}
          message={
            userToDelete && userToDelete.length > 1
              ? t("bulk_delete_confirm", { count: userToDelete.length })
              : t("delete_user_confirm")
          }
        />
      )}
    </div>
  );
};

export default UserManage;
