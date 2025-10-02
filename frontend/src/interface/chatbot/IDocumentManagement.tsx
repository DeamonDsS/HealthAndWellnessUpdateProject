// src/interface/chatbot/IDocumentManagement.ts

export interface IDocument {
  id: string;           // Python ส่ง id ที่เป็นชื่อไฟล์ (source) กลับมา
  name: string;         // ชื่อไฟล์
  category: string;     // ชื่อหมวดหมู่ (string)
  type: string;         // นามสกุลไฟล์ (เช่น 'PDF', 'DOCX')
  size: number;         // ขนาดไฟล์ (bytes)
  lastModified: string; // วันที่อัปโหลด (ISO string)
  status: 'active' | 'inactive' | 'processing'; // สถานะของเอกสาร
}


export interface IDocumentListResponse {
  data: IDocument[];
}

export interface ICategoryNameResponse {
  data: string[];
}

// Interface สำหรับ Response ตอนอัปโหลด (ถ้ามี)
// หาก API /upload ส่งข้อมูลเอกสารกลับมาใน key 'data' ก็สามารถใช้ IDocument ได้เลย
export interface IUploadResponse {
  data: IDocument; // สมมติว่า API ส่งกลับมาในรูปแบบนี้
}
