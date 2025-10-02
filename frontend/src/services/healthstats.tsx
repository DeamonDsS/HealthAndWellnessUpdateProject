import { CreateHealthStats, HealthData } from "../interface/healthstats";
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function CreateHealthstats(HealthStats: CreateHealthStats) {
  return await axios
    .post(`${apiUrl}/healthstats`, HealthStats, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
    
}
async function GetHealthstats() {
  return await axios
    .get(`${apiUrl}/healthstats`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetHealthstatsById(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstats/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetHealthstatsByUserId(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstats/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLastestHealthstatsByUserId(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstats/user/${id}/lastest`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateHealthstatsById(id: string | number, HealthStat: HealthData) {
  return await axios
    .put(`${apiUrl}/healthstats/${id}`, HealthStat, requestOptions) // <-- Pass HealthStat as body
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteHealthstatsById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/healthstats/${id}`,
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

async function GetHealthTips() {
  try {
    const res = await axios.get(`${apiUrl}/healthstats/tip`, requestOptions);
    // backend ส่ง {"data": [...]}
    return res.data.data; 
  } catch (e: any) {
    console.error("Error fetching health tips:", e);
    throw e.response?.data || e;
  }
}

export {
  CreateHealthstats,
  UpdateHealthstatsById,
  DeleteHealthstatsById,
  GetHealthstats,
  GetHealthstatsById,
  GetHealthstatsByUserId,
  GetLastestHealthstatsByUserId,
  GetHealthTips,
}
