import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
     Authorization: `Bearer ${token}`,
  },
};

// ---------------- Interfaces ----------------
export interface DailysubmissionCreatePayload {
  user_id: number;
  type: string;
  image_url: string;
  description: string;
  status_id: number;
  dailylog_id: number;
  reviewed_at?: string | null;
}

export interface DailysubmissionPayload {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt?: string | null;
  user_id: number;
  type: string;
  image_url: string;
  description: string;
  reason:string;
  status_id: number;
  dailylog_id: number;
  reviewed_at?: string | null;
  Status: {
    ID: number;
    name: string;
    name_th: string;
  };
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  CreatedAt?: string;
  UpdatedAt?: string;
}

// ---------------- Services ----------------

// CREATE
async function CreateDailysubmission(payload: DailysubmissionCreatePayload) {
  return await axios
    .post(`${apiUrl}/dailysubmissions`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// READ ALL
async function GetAllDailysubmissions() {
  return await axios
    .get(`${apiUrl}/dailysubmissions`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// READ BY ID
async function GetDailysubmissionById(id: string | number) {
  return await axios
    .get(`${apiUrl}/dailysubmissions/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// READ BY USER
async function GetDailysubmissionByUserId(
  id: string | number
): Promise<DailysubmissionPayload[]> {
  try {
    const res = await axios.get(
      `${apiUrl}/dailysubmissions/user/${id}`,
      requestOptions
    );
    return Array.isArray(res.data) ? res.data : res.data.data || [];
  } catch (e: any) {
    console.error("Failed to fetch user dailysubmissions:", e);
    return [];
  }
}

// UPDATE
async function UpdateDailysubmissionById(
  id: string | number,
  payload: DailysubmissionPayload
) {
  return await axios
    .put(`${apiUrl}/dailysubmissions/${id}`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// DELETE
async function DeleteDailysubmissionById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/dailysubmissions/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

// ADMIN ACTIONS (example if you have approve/reject flow)
async function ApproveDailysubmission(id: string | number, reason: string) {
  return await axios
    .patch(`${apiUrl}/dailysubmissions/${id}/approve`, { reason }, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function RejectDailysubmission(id: string | number, reason: string) {
  return await axios
    .patch(`${apiUrl}/dailysubmissions/${id}/reject`, { reason }, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UploadSubmission(id: string, formData: FormData) {
  try {
    const response = await axios.post(`${apiUrl}/upload/exercise-food/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("Upload error:", error.response || error.message);
    return null;
  }
}

export {
  CreateDailysubmission,
  GetAllDailysubmissions,
  GetDailysubmissionById,
  GetDailysubmissionByUserId,
  UpdateDailysubmissionById,
  DeleteDailysubmissionById,
  ApproveDailysubmission,
  RejectDailysubmission,
  UploadSubmission,
};
