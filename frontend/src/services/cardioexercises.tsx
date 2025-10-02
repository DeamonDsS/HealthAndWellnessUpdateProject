import { CreateCardioExercise as CreateCardioExercisePayload } from "../interface/exercise";
import axios from "axios";

const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");


const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateCardioExercise(cardioexercise: CreateCardioExercisePayload) {
  return await axios
    .post(`${apiUrl}/cardio/`, cardioexercise, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


// Get all water intake records
async function GetCardioExercise() {
  return await axios
    .get(`${apiUrl}/cardio/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetCardioExerciseTypes() {
  return await axios
    .get(`${apiUrl}/cardio/type`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetCardioExercisesByDailyLogID(id : number) {
  return await axios
    .get(`${apiUrl}/cardio/dailylog/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
    CreateCardioExercise,
    GetCardioExercise,
    GetCardioExerciseTypes,
    GetCardioExercisesByDailyLogID,
}