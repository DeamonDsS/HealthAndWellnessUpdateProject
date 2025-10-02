import axios from "axios";
import { notificationPost,AppNotification } from "../interface/notification";
const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

// สร้าง comment ใหม่
async function CreateNotification(data: notificationPost) {
  return await axios
    .post(`${apiUrl}/notifications`, data, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function GetNotifications(): Promise<AppNotification[]> {
  try {
    const res = await axios.get(`${apiUrl}/notifications`, requestOptions);
    return Array.isArray(res.data) ? res.data : [];
  } catch (e: any) {
    console.error("GetNotifications error:", e);
    return [];
  }
}


async function MarkAllAsRead() {
  try {
    const res = await axios.post(
      `${apiUrl}/notifications/read-all`,
      {},
      requestOptions
    );
    return res.data;
  } catch (e: any) {
    return e.response;
  }
}

async function MarkAsRead(id: number) {
  try {
    const res = await axios.put(
      `${apiUrl}/notifications/read/${id}`,
      {},
      requestOptions
    );
    return res.data;
  } catch (e: any) {
    return e.response;
  }
}

export { CreateNotification, GetNotifications, MarkAllAsRead, MarkAsRead };
