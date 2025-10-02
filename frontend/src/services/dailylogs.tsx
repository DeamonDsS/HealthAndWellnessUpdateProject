import axios from "axios";
const apiUrl  = import.meta.env.VITE_API_URL;

const Authorization = localStorage.getItem("token");

const requestOptions = {

  headers: {

    "Content-Type": "application/json",

    Authorization: `Bearer ${Authorization}`,

  },

};

async function GetTodayDailyLogByUserId(id: string | number) {
  return await axios
    .get(`${apiUrl}/dailylogs/${id}/today`, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

async function checkAndCreateDailyLog(userId: number | string) {
  // สร้าง payload ที่จะส่งไปใน body
  const payload = {
    user_id: userId,
  };

  // ส่ง request แบบ POST พร้อมกับ payload
  return await axios
    .post(`${apiUrl}/dailylogs/checked`, payload, requestOptions)
    .then((res) => res)
    .catch((e) => e.response);
}

export {
    GetTodayDailyLogByUserId,
    checkAndCreateDailyLog,
}