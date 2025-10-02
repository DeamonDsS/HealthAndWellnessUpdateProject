import axios from 'axios';

// You'll need to configure these based on your API setup
// const apiUrl = import.meta.env.VITE_API_URL;
const apiUrl  = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};


// Data you POST when creating a request
export interface TrainingRequestCreatePayload {
  title: string;
  description: string;
  user_id: number;
  status_id: number;
}

// Full response from backend
export interface TrainingRequestPayload {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt?: string | null;
  user_id: number;
  title: string;
  description: string;
  status_id: number;
  Status: {
    ID: number;
    name: string;
    name_th: string;
  };
}


export interface Status {
  ID: number;
  name: string;
  name_th: string;
  Group: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  CreatedAt?: string;
  UpdatedAt?: string;
}

// CREATE
async function CreateTrainingRequest(payload: TrainingRequestCreatePayload) {
  return await axios
    .post(`${apiUrl}/training-requests`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// READ ALL
async function GetAllTrainingRequests() {
  return await axios
    .get(`${apiUrl}/training-requests`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// READ BY ID
async function GetTrainingRequestById(id: string | number) {
  return await axios
    .get(`${apiUrl}/training-requests/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetTrainingRequestByUserId(id: string | number): Promise<TrainingRequestPayload[]> {
  try {
    const res = await axios.get(`${apiUrl}/training-requests/${id}/user`, requestOptions);
    // Ensure it returns an array
    return Array.isArray(res.data) ? res.data : res.data.data || [];
  } catch (e: any) {
    console.error("Failed to fetch user training requests:", e);
    return [];
  }
}

// UPDATE
async function UpdateTrainingRequestById(
  id: string | number,
  payload: TrainingRequestPayload
) {
  return await axios
    .put(`${apiUrl}/training-requests/${id}`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// DELETE
async function DeleteTrainingRequestById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/training-requests/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

// ADMIN ACTIONS
async function ApproveTrainingRequest(id: string | number) {
  return await axios
    .patch(`${apiUrl}/training-requests/${id}/approve`, {}, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function RejectTrainingRequest(id: string | number) {
  return await axios
    .patch(`${apiUrl}/training-requests/${id}/reject`, {}, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
  CreateTrainingRequest,
  GetAllTrainingRequests,
  GetTrainingRequestById,
  UpdateTrainingRequestById,
  DeleteTrainingRequestById,
  ApproveTrainingRequest,
  RejectTrainingRequest,
  GetTrainingRequestByUserId,
};