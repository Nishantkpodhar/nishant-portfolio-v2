import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: "",
  timeout: 10_000,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
});
