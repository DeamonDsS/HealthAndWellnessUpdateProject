import { SignUpPayload } from "../interface/auth";

import { SignInPayload } from "../interface/auth";
import { User } from "../interface/auth";

import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,
  },
};

async function updateUserPolicy() {
  const currentToken = localStorage.getItem("token");
  const dynamicRequestOptions = {
    headers: {
      "Content-Type": "application/json",

      Authorization: `Bearer ${currentToken}`,
    },
  };

  const apiUrl = import.meta.env.VITE_API_URL;
  return await axios
    .patch(`${apiUrl}/user/accept-policy`, {}, dynamicRequestOptions)
    .catch((e) => e.response);
}

async function GetCurrentUser() {
  const currentToken = localStorage.getItem("token");
  const dynamicRequestOptions = {
    headers: {
      "Content-Type": "application/json",

      Authorization: `Bearer ${currentToken}`,
    },
  };
  const apiUrl = import.meta.env.VITE_API_URL;
  return await axios
    .get(`${apiUrl}/user/curr`, dynamicRequestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function googleLogin() {
  window.location.href = `${apiUrl}/auth/google/login`;
}

async function SignIn(data: SignInPayload) {
  return await axios
    .post(`${apiUrl}/auth/signin`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function SignUp(data: SignUpPayload) {
  return await axios
    .post(`${apiUrl}/auth/signup`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteUsersById(id: string) {
  return await axios
    .put(`${apiUrl}/admin/delete/${id}`, {}, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function ChangePassword(
  id: string,
  old_password: string,
  new_password: string
) {
  return await axios
    .put(
      `${apiUrl}/user/change-password/${id}`,
      {
        old_password: old_password,
        new_password: new_password,
      },
      requestOptions
    )
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateUserSelf(id: string, data: User) {
  return await axios
    .put(`${apiUrl}/user/profile/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateUserByAdmin(id: string, data: User) {
  return await axios
    .put(`${apiUrl}/admin/user/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetUsers(params?: URLSearchParams) {
  return await axios

    .get(`${apiUrl}/admin/users?${params}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetUsersById(id?: string) {
  return await axios
    .get(`${apiUrl}/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateUsersById(id: string, data: User) {
  return await axios

    .put(`${apiUrl}/user/profile/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function CreateUser(data: User) {
  return await axios

    .post(`${apiUrl}/signup`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function ForgotPasswordSV(email: string) {
  return await axios
    .post(`${apiUrl}/auth/forgot-password`, { email }, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function ResetPasswordSv(token: string, password: string) {
  return await axios
    .post(
      `${apiUrl}/auth/reset-password`,
      {
        token: token,
        new_password: password,
      },
      requestOptions
    )
    .then((res) => res)
    .catch((e) => e.response);
}

async function Uploadprofile(id: string, formData: FormData) {
  try {
    const response = await axios.post(
      `${apiUrl}/upload/avatar/${id}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Upload error:", error.response || error.message);
    return null;
  }
}
interface LogOutData {
  is_online?: boolean;
}

async function LogOutClsStatus(id: number, data: LogOutData) {
  return await axios

    .put(`${apiUrl}/logout/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// --- ฟังก์ชันควบคุมการ Logout (ตัวใหม่) ---
/**
 * จัดการกระบวนการ Logout ทั้งหมด: เรียก API, ลบ Token, และ Redirect
 * @param userId - ID ของผู้ใช้ (เป็น string จาก useUserID)
 * @param navigate - ฟังก์ชัน navigate จาก react-router-dom
 */
export const processLogout = async (userId: string, navigate: (path: string) => void) => {
  // แปลง userId จาก string เป็น number สำหรับส่งให้ API
  const numericUserId = parseInt(userId, 10);
  if (isNaN(numericUserId)) {
    console.error("Invalid User ID for logout.");
    // แม้ ID จะผิด ก็ยังควรพยายาม Logout ฝั่ง Client
  }

  try {
    // 1. เรียก API ผ่านฟังก์ชันที่คุณสร้าง
    if (!isNaN(numericUserId)) {
      console.log(`Notifying backend of logout for user: ${numericUserId}`);
      await LogOutClsStatus(numericUserId, { is_online: false });
    }
  } catch (error) {
    console.error("Failed to notify backend, but proceeding with client-side logout.", error);
  } finally {
    // 2. ทำการ Logout ฝั่ง Client เสมอ
    console.log("Performing client-side logout...");
    localStorage.removeItem("token");
    
    // 3. นำทางผู้ใช้ไปที่หน้า Login
    navigate("/signin");
  }
};


export {
  updateUserPolicy,
  SignIn,
  SignUp,
  googleLogin,
  GetCurrentUser,
  GetUsers,
  GetUsersById,
  UpdateUsersById,
  UpdateUserSelf,
  UpdateUserByAdmin,
  DeleteUsersById,
  CreateUser,
  ForgotPasswordSV,
  ResetPasswordSv,
  ChangePassword,
  Uploadprofile,
  LogOutClsStatus,
};
