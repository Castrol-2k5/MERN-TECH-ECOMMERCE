import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_BASE_URL as baseURL, refreshAccessToken } from '../../services/apiConfig.js';
export const bootstrapAuth = createAsyncThunk(
  'auth/bootstrapAuth',
  async (_, { rejectWithValue, getState }) => {
    try {
      const accessToken = await refreshAccessToken(getState().auth.sessionVersion);

      const meResponse = await axios.get(`${baseURL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        withCredentials: true,
      });

      const user = meResponse.data?.data?.user || meResponse.data?.data;
      return { user, accessToken };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Phiên làm việc hết hạn');
    }
  }
);

const normalizeAuthUser = (rawUser) => {
  if (!rawUser) return null;
  const u = rawUser.user || rawUser;
  const branchObj = typeof u.branchId === 'object' && u.branchId !== null ? u.branchId : u.branch || null;
  const branchIdStr =
    typeof u.branchId === 'object' && u.branchId !== null
      ? String(u.branchId._id || u.branchId.id || '')
      : u.branchId
      ? String(u.branchId)
      : null;

  return {
    ...u,
    branch: branchObj,
    branchId: branchIdStr
  };
};

const initialState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  sessionVersion: 0,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.sessionVersion++;
      state.signedOut = false;
      const { user, accessToken } = action.payload;
      state.user = normalizeAuthUser(user);
      state.accessToken = accessToken;
      state.isAuthenticated = Boolean(accessToken);
      state.isInitialized = true;
    },
    updateAccessToken: (state, action) => {
      state.accessToken = action.payload;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.sessionVersion++;
      state.signedOut = true;
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapAuth.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isInitialized = true;
        if (state.accessToken || state.signedOut) return;
        state.sessionVersion++;
        state.user = normalizeAuthUser(action.payload.user);
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.isLoading = false;
        state.isInitialized = true;
        if (state.accessToken) return;
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
      });
  },
});

export const { setCredentials, updateAccessToken, logout } = authSlice.actions;
export default authSlice.reducer;
