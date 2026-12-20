import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;

const options = () => ({
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

const post = (path: string) =>
  axios.post(`${apiUrl}${path}`, {}, options()).then((r) => r).catch((e) => e.response);

export const CompleteHealthTip = (id: number) => post(`/health-tips/${id}/complete`);
export const CompleteQuest = (id: number) => post(`/quest/${id}/complete`);
export const EnsureMyLeaderboard = () => post(`/leaderboard/me`);