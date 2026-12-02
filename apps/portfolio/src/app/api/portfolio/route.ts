import { NextRequest, NextResponse } from "next/server";
import { getBackendPortfolio } from "../../../lib/api/backendPortfolio";
import {
  BackendPortfolioError,
  parseLanguageId,
} from "../../../lib/api/backendPortfolioCore";
import type { PortfolioApiResponse } from "../../../features/portfolio/portfolioTypes";

const noStoreHeaders = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  const language_id = parseLanguageId(request.nextUrl.searchParams.get("language_id"));
  if (!language_id) {
    return NextResponse.json(
      { success: false, message: "Unsupported language_id." },
      { status: 400, headers: noStoreHeaders },
    );
  }

  try {
    const response: PortfolioApiResponse = {
      data: await getBackendPortfolio(language_id),
      source: "backend",
    };
    return NextResponse.json(response, { headers: noStoreHeaders });
  } catch (error) {
    const status = error instanceof BackendPortfolioError ? error.statusCode : 503;
    const code = error instanceof BackendPortfolioError ? error.code : "UNEXPECTED_ERROR";
    console.error("Portfolio backend request failed", { code, status });
    return NextResponse.json(
      { success: false, message: "Portfolio content is unavailable." },
      { status, headers: noStoreHeaders },
    );
  }
}
