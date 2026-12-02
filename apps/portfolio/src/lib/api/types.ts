import type { AxiosRequestConfig } from "axios";
import type { ApiError } from "../../features/portfolio/portfolioTypes";

export interface ApiSuccess<T> { data: T }
export interface ApiFailure { error: ApiError }

export interface AxiosBaseQueryArgs {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  headers?: AxiosRequestConfig["headers"];
}

export type { ApiError };
