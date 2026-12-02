import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import { axiosInstance } from "./axiosInstance";
import { normalizeApiError } from "./errorHandler";
import type { AxiosBaseQueryArgs } from "./types";

export const axiosBaseQuery = (): BaseQueryFn<AxiosBaseQueryArgs, unknown, import("./types").ApiError> =>
  async (args, api) => {
    try {
      const response = await axiosInstance.request({
        url: args.url,
        method: args.method ?? "GET",
        data: args.data,
        params: args.params,
        headers: args.headers,
        signal: api.signal,
      });
      return { data: response.data };
    } catch (error) {
      return { error: normalizeApiError(error) };
    }
  };
