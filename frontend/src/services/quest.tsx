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

async function CreateQuest(QuestData: QuestPayload) {
  return await axios
    .post(`${apiUrl}/quest/`, QuestData, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllQuest() {
  return await axios
    .get(`${apiUrl}/quest/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetQuestById(id: string | number) {
  return await axios
    .get(`${apiUrl}/quest/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateQuestById(id: string | number, QuestData : QuestPayload) {
  return await axios
    .put(`${apiUrl}/quest/${id}`, QuestData, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteQuestById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/quest/${id}`,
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

// const UploadVideo = async (file: File) => {
//   const formData = new FormData();
//   formData.append('video', file);

//   const res = await axios.post('/quest/upload-video', formData, {
//     headers: { 'Content-Type': 'multipart/form-data' }
//   });

//   return res.data.url; // backend should return uploaded video URL
// };

async function UploadVideo(id: string, formData: FormData) {
  try {
    const response = await axios.post(`${apiUrl}/upload/video/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("Upload error:", error.response || error.message);
    return null;
  }
}

export {
  CreateQuest,
  UpdateQuestById,
  DeleteQuestById,
  GetAllQuest,
  GetQuestById,
  UploadVideo,
}