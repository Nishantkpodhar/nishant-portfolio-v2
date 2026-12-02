import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface PortfolioUiState { activeSectionId: string }

const initialState: PortfolioUiState = { activeSectionId: "home" };

const portfolioUiSlice = createSlice({
  name: "portfolioUi",
  initialState,
  reducers: {
    setActiveSectionId(state, action: PayloadAction<string>) {
      state.activeSectionId = action.payload;
    },
  },
});

export const { setActiveSectionId } = portfolioUiSlice.actions;
export default portfolioUiSlice.reducer;
