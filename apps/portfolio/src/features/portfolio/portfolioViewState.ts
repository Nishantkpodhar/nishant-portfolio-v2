import type { PortfolioData } from "./portfolioTypes";

export type PortfolioViewState = "loading" | "error" | "empty" | "content";

export function getPortfolioViewState(
  data: PortfolioData | null | undefined,
  isLoading: boolean,
  isError: boolean,
): PortfolioViewState {
  if (isError) return "error";
  if (isLoading || data === undefined) return "loading";
  if (data === null) return "empty";
  return "content";
}
