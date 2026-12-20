import axios from 'axios';
import { updateAccessToken, logout } from '../store/slices/authSlice.js';
import { API_BASE_URL, refreshAccessToken } from './apiConfig.js';
import { clearCart } from '../store/slices/cartSlice.js';
import { resetAllPosOrders } from '../store/slices/posCartSlice.js';
let storeRef = null;
export const sessionVersion = () => storeRef?.getState()?.auth?.sessionVersion;

export const injectStore = (store) => {
  storeRef = store;
};

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

axiosClient.interceptors.request.use(
  (config) => {
    config.sessionVersion ??= sessionVersion();
    if (config.sessionVersion !== sessionVersion()) throw new axios.CanceledError('Phiên đăng nhập đã thay đổi.');
    const token = storeRef?.getState()?.auth?.accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const formatApiError = (error) => {
  const errData = error.response?.data;
  if (errData && typeof errData === 'object') {
    const message = errData.message || error.message || 'Lỗi xử lý yêu cầu';
    const enhancedError = new Error(message);
    enhancedError.name = 'ApiError';
    enhancedError.errorCode = errData.errorCode;
    enhancedError.errors = errData.errors;
    enhancedError.status = error.response?.status;
    enhancedError.response = error.response;
    enhancedError.data = errData;
    return enhancedError;
  }
  return error;
};

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry &&
        !/\/auth\/(login|logout|register|refresh-token|forgot-password|reset-password)/.test(originalRequest.url)) {
      originalRequest._retry = true;
      const auth = storeRef?.getState().auth;
      if (!auth?.accessToken || originalRequest.sessionVersion !== auth.sessionVersion) throw formatApiError(error);
      const sent = originalRequest.headers.Authorization;
      if (sent !== `Bearer ${auth.accessToken}`) return axiosClient(originalRequest);
      try {
        const token = await refreshAccessToken(auth.sessionVersion);
        const current = storeRef.getState().auth;
        if (current.sessionVersion !== auth.sessionVersion) throw error;
        storeRef.dispatch(updateAccessToken(token));
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return axiosClient(originalRequest);
      } catch (err) {
        if (sessionVersion() === auth.sessionVersion && storeRef.getState().auth.accessToken === auth.accessToken) {
          storeRef.dispatch(logout());
          storeRef.dispatch(clearCart());
          storeRef.dispatch(resetAllPosOrders());
        }
        throw formatApiError(err);
      }
    }

    return Promise.reject(formatApiError(error));
  }
);

export default axiosClient;
