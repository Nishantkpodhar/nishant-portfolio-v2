import { combineReducers } from "@reduxjs/toolkit";
import themeReducer from "../features/theme/themeSlice";
import { portfolioApi } from "../features/portfolio/portfolioApi";
import portfolioUiReducer from "../features/portfolio/portfolioSlice";

export const rootReducer = combineReducers({
  theme: themeReducer,
  portfolioUi: portfolioUiReducer,
  [portfolioApi.reducerPath]: portfolioApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;
