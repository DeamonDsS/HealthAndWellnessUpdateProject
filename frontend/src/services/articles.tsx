import { ArticleDataPost } from "../interface/articles";
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};


async function CreateArticles(ArticleDataPost: ArticleDataPost) {
  return await axios
    .post(`${apiUrl}/articles`, ArticleDataPost, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetArticles() {
  return await axios
    .get(`${apiUrl}/articles`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetArticleById(id: string ,params?: URLSearchParams) {
  return await axios
    .get(`${apiUrl}/articles/${id}?${params?.toString()}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetArticleByIdforUpdate(articleId: number ) {
  return await axios
    .get(`${apiUrl}/articles/up/${articleId}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetArticleByUserId(user_id: string  ,page: string,size: string) {
  return await axios
    .get(`${apiUrl}/articles/user/${user_id}?page=${page}&page_size=${size}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateArticle(
  id: string | undefined,
  articleData: ArticleDataPost,
  params?: URLSearchParams
) {
  try {
    let url = `${apiUrl}/articles/${id}`;
    if (params) {
      url += `?${params.toString()}`;
    }
    const response = await axios.put(url, articleData, requestOptions);
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 403) {
      throw new Error("You are not authorized to edit this article.");
    }
    throw error;
  }

}


async function DeleteArticleById(id: number | undefined ,params: URLSearchParams) {
  try {
    const response = await axios.delete(
      `${apiUrl}/articles/${id}?${params.toString()}`,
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


async function UploadCover(id: number, formData: FormData) {
  try {
    const response = await axios.post(
      `${apiUrl}/upload/cover/${id}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Upload error:", error.response || error.message);
    return null;
  }
}

async function UploadIcon(id: number, formData: FormData) {
  try {
    const response = await axios.post(
      `${apiUrl}/upload/icon/${id}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Upload error:", error.response || error.message);
    return null;
  }
}

async function UploadFile(id: string | undefined, formData: FormData) {
  try {
    const response = await axios.post(`${apiUrl}/upload/file/${id}`, formData, {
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

async function GetStatusLogs(articleId: number) {
  try {
    const res = await axios.get(`${apiUrl}/articles/${articleId}/status-logs`, requestOptions);
    return res.data;
  } catch (err: any) {
    return [];
  }
}



async function SearchArticleByUserId(user_id: number, status_id :string ,page: number, size: number, search: string) {
  return await axios
    .get(`${apiUrl}/articles/search?user_id=${user_id}&search=${search}&status_id=${status_id}&page=${page}&page_size=${size}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}




async function SearchArticle(params: URLSearchParams): Promise<any> {
 return await axios
    .get(`${apiUrl}/articles/search?${params.toString()}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);

}

async function RelationsArticle(id:string,params: URLSearchParams): Promise<any> {
 return await axios
    .get(`${apiUrl}/articles/relations/${id}?${params.toString()}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetTopViewArticles(params: URLSearchParams): Promise<any>{
  return await axios
    .get(`${apiUrl}/articles/top?${params.toString()}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function like(id?: string) {
  return await axios
    .post(`${apiUrl}/articles/${id}/like`, null, requestOptions) 
    .then((res) => res)
    .catch((e) => e.response);
}

async function countShear(id: string) {
  return await axios
    .post(`${apiUrl}/articles/${id}/share`, null, requestOptions) 
    .then((res) => res)
    .catch((e) => e.response);
  
}

async function unLike(id?:string ) {
  return await axios
    .delete(`${apiUrl}/articles/${id}/unlike`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetHasUserLiked(id?: string) {
  return await axios
    .get(`${apiUrl}/user/liked/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function Favorited(id?: string) {
  return await axios
    .post(`${apiUrl}/articles/${id}/favorite`, null, requestOptions) 
    .then((res) => res)
    .catch((e) => e.response);
}


export async function updateUserPolicy() {
  return await axios
    .patch(`${apiUrl}/user/accept-policy`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}


async function unFavorited(id?:string ) {
  return await axios
    .delete(`${apiUrl}/articles/${id}/unfavorite`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetHasUserFavorited(id?: string) {
  return await axios
    .get(`${apiUrl}/user/favorites/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function MyFevArticles() {
  return await axios
    .get(`${apiUrl}/user/myfavorites`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}



async function GetCountArticleApprove() {
  return await axios
    .get(`${apiUrl}/admin/article/countUnApprove`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetCountArticleResolve() {
  return await axios
    .get(`${apiUrl}/admin/article/countUnResolve`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetCountCommentResolve() {
  return await axios
    .get(`${apiUrl}/admin/comment/countUnResolve`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}



export {
  GetCountArticleApprove,
  GetCountArticleResolve,
  GetCountCommentResolve,
  MyFevArticles,
  Favorited,
  unFavorited,
  GetHasUserFavorited,
  countShear,
  like,
  unLike,
  GetHasUserLiked,
  GetArticles,
  CreateArticles,
  UploadCover,
  UploadIcon,
  UploadFile,
  UpdateArticle,
  GetArticleById,
  GetArticleByUserId,
  GetArticleByIdforUpdate,
  DeleteArticleById,
  GetStatusLogs,
  SearchArticleByUserId,
  SearchArticle,
  RelationsArticle,
  GetTopViewArticles
};
