import axios from "axios";

// Types/Interfaces
interface ChronicDiseasePayload {
  name: string;
}

interface ChronicDisease {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  DeletedAt?: string | null;
  name: string;
}

interface ApiResponse<T = any> {
  message?: string;
  data?: T;
  error?: string;
}

// API Configuration
const apiUrl = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");
const Bearer = localStorage.getItem("token_type");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `${Bearer} ${Authorization}`,
  },
};

// ฟังก์ชันสำหรับ request ที่ไม่ต้องการ auth (กรณี chronic diseases เป็น public data)
const publicRequestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
};

// API Functions

/**
 * สร้าง Chronic Disease ใหม่
 */
async function CreateChronicDisease(diseaseData: ChronicDiseasePayload) {
  try {
    const response = await axios.post(
      `${apiUrl}/chronic-diseases/`,
      diseaseData,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: "Unknown error occurred" } 
    };
  }
}

/**
 * ดึงข้อมูล Chronic Diseases ทั้งหมด
 */
async function GetAllChronicDiseases() {
  try {
    const response = await axios.get(
      `${apiUrl}/chronic-diseases/`,
      publicRequestOptions // ใช้ public หากไม่ต้องการ auth
    );
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: "Failed to fetch chronic diseases" } 
    };
  }
}

/**
 * ดึงข้อมูล Chronic Disease ตาม ID
 */
async function GetChronicDiseaseById(id: string | number) {
  try {
    const response = await axios.get(
      `${apiUrl}/chronic-diseases/${id}`,
      publicRequestOptions
    );
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: `Failed to fetch chronic disease with ID: ${id}` } 
    };
  }
}

/**
 * อัปเดต Chronic Disease ตาม ID
 */
async function UpdateChronicDiseaseById(
  id: string | number, 
  diseaseData: ChronicDiseasePayload
) {
  try {
    const response = await axios.put(
      `${apiUrl}/chronic-diseases/${id}`,
      diseaseData,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: `Failed to update chronic disease with ID: ${id}` } 
    };
  }
}

/**
 * ลบ Chronic Disease ตาม ID
 */
async function DeleteChronicDiseaseById(id: number | undefined) {
  if (!id) {
    return { 
      status: 400, 
      data: { error: "ID is required for deletion" } 
    };
  }

  try {
    const response = await axios.delete(
      `${apiUrl}/chronic-diseases/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    // ตรวจสอบว่ามี response กลับมาจาก server หรือไม่
    return error.response || { 
      status: 500, 
      data: { error: "Failed to delete chronic disease" } 
    };
  }
}

async function GetChronicDiseaseWaterintakeByHealthstatId(healthstats_id: string | number) {
  try {
    const response = await axios.get(
      `${apiUrl}/chronic-diseases/adjusted-water-intake/${healthstats_id}`,
      publicRequestOptions
    );
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: `Failed to fetch waterintake of chronic disease with ID: ${healthstats_id}` } 
    };
  }
}

/**
 * ฟังก์ชันช่วยสำหรับตรวจสอบสถานะ API
 */
async function CheckApiStatus() {
  try {
    const response = await axios.get(`${apiUrl}/api`);
    return response;
  } catch (error: any) {
    return error.response || { 
      status: 500, 
      data: { error: "API is not available" } 
    };
  }
}

// Export functions และ types
export {
  CreateChronicDisease,
  GetAllChronicDiseases,
  GetChronicDiseaseById,
  UpdateChronicDiseaseById,
  DeleteChronicDiseaseById,
  GetChronicDiseaseWaterintakeByHealthstatId,
  CheckApiStatus,
};

export type {
  ChronicDiseasePayload,
  ChronicDisease,
  ApiResponse,
};