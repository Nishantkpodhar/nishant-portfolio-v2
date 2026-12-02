import axios from "axios";
import type { ApiError } from "./types";

export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error;
    if (axiosError.code === "ERR_CANCELED") return { status: "CANCELLED", message: "Request cancelled." };
    return {
      status: axiosError.response?.status ?? axiosError.code ?? "NETWORK_ERROR",
      message: axiosError.response ? "The request could not be completed." : "Unable to connect. Check your network and try again.",
    };
  }
  return { status: "UNKNOWN_ERROR", message: "An unexpected error occurred." };
}
