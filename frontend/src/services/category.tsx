

import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

async function GetCategories() {
  return await axios
    .get(`${apiUrl}/categories`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}


async function getCategoryById(id: string) {
  return await axios
    .get(`${apiUrl}/categories/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}


async function CreateCategory(data:{ category_name: string, icon_path?: string,cover?: string} ) {
  return await axios
    .post(`${apiUrl}/admin/categories`, data, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response)
}


async function UpdateCategory(id: string, data: { category_name: string, icon_path?: string,cover?: string }) {
  return await axios
    .put(`${apiUrl}/admin/categories/${id}`, data, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response)
}


async function DeleteCategory(id: string) {
  return await axios
    .delete(`${apiUrl}/admin/categories/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response)
}

export {
  GetCategories,
  getCategoryById,
  CreateCategory,
  UpdateCategory,
  DeleteCategory,
}
