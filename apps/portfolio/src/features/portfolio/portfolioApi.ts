import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "../../lib/api/axiosBaseQuery";
import { apiEndpoints } from "../../lib/api/endpoints";
import type { PortfolioApiResponse, PortfolioData, PortfolioLocale } from "./portfolioTypes";

export const portfolioApi = createApi({
  reducerPath: "portfolioApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Portfolio"],
  keepUnusedDataFor: 0,
  endpoints: (builder) => ({
    getPortfolio: builder.query<PortfolioData | null, PortfolioLocale>({
      query: (language_id) => ({ url: apiEndpoints.portfolio, params: { language_id } }),
      transformResponse: (response: PortfolioApiResponse) => response.data,
      providesTags: (_result, _error, language_id) => [{ type: "Portfolio", id: language_id }],
    }),
  }),
});

export const { useGetPortfolioQuery } = portfolioApi;
