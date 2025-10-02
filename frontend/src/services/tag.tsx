
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};


async function GetTags() {
  return await axios
    .get(`${apiUrl}/tags`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}


async function CreateTag(data: { name: string }) {
  return await axios
    .post(`${apiUrl}/admin/tags`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}


async function UpdateTag(id: number, data: { name: string }) {
  return await axios
    .put(`${apiUrl}/admin/tags/${id}`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}


async function DeleteTag(id: number) {
  return await axios
    .delete(`${apiUrl}/admin/tags/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}

export {
  GetTags,
  CreateTag,
  UpdateTag,
  DeleteTag,
}

