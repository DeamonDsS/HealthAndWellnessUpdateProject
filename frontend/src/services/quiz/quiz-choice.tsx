import { NewChoice } from "../../interface/quiz";
import axios from "axios";

const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};
async function CreateChoice(HealthQuiz: NewChoice) {
  return await axios
    .post(`${apiUrl}/quiz/choice`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAllChoices() {
  return await axios
    .get(`${apiUrl}/quiz/choice`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetChoiceById(id: string | number) {
  return await axios
    .get(`${apiUrl}/quiz/choice/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function UpdateChoiceById(id: string | number, HealthQuiz: NewChoice) {
  return await axios
    .put(`${apiUrl}/quiz/choice/${id}`, HealthQuiz, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteChoiceById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/quiz/choice/${id}`,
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
  CreateChoice,
  GetAllChoices,
  GetChoiceById,
  UpdateChoiceById,
  DeleteChoiceById,
}
