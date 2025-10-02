// src/interface/chatbot/IChatbotCategory.ts
export interface ICategory {
  ID: number;
  name: string;
  description?: string;
  CreatedAt: string;
  UpdatedAt: string;
  IsSystemCategory: boolean; 
}

export interface ICategoryPayload {
  name: string;
  description?: string | undefined;
}
