import { CreateWaterIntake, CreateWaterIntakeLog, EnsureData } from "../interface/waterintakes";
import axios from "axios";
import { UserDetails } from "../pages/waterAdmin";

const apiUrl  = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

// Create a new water intake record
async function CreateWaterintake(waterIntake: CreateWaterIntake) {
  return await axios
    .post(`${apiUrl}/waterintakes/`, waterIntake, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function CreateWaterintakeWithLog(waterIntake: CreateWaterIntakeLog) {
  return await axios
    .post(`${apiUrl}/waterintakes/water`, waterIntake, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// Get all water intake records
async function GetWaterintakes() {
  return await axios
    .get(`${apiUrl}/waterintakes/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetWaterintakesByDailyLogID(id: string | number) {
  return await axios
    .get(`${apiUrl}/waterintakes/${id}/today`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// Get a specific water intake record by ID
async function GetWaterintakeById(id: string | number) {
  return await axios
    .get(`${apiUrl}/waterintakes/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// Update a water intake record by ID
async function UpdateWaterintakeById(id: string | number, data: CreateWaterIntake) {
  return await axios
    .put(`${apiUrl}/waterintakes/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function EnsureDailylog(data: EnsureData) {
  return await axios
    .post(`${apiUrl}/dailylogs/ensure`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// Delete a water intake record by ID
async function DeleteWaterintakeById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/waterintakes/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return error.response || { status: 500, data: { message: "Unknown error" } };
  }
}

async function fetch7DayWaterLogs() {
  return await axios
    .get(`${apiUrl}/waterintakes/7days`, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response);
}

async function Get7DayWaterintakes() {
  return await axios
    .get(`${apiUrl}/water-behavior`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function Get7DayWaterintakesWithUser() {
  return await axios
   
    .get(`${apiUrl}/user/water-behavior`, requestOptions)
    .then((res) => res) 
    .catch((e) => e.response);
}

// ฟังก์ชันสำหรับ Admin ที่เราแก้ไขไปแล้ว
 async function getAllUserClusters() {
  try {
    const options = requestOptions; // ใช้ Helper เดียวกัน
    const response = await axios.get(`${apiUrl}/admin/user-clusters`, options);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error("Error fetching all user clusters:", error);
    throw error;
  }
}

async function GetWaterintakeStreak(id: string | number) {
  return await axios
    .get(`${apiUrl}/waterintakes/streak/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// ✅ ฟังก์ชันที่แก้ไขแล้ว
export async function GetUsersByIdWater(id: number): Promise<UserDetails> {
  try {
    const options = requestOptions;
    // สมมติว่า Endpoint ของคุณคือ /user/:id หรือ /users/:id
    const response = await axios.get(`${apiUrl}/user/${id}`, options); 
    
    // คืนค่าเฉพาะข้อมูลที่อยู่ใน `data`
    return response.data;

  } catch (error) {
    console.error(`Error fetching user with ID ${id}:`, error);
    // ส่งต่อ Error เพื่อให้ Component ที่เรียกใช้จัดการได้
    throw error;
  }
}

export {
  CreateWaterintake,
  GetWaterintakes,
  GetWaterintakeById,
  UpdateWaterintakeById,
  DeleteWaterintakeById,
  CreateWaterintakeWithLog,
  EnsureDailylog,
  GetWaterintakesByDailyLogID,
  fetch7DayWaterLogs,
  Get7DayWaterintakes,
  Get7DayWaterintakesWithUser,
  getAllUserClusters,
  GetWaterintakeStreak,
};