import axios from "axios";
import { QuestPayload } from "../interface/quest";
const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateAccesory(QuestData: QuestPayload) {
  return await axios
    .post(`${apiUrl}/accessory/`, QuestData, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllAccessory() {
  return await axios
    .get(`${apiUrl}/accessory/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllChornic() {
  return await axios
    .get(`${apiUrl}/accessory/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAccessoryById(id: string | number) {
  return await axios
    .get(`${apiUrl}/accessory/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

// async function UpdateAccessoryById(id: string | number, QuestData : QuestPayload) {
//   return await axios
//     .put(`${apiUrl}/accessory/${id}`, QuestData, requestOptions)
//     .then((res) => res)
//     .catch((e) => e.response);
// }

async function DeleteAccessoryById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/accessory/${id}`,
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
  CreateAccesory,
//   UpdateAccessoryById,
  DeleteAccessoryById,
  GetAllAccessory,
  GetAccessoryById,

}