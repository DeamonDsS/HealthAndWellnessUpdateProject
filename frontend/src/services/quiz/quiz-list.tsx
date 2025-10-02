import axios, { AxiosResponse } from "axios";
import { QuizListItem, QuizListPayload } from "../../interface/quiz"; // Import interface หลัก

const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");
const requestOptions = {
  headers: {
    "Content-Type": "application/json",
     Authorization: `Bearer ${token}`,
  },
};


async function getAllQuizLists(): Promise<AxiosResponse<QuizListItem[]>> {
  try {
    // Endpoint ตรงกับที่เราสร้างใน Go: GET /api/quiz/list
    const response = await axios.get<QuizListItem[]>(
      `${apiUrl}/quiz/list`, 
      requestOptions
    );
    return response;
  } catch (error: any) {
    console.error("Error fetching all quiz lists:", error);
    // Rethrow or handle as needed, here we pass the error response up
    return error.response || { 
      status: 500, 
      data: { message: "Unknown error fetching quiz lists" } 
    };
  }
}


async function getQuizListById(id: string | number): Promise<AxiosResponse<QuizListItem>> {
  try {
    const response = await axios.get<QuizListItem>(
      `${apiUrl}/quiz/list/${id}`, 
      requestOptions
    );
    return response;
  } catch (error: any) {
    console.error(`Error fetching quiz list with ID ${id}:`, error);
    return error.response || { 
      status: 500, 
      data: { message: `Unknown error fetching quiz list ${id}` } 
    };
  }
}

async function createQuizList(payload: QuizListPayload): Promise<AxiosResponse> {
  try {
    return await axios.post(`${apiUrl}/quiz/list`, payload, requestOptions);
  } catch (error: any) {
    return error.response;
  }
}


async function deleteQuizListById(id: number): Promise<AxiosResponse> {
  try {
    return await axios.delete(`${apiUrl}/quiz/list/${id}`, requestOptions);
  } catch (error: any) {
    return error.response;
  }
}

export {
  getAllQuizLists,
  getQuizListById,
  createQuizList,
  deleteQuizListById,
};
