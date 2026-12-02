import "server-only";

import { fetchPortfolioData } from "./backendPortfolioCore";
import type { PortfolioLocale } from "../../features/portfolio/portfolioTypes";

export function getBackendPortfolio(language_id: PortfolioLocale) {
  return fetchPortfolioData(language_id, process.env.BACKEND_API_BASE_URL);
}
