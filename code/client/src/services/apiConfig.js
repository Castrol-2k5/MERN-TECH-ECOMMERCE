import axios from 'axios';

export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ||
  (import.meta.env?.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');

let pending;
export function refreshAccessToken(session = 0) {
  if (pending?.session === session) return pending.promise;
  const promise = axios.post(API_BASE_URL + '/auth/refresh-token', {}, { withCredentials: true })
    .then(({ data }) => {
      const token = data?.data?.accessToken;
      if (!token) throw new Error('Không thể làm mới phiên đăng nhập.');
      return token;
    })
    .finally(() => { if (pending?.promise === promise) pending = null; });
  pending = { session, promise };
  return promise;
}
