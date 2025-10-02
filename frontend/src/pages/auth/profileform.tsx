import React, { useState } from 'react';
import { UpdateUsersById } from '../../services/auth';
import { User } from '../../interface/auth';

interface Props {
  user: User;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  setNotification: (notif: {message: string, type: 'success' | 'error'}) => void;
  setUser: (user: User) => void;
}

const ProfileForm = ({ user, isEditing, setIsEditing, setNotification, setUser }: Props) => {
  const [formData, setFormData] = useState<User>({ ...user });
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadAvatar = async () => {
    return previewAvatar; // <-- Replace with real upload
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm("Are you sure you want to save changes?")) return;

    let avatarUrl = formData.avatar_url;
    if (selectedFile) {
      const uploaded = await uploadAvatar();
      if (uploaded) avatarUrl = uploaded;
    }

    try {
      const res = await UpdateUsersById(user.ID.toString(), {
        user_name: formData.user_name,
        email: formData.email,
        avatar_url: avatarUrl,
      });
      if (res.status === 200 || res.status === 201) {
        setUser({ ...formData, avatar_url: avatarUrl });
        setIsEditing(false);
        setNotification({ message: 'Profile updated successfully!', type: 'success' });
      }
    } catch {
      setNotification({ message: 'Failed to update profile.', type: 'error' });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-gray-700">ชื่อผู้ใช้</label>
        <input
          type="text"
          name="user_name"
          value={formData.user_name}
          onChange={handleInputChange}
          className="input"
          disabled={!isEditing}
        />
      </div>
      <div>
        <label className="block text-gray-700">Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleInputChange}
          className="input"
          disabled={!isEditing}
        />
      </div>
      <div>
        <label className="block text-gray-700">เปลี่ยน Avatar</label>
        <input type="file" onChange={handleFileChange} />
        {previewAvatar && (
          <img src={previewAvatar} alt="Preview" className="w-20 h-20 mt-2 rounded-full" />
        )}
      </div>
      {isEditing ? (
        <button type="submit" className="btn btn-primary">บันทึก</button>
      ) : (
        <button type="button" onClick={() => setIsEditing(true)} className="btn btn-secondary">แก้ไขโปรไฟล์</button>
      )}
    </form>
  );
};

export default ProfileForm;
