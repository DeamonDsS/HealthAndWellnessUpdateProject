import React, { useEffect, useState } from "react";
import { GetUsers, DeleteUsersById } from "../../services/auth";
import { User } from "../../interface/auth";
import Sidebar from "../../components/pub/sidebar";

// React Icons
import { FaTrash, FaEdit } from "react-icons/fa";

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const res = await GetUsers();
    if (res.status === 200) {
      setUsers(res.data);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    const res = await DeleteUsersById(id);
    if (res.status === 200) {
      alert("User deleted.");
      fetchUsers();
    } else {
      alert("Failed to delete user.");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="flex h-screen bg-white text-black">
      <Sidebar />

      <main className="flex-1 p-6 overflow-auto">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-red-500">User Management</h1>
        </header>

        {loading ? (
          <p className="text-gray-400">Loading users...</p>
        ) : (
          <div className="bg-white rounded-lg p-4 shadow-lg overflow-x-auto">
            <table className="w-full table-auto text-left">
              <thead>
                <tr className="text-red-400 border-b border-red-800">
                  <th className="p-2">ID</th>
                  <th className="p-2">Username</th>
                  <th className="p-2">Avatar</th>
                  <th className="p-2">Email</th>
                  <th className="p-2">Role</th>
                  {/* <th className="p-2">Provider</th> */}
                  <th className="p-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.ID} className="hover:bg-red-100 transition">
                    <td className="p-2">{user.ID}</td>
                    <td className="p-2">{user.user_name}</td>
                    <td className="p-2"> <img src={user.avatar_url} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-gray-300"/></td>
                    <td className="p-2">{user.email}</td>
                    <td className="p-2">{user.Roles?.name}</td>
                    {/* <td className="p-2">{user.provider}</td> */}
                    <td className="p-2 text-center">
                      <button
                        className="text-white bg-red-500 hover:bg-red-600 p-2 rounded-full mr-2"
                        onClick={() => handleDelete(user.ID.toString())}
                        title="Delete User"
                      >
                        <FaTrash />
                      </button>
                      <button
                        className="text-red-500 border border-red-500 hover:bg-gray-100 p-2 rounded-full"
                        title="Edit User"
                      >
                        <FaEdit />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
