import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  applyThemeToDocument,
  getInitialTheme,
  saveTheme,
  type ThemeMode,
} from "../../utils/themeStorage";

interface ThemeState {
  mode: ThemeMode;
}

const initialMode = getInitialTheme();
applyThemeToDocument(initialMode);

const initialState: ThemeState = {
  mode: initialMode,
};

const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.mode = action.payload;
      saveTheme(action.payload);
      applyThemeToDocument(action.payload);
    },
    toggleTheme(state) {
      const nextMode: ThemeMode = state.mode === "light" ? "dark" : "light";
      state.mode = nextMode;
      saveTheme(nextMode);
      applyThemeToDocument(nextMode);
    },
  },
});

export const { setTheme, toggleTheme } = themeSlice.actions;
export default themeSlice.reducer;
