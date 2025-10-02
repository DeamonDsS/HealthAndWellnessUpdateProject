import axios from "axios";
import { reportData } from "../interface/report";
const apiUrl = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

// สร้าง comment ใหม่
async function CreateReport(reportData: reportData) {
  return await axios
    .post(`${apiUrl}/user/report`, reportData, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllReport(params: URLSearchParams): Promise<any> {
 return await axios
    .get(`${apiUrl}/admin/report?${params.toString()}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);

}

async function UpdateStatusReportById(id:string,data:reportData) {
  return await axios
  .put(`${apiUrl}/admin/report/${id}`,data , requestOptions)
  .then((res) => res)
  .catch((e) => e.response);
}
export {
    CreateReport,
    GetAllReport,
    UpdateStatusReportById
}