import { portfolioApi } from "./portfolioApi";
import type { PortfolioLocale } from "./portfolioTypes";
import type { RootState } from "../../store";

export const selectPortfolioQuery = (locale: PortfolioLocale) =>
  portfolioApi.endpoints.getPortfolio.select(locale);

export const selectActiveSectionId = (state: RootState) => state.portfolioUi.activeSectionId;
