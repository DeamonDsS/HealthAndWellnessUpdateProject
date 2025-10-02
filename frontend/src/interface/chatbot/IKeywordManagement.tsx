// src/interface/chatbot/IKeywordManagement.ts
export interface IKeywordPayload {
  keyword: string;
  response: string;
   categorykeywordId: number; // Fixed: camelCase to match backend
}

export interface IKeyword {
  ID: number;
  keyword: string;
  response: string;
  categorykeywordId: number; // Fixed: camelCase
  categoryName?: string; // Optional, for UI display
  CreatedAt: string; // Add this if your backend returns it
  UpdatedAt: string; // Changed from UpdatedAt to match typical JS convention
}

// Interface สำหรับ Response ที่ได้จากการ GET ข้อมูลทั้งหมด
export interface IGetAllKeywordsResponse {
  data: IKeyword[];
}
