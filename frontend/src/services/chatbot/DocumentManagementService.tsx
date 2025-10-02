// src/services/chatbot/DocumentManagementService.ts

import axios, { AxiosError } from "axios";
import { IDocument, IDocumentListResponse, ICategoryNameResponse, IUploadResponse } from "../../interface/chatbot/IDocumentManagement";

// --- 1. สร้าง Axios Instance ที่มีการ Interceptor สำหรับ Token ---
// วิธีนี้ดีกว่าการสร้าง Instance ใหม่ทุกครั้ง เพราะ Token จะถูกอัปเดตเสมอ
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Interceptor: จะทำงานก่อนทุกๆ Request ที่ส่งออกไป
// ทำให้เราสามารถแนบ Token ล่าสุดจาก localStorage ได้เสมอ
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- 2. สร้างฟังก์ชัน Helper สำหรับจัดการ Error และ Log ---
// ฟังก์ชันนี้จะช่วยลดการเขียนโค้ดซ้ำซ้อนในทุกๆ Service
const handleApiError = (error: unknown, context: string): never => {
  // ใช้ 'never' เพื่อบอก TypeScript ว่าฟังก์ชันนี้จะโยน Error เสมอ
  
  let errorMessage = `An unknown error occurred in ${context}.`;
  let statusCode: number | undefined;

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<any>;
    statusCode = axiosError.response?.status;
    const responseData = axiosError.response?.data;

    // พยายามดึงข้อความ Error จาก Backend
    errorMessage = responseData?.error || responseData?.message || axiosError.message;
    
    console.error(
      `[API ERROR] Context: ${context} | Status: ${statusCode} | Message: ${errorMessage}`,
      {
        request: axiosError.config,
        response: responseData,
      }
    );
  } else {
    // กรณีเป็น Error ทั่วไปที่ไม่ใช่จาก Axios
    errorMessage = (error instanceof Error) ? error.message : String(error);
    console.error(`[NON-API ERROR] Context: ${context} | Message: ${errorMessage}`, error);
  }

  // โยน Error ออกไปเพื่อให้ Component ที่เรียกใช้สามารถ catch และแสดงผลใน UI ได้
  throw new Error(errorMessage);
};

// --- 3. Document Service Functions ---

/**
 * ดึงรายการเอกสารทั้งหมดจาก Server
 * @returns Promise<IDocument[]> รายการเอกสาร
 */
export async function getDocuments(): Promise<IDocument[]> {
  const CONTEXT = "getDocuments";
  try {

    
    // ⭐️ API Endpoint ควรจะตรงกับที่ตั้งไว้ใน Go Router
    const response = await apiClient.get<IDocumentListResponse>("/api-chatbot/documents");
    
    const documents = response.data.data || [];
    
    return documents;
  } catch (error) {
    // ส่งต่อ Error ไปให้ Error Handler พร้อมระบุ Context
    handleApiError(error, CONTEXT);
    throw error;
  }
}

/**
 * อัปโหลดไฟล์เอกสารไปยัง Server
 * @param file - ไฟล์ที่ต้องการอัปโหลด
 * @param category - หมวดหมู่ของไฟล์
 * @returns Promise<IDocument> ข้อมูลของเอกสารที่เพิ่งอัปโหลด
 */
export async function uploadDocument(file: File, category: string): Promise<IDocument> {
  const CONTEXT = "uploadDocument";
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);

    const response = await apiClient.post<IUploadResponse>("/api-chatbot/documents/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const newDocument = response.data.data;

    
    return newDocument;
  } catch (error) {
    handleApiError(error, CONTEXT);
    throw error;
  }
}

/**
 * ลบเอกสารออกจาก Server
 * @param documentName - ชื่อไฟล์ (source) ที่ต้องการลบ
 */
export async function deleteDocument(documentName: string): Promise<void> {
  const CONTEXT = "deleteDocument";
  try {

    // ⭐️ การส่ง Body ใน Request DELETE ควรใช้ property `data`
    await apiClient.delete("/api-chatbot/documents", {
      data: { source: documentName },
    });

  } catch (error) {
    handleApiError(error, CONTEXT);
  }
}

// --- 4. Category Service Functions ---

/**
 * ดึงรายชื่อหมวดหมู่ทั้งหมดจาก Server
 * @returns Promise<string[]> รายชื่อหมวดหมู่
 */
export async function getDocumentCategories(): Promise<string[]> {
  const CONTEXT = "getDocumentCategories";
  
  // Simple default categories (only 2 categories as requested)
  const defaultCategories = [
    "ข้อมูลทั่วไป",
    "สถานการณ์ฉุกเฉิน"
  ];

  try {
    
    // ⭐️ API Endpoint สำหรับดึงรายชื่อหมวดหมู่
    const response = await apiClient.get<ICategoryNameResponse>("/api-chatbot/categories/names");
    
    const categories = response.data.data || [];
    
    // If API returns categories, use them, otherwise use defaults
    return categories.length > 0 ? categories : defaultCategories;
  } catch (error) {
    console.warn(`[API WARNING] ${CONTEXT}: Failed to fetch categories, using default categories.`);
    // ถ้า API ไม่พร้อม ให้ใช้ค่า default แค่ 2 หมวดหมู่
    return defaultCategories;
  }
}