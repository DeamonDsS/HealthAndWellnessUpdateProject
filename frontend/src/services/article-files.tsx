import { ArticleFile } from "../interface/articles";
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

async function CreateArticles_File(ArticleFile: ArticleFile) {
  return await axios
    .post(`${apiUrl}/article-files`, ArticleFile, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function DeleteFileById(id: string) {
  return await axios
    .delete(`${apiUrl}/article-files/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export { CreateArticles_File, DeleteFileById };
