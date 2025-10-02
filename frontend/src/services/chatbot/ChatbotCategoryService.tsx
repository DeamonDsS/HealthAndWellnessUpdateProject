// src/features/chatbot/services/CategoryManagementService.ts
import { ICategory, ICategoryPayload } from "../../interface/chatbot/ICategory";

const API_URL = `${import.meta.env.VITE_API_URL}/api-chatbot/categories`;

export const getCategories = async (): Promise<ICategory[]> => {
  const res = await fetch(API_URL, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });
  if (!res.ok) throw new Error("Failed to fetch categories");
  const result = await res.json();
  return result.data ?? []; // ✅ ดึง array จริงออกมา
};

export const createCategory = async (
  payload: ICategoryPayload
): Promise<ICategory> => {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create category");
  return res.json();
};

export const updateCategory = async (
  id: string | number,
  payload: ICategoryPayload
): Promise<ICategory> => {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update category");
  return res.json();
};


export const deleteCategory = async (id: number): Promise<void> => {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });
  if (!res.ok) throw new Error("Failed to delete category");
};

export const getCategoryById = async (id: number): Promise<ICategory> => {
  const res = await fetch(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });
  if (!res.ok) throw new Error("Failed to fetch category by ID");
  return res.json();
};
