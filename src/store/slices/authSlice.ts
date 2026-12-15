import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  getDefaultProfile,
  loadUserProfile,
  saveUserProfile,
  type UserProfileData,
} from "../../utils/profileStorage";

interface AuthState {
  user: string | null;
  reLoginCode: string | null;
  isLoggedIn: boolean;
  profile: UserProfileData | null;
}

const storedUser = localStorage.getItem("user");
const storedReLoginCode = localStorage.getItem("reLoginCode");

if (storedUser && !storedReLoginCode) {
  localStorage.removeItem("user");
}
if (storedReLoginCode && !storedUser) {
  localStorage.removeItem("reLoginCode");
}

const initialState: AuthState =
  storedUser && storedReLoginCode
    ? {
        user: storedUser,
        reLoginCode: storedReLoginCode,
        isLoggedIn: false,
        profile: loadUserProfile(storedUser),
      }
    : {
        user: null,
        reLoginCode: null,
        isLoggedIn: false,
        profile: null,
      };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setSession(
      state,
      action: PayloadAction<{ user: string; reLoginCode: string }>,
    ) {
      state.user = action.payload.user;
      state.reLoginCode = action.payload.reLoginCode;
      state.isLoggedIn = true;
      state.profile = loadUserProfile(action.payload.user);
      localStorage.setItem("user", action.payload.user);
      localStorage.setItem("reLoginCode", action.payload.reLoginCode);
    },
    updateProfile(state, action: PayloadAction<Partial<UserProfileData>>) {
      if (!state.user) return;
      const base = state.profile ?? getDefaultProfile(state.user);
      const nextProfile: UserProfileData = {
        ...base,
        ...action.payload,
        displayName:
          (action.payload.displayName ?? base.displayName).trim() || state.user,
      };
      state.profile = nextProfile;
      saveUserProfile(state.user, nextProfile);
    },
    clearSession(state) {
      state.user = null;
      state.reLoginCode = null;
      state.isLoggedIn = false;
      state.profile = null;
      localStorage.removeItem("user");
      localStorage.removeItem("reLoginCode");
    },
  },
});

export const { setSession, updateProfile, clearSession } = authSlice.actions;
export default authSlice.reducer;
