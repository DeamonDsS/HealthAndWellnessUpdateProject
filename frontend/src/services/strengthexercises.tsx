import { CreateStrengthExercise as CreateStrengthExercisePayload } from "../interface/exercise";
import axios from "axios";
// const apiUrl = import.meta.env.VITE_API_URL;
const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateStrengthExercise(strengthexercise: CreateStrengthExercisePayload) {
  return await axios
    .post(`${apiUrl}/strength/`, strengthexercise, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetStrengthExercise() {
  return await axios
    .get(`${apiUrl}/strength/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetStrengthExerciseTypes() {
  return await axios
    .get(`${apiUrl}/strength/type`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetStrengthExercisesByDailyLogID(id : number) {
  return await axios
    .get(`${apiUrl}/strength/dailylog/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
    CreateStrengthExercise,
    GetStrengthExercise,
    GetStrengthExerciseTypes,
    GetStrengthExercisesByDailyLogID,
}