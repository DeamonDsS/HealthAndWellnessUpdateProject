import { QuizAttempt } from "../../interface/quiz";
import axios from "axios";

const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateAttempt(HealthQuiz: QuizAttempt) {
  return await axios
    .post(`${apiUrl}/quiz/attempt`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAllAttempts() {
  return await axios
    .get(`${apiUrl}/quiz/attempt`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAttemptById(id: string | number) {
  return await axios
    .get(`${apiUrl}/quiz/attempt/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateAttemptById(id: string | number, HealthQuiz: QuizAttempt) {
  return await axios
    .put(`${apiUrl}/quiz/attempt/${id}`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteAttemptById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/quiz/attempt/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {

    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

export {
  CreateAttempt,
  GetAllAttempts,
  GetAttemptById,
  UpdateAttemptById,
  DeleteAttemptById,
}
