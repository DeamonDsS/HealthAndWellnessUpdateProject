import axios from "axios";
import { CreateLeaderboard as LeaderboardPayload } from "../interface/leaderboard";
const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");




const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};


async function CreateLeaderboard(Leaderboard: LeaderboardPayload) {
  return await axios
    .post(`${apiUrl}/leaderboard/`, Leaderboard, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}
async function GetAllLeaderboard() {
  return await axios
    .get(`${apiUrl}/leaderboard/`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLeaderboardById(id: string | number) {
  return await axios
    .get(`${apiUrl}/leaderboard/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetAllLeaderboardByPoint() {
  return await axios
    .get(`${apiUrl}/leaderboard/point`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLeaderboardByRank() {
  return await axios
    .get(`${apiUrl}/leaderboard/rank`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetLeaderboardByUserId(id: string | number) {
  return await axios
    .get(`${apiUrl}/leaderboard/user/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateLeaderboardById(id: string | number) {
  return await axios
    .put(`${apiUrl}/leaderboard/${id}`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function UpdateLeaderboardByUserId(id: string | number, payload: any) {
  return await axios
    .put(`${apiUrl}/leaderboard/user/${id}`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function DeleteLeaderboardById(id: number | undefined) {
  try {
    const response = await axios.delete(
      `${apiUrl}/leaderboard/${id}`,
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

async function ResetLeaderboardPoint() {
  try {
    const response = await axios.put(
      `${apiUrl}/leaderboard/reset`,
      requestOptions
    );
    return response;
  } catch (error: any) {
    return (
      error.response || { status: 500, data: { message: "Unknown error" } }
    );
  }
}

async function UpdateMyAccessory(accessoryId: number | null) {
  return await axios
    .put(`${apiUrl}/leaderboard/me/accessory`, { accessory_id: accessoryId }, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
  CreateLeaderboard,
  UpdateLeaderboardById,
  DeleteLeaderboardById,
  GetAllLeaderboard,
  GetLeaderboardById,
  GetLeaderboardByRank,
  GetLeaderboardByUserId,
  GetAllLeaderboardByPoint,
  UpdateLeaderboardByUserId,
  ResetLeaderboardPoint,
  UpdateMyAccessory,
}