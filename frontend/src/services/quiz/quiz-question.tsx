import { NewQuestion } from "../../interface/quiz";
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateQuestion(HealthQuiz: NewQuestion) {
  return await axios
    .post(`${apiUrl}/quiz/question`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function CreateQuestionWithChoice(HealthQuiz: NewQuestion) {
  return await axios
    .post(`${apiUrl}/quiz/question/plus`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllQuestions() {
  return await axios
    .get(`${apiUrl}/quiz/question`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetQuestionById(id: string | number) {
  return await axios
    .get(`${apiUrl}/quiz/question/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function UpdateQuestionById(id: string | number, HealthQuiz: NewQuestion) {
  return await axios
    .put(`${apiUrl}/quiz/question/${id}`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteQuestionById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/quiz/question/${id}`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    // ตรวจว่ามี response กลับมาจาก server หรือไม่
    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

export {
  CreateQuestion,
  GetAllQuestions,
  GetQuestionById,
  UpdateQuestionById,
  DeleteQuestionById,
  CreateQuestionWithChoice,
}
