import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;
import { CommentData } from "../interface/comment";
// Get request options with token
const getRequestOptions = () => {
  const token = localStorage.getItem("token");
  return {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  };
};

// สร้าง comment ใหม่
async function CreateComment(commentData: CommentData) {
  return await axios
    .post(`${apiUrl}/comments`, commentData, getRequestOptions())
    .then((res) => res)
    .catch((e) => e.response);
}

// ดึง comments ของบทความ
async function GetCommentsByArticleID(articleId: string | number) {
  return await axios
    .get(`${apiUrl}/comments/article/${articleId}`, getRequestOptions())
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllComments(params: URLSearchParams): Promise<any>  {
  return await axios
    .get(`${apiUrl}/admin/comments?${params.toString()}`, getRequestOptions())
    .then((res) => res)
    .catch((e) => e.response);
}

// ลบ comment
async function DeleteComment(commentId: string | number,params: URLSearchParams) {
  return await axios
    .delete(`${apiUrl}/user/comment/${commentId}?${params.toString()}`, getRequestOptions())
    .then((res) => res)
    .catch((e) => e.response);
}

// อัปเดต comment
async function UpdateComment(commentId: string | number, content: string) {
  return await axios
    .put(`${apiUrl}/comments/${commentId}`, { content }, getRequestOptions())
    .then((res) => res)
    .catch((e) => e.response);
}

export { 
  CreateComment, 
  GetCommentsByArticleID, 
  GetAllComments,
  DeleteComment, 
  UpdateComment,

};