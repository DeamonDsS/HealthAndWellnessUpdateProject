import { CreateHealthStatsLog } from "../interface/healthstats";
import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};


async function CreateHealthstatsLog(HealthStats: CreateHealthStatsLog) {
  return await axios
    .post(`${apiUrl}/healthstatslogs`, HealthStats, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAllLogs() {
  return await axios
    .get(`${apiUrl}/healthstatslogs`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetLog(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstatslogs/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLogsByUserID(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstatslogs/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLatestLogByUserID(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstatslogs/user/${id}/lastest`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetMonthlyLogByUserID(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstatslogs/monthly/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetMonthlyLogByUserIDManus(id: string | number) {
  return await axios
    .get(`${apiUrl}/healthstatslogs/monthly/user/manus/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
  CreateHealthstatsLog,
  GetAllLogs,
  GetLog,
  GetLogsByUserID,
  GetLatestLogByUserID,
  GetMonthlyLogByUserID,
  GetMonthlyLogByUserIDManus
}
