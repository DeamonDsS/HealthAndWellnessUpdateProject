import axios from "axios";
const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

// Payload สำหรับการ *สร้าง* session ใหม่ (ต้องการแค่ user_id และ quiz_list_id)
export interface QuizSessionCreatePayload {
  user_id: number;
  quiz_list_id: number;
}

// Payload สำหรับการ *อัปเดต* session (เช่น เมื่อทำควิซเสร็จ)
export interface QuizSessionUpdatePayload {
  score: number;
  correct_count: number;
  ended_at?: string; // Optional
}
// payload ตอนสร้าง session จะไม่มี id
// export type QuizSessionCreatePayload = Omit<QuizSession, "id" | "ended_at">;

async function CreateSession(HealthQuiz: QuizSessionCreatePayload) {
  return await axios
    .post(`${apiUrl}/quiz/session`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAllSessions() {
  return await axios
    .get(`${apiUrl}/quiz/session`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetSessionById(id: string | number) {
  return await axios
    .get(`${apiUrl}/quiz/session/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetSessionByUserId(id: string | number) {
  return await axios
    .get(`${apiUrl}/quiz/session/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateSessionById(id: string | number, HealthQuiz: QuizSessionUpdatePayload) {
  return await axios
    .put(`${apiUrl}/quiz/session/${id}`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteSessionById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/quiz/session/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {

    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

async function hasPlayedTodayBackend(userId: string | number): Promise<boolean> {
  try {
    const response = await axios.get(
      `${apiUrl}/quiz/session/today/${userId}`, 
      requestOptions
    );
    
    // Extract the boolean value from the response
    return response.data.playedToday || false;
  } catch (error) {
    // Log the error for debugging
    console.error('Error checking if user played today:', error);
    
    // Return false on error to allow quiz attempt
    // You might want to handle different error cases differently
    if (axios.isAxiosError(error)) {
      // Handle specific HTTP errors if needed
      if (error.response?.status === 404) {
        console.warn(`User ${userId} not found, allowing quiz attempt`);
        return false;
      }
      if (error.response?.status === 500) {
        console.error('Server error while checking play status');
        // You might want to show a different message to user
        return false;
      }
    }
    
    // Default to false to not block the user from playing
    return false;
  }
}

// async function hasUserAttemptedQuiz(userId: string | number, quizListId: string | number): Promise<boolean> {
//   try {
//     const response = await axios.get(
//       `${apiUrl}/quiz/session/check/${userId}/${quizListId}`,
//       requestOptions
//     );
//     // Backend returns { "has_attempted": boolean }
//     return response.data.has_attempted || false;
//   } catch (error) {
//     console.error(`Error checking if user ${userId} attempted quiz ${quizListId}:`, error);
//     // Default to false to avoid blocking the user in case of an API error.
//     return false;
//   }
// }

async function hasUserAttemptedQuiz(userId: number, quizListId: number): Promise<boolean> {
  try {
    const response = await axios.get(
      `${apiUrl}/quiz/session/check/${userId}/${quizListId}`,
      requestOptions
    );
    // Backend จะตอบกลับมาเป็น { "has_attempted": true/false }
    return response.data.has_attempted || false;
  } catch (error) {
    console.error(`Error checking if user ${userId} attempted quiz ${quizListId}:`, error);
    // ในกรณีที่ API error, เราจะอนุญาตให้ผู้ใช้เล่นไปก่อนเพื่อไม่ให้เสียประสบการณ์
    // แต่ใน Production อาจจะต้องจัดการให้ดีกว่านี้
    return false;
  }
}

async function GetAllSessionsForAdmin() {
  return await axios
    .get(`${apiUrl}/quiz/session/all`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function getSessionsByQuizListId(quizListId: number) {
  return axios.get(`${apiUrl}/quiz/session/by-list/${quizListId}`, requestOptions);
}

export {
  CreateSession,
  GetAllSessions,
  GetSessionById,
  GetSessionByUserId,
  UpdateSessionById,
  DeleteSessionById,
  hasPlayedTodayBackend,
  hasUserAttemptedQuiz,
  GetAllSessionsForAdmin,
  getSessionsByQuizListId,
}
