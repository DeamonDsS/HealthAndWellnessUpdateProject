// src/interface/trainingrequest.ts
export interface TrainingRequest {
  ID?: number;
  user_id: number;
  title: string;
  description: string;
  status_id: number;
  Status: {
    ID: number;
    name: string;
    name_th: string;
  };
  CreatedAt?: string;
  UpdatedAt?: string;
}