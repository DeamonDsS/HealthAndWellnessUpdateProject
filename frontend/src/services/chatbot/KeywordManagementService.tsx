// src/services/chatbot/KeywordManagementService.ts
import axios from "axios";
import { IKeyword, IKeywordPayload, IGetAllKeywordsResponse } from "../../interface/chatbot/IKeywordManagement";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// GET: Fetch all keywords
// In your KeywordManagementService.ts, make sure the endpoints are correct:
export async function getKeywords(): Promise<IKeyword[]> {
  try {
    const response = await apiClient.get<IGetAllKeywordsResponse>("/api-chatbot/keywords"); // Use consistent endpoint
    return response.data.data || [];
  } catch (error) {
    console.error("Failed to fetch keywords:", error);
    throw new Error("Failed to fetch keywords");
  }
}

// POST: Create a new keyword
export async function createKeyword(payload: IKeywordPayload): Promise<IKeyword> {
  try {
    const response = await apiClient.post<{ data: IKeyword }>("/api-chatbot/keywords", payload);
    return response.data.data;
  } catch (error) {
    console.error("Failed to create keyword:", error);
    throw new Error("Failed to create keyword");
  }
}

// PUT: Update an existing keyword
export async function updateKeyword(id: number, payload: IKeywordPayload): Promise<IKeyword> {
  try {
    const response = await apiClient.put<{ data: IKeyword }>(`/api-chatbot/keywords/${id}`, payload);
    return response.data.data;
  } catch (error) {
    console.error("Failed to update keyword:", error);
    throw new Error("Failed to update keyword");
  }
}

// DELETE: Delete a keyword by ID
export async function deleteKeyword(id: number): Promise<void> {
  try {
    await apiClient.delete(`/api-chatbot/keywords/${id}`);
  } catch (error) {
    console.error("Failed to delete keyword:", error);
    throw new Error("Failed to delete keyword");
  }
}

// GET: Search keywords by query
export async function searchKeywords(query: string): Promise<IKeyword[]> {
  try {
    const response = await apiClient.get<IGetAllKeywordsResponse>(`/api-chatbot/keywords/search?q=${encodeURIComponent(query)}`);
    return response.data.data || [];
  } catch (error) {
    console.error("Failed to search keywords:", error);
    throw new Error("Failed to search keywords");
  }
}

// GET: Get keywords by category
export async function getKeywordsByCategory(category: string): Promise<IKeyword[]> {
  try {
    const response = await apiClient.get<IGetAllKeywordsResponse>(`/api-chatbot/keywords/category/${encodeURIComponent(category)}`);
    return response.data.data || [];
  } catch (error) {
    console.error("Failed to fetch keywords by category:", error);
    throw new Error("Failed to fetch keywords by category");
  }
}