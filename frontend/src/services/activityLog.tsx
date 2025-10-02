

import axios from "axios";
const apiUrl = import.meta.env.VITE_API_URL;

const token = localStorage.getItem("token");

const requestOptions = {
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
};

async function GetActivityLog(params:URLSearchParams) {
  return await axios
    .get(`${apiUrl}/admin/audit-logs?${params}`, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response)
}

async function GetActionFrequency() {
  return await axios
    .get(`${apiUrl}/admin/action-frequency`, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response)
}

async function GetTargetTypeBreakdown() {
  return await axios
    .get(`${apiUrl}/admin/target-type-breakdown`, requestOptions)
    .then((res) => res.data)
    .catch((e) => e.response)
}

export {
    GetActivityLog,
    GetTargetTypeBreakdown,
    GetActionFrequency
}